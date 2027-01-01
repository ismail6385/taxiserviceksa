import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { getAdminSession } from '@/lib/admin-auth';
import { writeWithOptionalColumns } from '@/lib/optional-columns';
import { readPayments } from '@/lib/payments';
import { readExtraLines, TRANSFER_FIELDS, GROUP_PAYMENT_METHOD, GROUP_STATUSES, round2 } from '@/lib/booking-groups';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Params = { params: { id: string } };
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);

async function load(id: string) {
    const { data: group, error } = await supabaseAdmin.from('booking_groups').select('*').eq('id', id).maybeSingle();
    if (error) return { error: error.message };
    if (!group) return { error: 'Group not found', status: 404 };
    const { data: transfers, error: tErr } = await supabaseAdmin
        .from('bookings').select('*').eq('group_id', id).is('deleted_at', null)
        .order('pickup_date', { ascending: true }).order('pickup_time', { ascending: true, nullsFirst: false }).order('created_at', { ascending: true });
    if (tErr) return { error: tErr.message };
    return { group, transfers: transfers || [] };
}

export async function GET(request: Request, { params }: Params) {
    if (!(await getAdminSession(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const res = await load(params.id);
    if ('error' in res) return NextResponse.json({ error: res.error }, { status: res.status || 500 });
    return NextResponse.json(res);
}

/**
 * Save the group and/or its transfers in one call.
 * body.group:     group fields to change.
 * body.transfers: rows to save. A row with an id is updated, one without is
 *                 created, one with _delete: true is removed (soft delete).
 * The client's name, email and phone are copied onto every transfer so the
 * Bookings list, Dashboard and driver messages all show the right client.
 */
export async function PATCH(request: Request, { params }: Params) {
    const session = await getAdminSession(request);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const body = await request.json().catch(() => null);
    if (!body) return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });

    const current = await load(params.id);
    if ('error' in current) return NextResponse.json({ error: current.error }, { status: current.status || 500 });
    let group = current.group;

    // ---- group fields
    if (body.group && typeof body.group === 'object') {
        const g = body.group;
        const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
        for (const k of ['name', 'company', 'customer_name', 'customer_email', 'cc_emails', 'customer_phone', 'discount_label', 'notes']) {
            if (k in g) patch[k] = str(g[k]);
        }
        if ('name' in g && !patch.name) return NextResponse.json({ error: 'The group needs a name.' }, { status: 400 });
        if ('currency' in g) patch.currency = str(g.currency) || 'SAR';
        if ('discount_amount' in g) patch.discount_amount = round2(Math.max(0, Number(g.discount_amount) || 0));
        if ('extra_lines' in g) { const x = readExtraLines(g.extra_lines); patch.extra_lines = x.length ? x : null; }
        if ('vat_added' in g) patch.vat_added = !!g.vat_added;
        if ('payments' in g) { const p = readPayments(g.payments); patch.payments = p.length ? p : null; }
        if ('status' in g) {
            if (!(GROUP_STATUSES as readonly string[]).includes(g.status)) return NextResponse.json({ error: 'Unknown status' }, { status: 400 });
            patch.status = g.status;
        }
        const { data, error } = await supabaseAdmin.from('booking_groups').update(patch).eq('id', params.id).select().single();
        if (error) return NextResponse.json({ error: error.message }, { status: 500 });
        group = data;
    }

    const client = {
        customer_name: group.customer_name || group.company || group.name,
        customer_email: group.customer_email || '',
        customer_phone: group.customer_phone || '',
    };
    const groupTag = `Group: ${group.name}`;
    const errors: string[] = [];

    // ---- transfers
    const rows: Record<string, unknown>[] = Array.isArray(body.transfers) ? body.transfers : [];
    const ownIds = new Set(current.transfers.map((t: { id: string }) => t.id));
    for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const label = `Row ${i + 1}`;
        const id = typeof row.id === 'string' ? row.id : null;
        if (id && !ownIds.has(id)) { errors.push(`${label}: not part of this group`); continue; }
        if (id && row._delete) {
            const { error } = await supabaseAdmin.from('bookings').update({ deleted_at: new Date().toISOString(), deleted_by: session.user.email || 'admin' }).eq('id', id).eq('group_id', params.id);
            if (error) errors.push(`${label}: ${error.message}`);
            continue;
        }
        if (row._delete) continue;

        const fields: Record<string, unknown> = {};
        for (const k of TRANSFER_FIELDS) if (k in row) fields[k] = row[k] === '' ? null : row[k];
        if (typeof fields.pickup_location === 'string') fields.pickup_location = fields.pickup_location.trim();
        if (typeof fields.destination === 'string') fields.destination = fields.destination.trim();
        if (fields.trip_type === 'hourly' && !fields.destination) fields.destination = 'As Directed (Hourly Hire)';
        if (fields.status && !(GROUP_STATUSES as readonly string[]).concat(['in_progress', 'quote_sent']).includes(String(fields.status))) fields.status = 'pending';

        const payload = {
            ...fields,
            ...client,
            group_id: params.id,
            currency: group.currency || 'SAR',
            payment_method: GROUP_PAYMENT_METHOD,
            tags: groupTag,
        };
        if (id) {
            const { error } = await writeWithOptionalColumns(payload, p => supabaseAdmin.from('bookings').update(p).eq('id', id).eq('group_id', params.id).select('id').single());
            if (error) errors.push(`${label}: ${error.message}`);
        } else {
            const { error } = await writeWithOptionalColumns(
                { booking_type: 'passenger', trip_type: 'point_to_point', status: group.status === 'confirmed' ? 'confirmed' : 'pending', reminder_sent: false, ...payload },
                p => supabaseAdmin.from('bookings').insert([p]).select('id').single(),
            );
            if (error) errors.push(`${label}: ${error.message}`);
        }
    }

    // Client details or group name changed: keep every transfer in step.
    if (body.group && ['name', 'company', 'customer_name', 'customer_email', 'customer_phone', 'currency'].some(k => k in body.group)) {
        const { error } = await supabaseAdmin.from('bookings').update({ ...client, tags: groupTag, currency: group.currency || 'SAR' }).eq('group_id', params.id).is('deleted_at', null);
        if (error) errors.push(`Client details on transfers: ${error.message}`);
    }
    // Group status applied to all transfers at once ("Confirm all").
    if (body.applyStatusToAll && body.group?.status) {
        const s = body.group.status;
        const q = supabaseAdmin.from('bookings').update({ status: s }).eq('group_id', params.id).is('deleted_at', null);
        // Never turn finished or cancelled transfers back into confirmed ones.
        const { error } = s === 'confirmed' ? await q.in('status', ['pending', 'quote_sent']) : await q;
        if (error) errors.push(`Status on transfers: ${error.message}`);
    }

    const fresh = await load(params.id);
    if ('error' in fresh) return NextResponse.json({ error: fresh.error }, { status: 500 });
    return NextResponse.json({ ...fresh, errors });
}
