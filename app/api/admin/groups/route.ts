import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { getAdminSession } from '@/lib/admin-auth';
import { groupTotals } from '@/lib/booking-groups';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const SETUP_HINT = 'Group bookings are not set up yet: run add_booking_groups.sql in Supabase > SQL Editor.';
const isMissingTable = (e: { code?: string; message?: string } | null) =>
    !!e && (e.code === '42P01' || e.code === 'PGRST205' || e.code === '42703' || /booking_groups|group_id/.test(e.message || ''));

// GET: all groups with their transfer count, dates and money summary.
export async function GET(request: Request) {
    if (!(await getAdminSession(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { data: groups, error } = await supabaseAdmin.from('booking_groups').select('*').order('created_at', { ascending: false });
    if (error) return NextResponse.json({ error: isMissingTable(error) ? SETUP_HINT : error.message, setup: isMissingTable(error) }, { status: isMissingTable(error) ? 424 : 500 });

    const ids = (groups || []).map(g => g.id);
    const { data: rows, error: bErr } = ids.length
        ? await supabaseAdmin.from('bookings').select('group_id,pickup_date,total_price,status').in('group_id', ids).is('deleted_at', null)
        : { data: [], error: null };
    if (bErr) return NextResponse.json({ error: isMissingTable(bErr) ? SETUP_HINT : bErr.message, setup: isMissingTable(bErr) }, { status: isMissingTable(bErr) ? 424 : 500 });

    const list = (groups || []).map(g => {
        const mine = (rows || []).filter(r => r.group_id === g.id);
        const dates = mine.map(r => r.pickup_date).filter(Boolean).sort();
        const t = groupTotals(g, mine);
        return { ...g, transfer_count: t.count, first_date: dates[0] || null, last_date: dates[dates.length - 1] || null, total: t.total, paid: t.paid, balance: t.balance };
    });
    return NextResponse.json({ groups: list });
}

// POST: create an empty group (transfers are added on the group page).
export async function POST(request: Request) {
    if (!(await getAdminSession(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const body = await request.json().catch(() => ({}));
    const name = String(body?.name || '').trim();
    if (!name) return NextResponse.json({ error: 'Enter a group name.' }, { status: 400 });

    const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);
    const { data, error } = await supabaseAdmin.from('booking_groups').insert([{
        name,
        company: str(body.company),
        customer_name: str(body.customer_name),
        customer_email: str(body.customer_email),
        customer_phone: str(body.customer_phone),
        currency: str(body.currency) || 'SAR',
    }]).select().single();
    if (error) return NextResponse.json({ error: isMissingTable(error) ? SETUP_HINT : error.message, setup: isMissingTable(error) }, { status: isMissingTable(error) ? 424 : 500 });
    return NextResponse.json({ group: data });
}
