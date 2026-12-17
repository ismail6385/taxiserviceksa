import { NextRequest, NextResponse } from 'next/server';
import { sendLogged } from '@/lib/email-log';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { getAdminSession, isInternalRequest } from '@/lib/admin-auth';
import { renderEmail, para, card, rows, buttons, whatsappUrl, whenText, changeRows } from '@/lib/email-layout';

async function appendEmailLog(bookingId: string, entry: string) {
    const { data } = await supabaseAdmin.from('bookings').select('internal_notes').eq('id', bookingId).single();
    const existing = data?.internal_notes || '';
    const updated = existing ? `${existing}\n${entry}` : entry;
    await supabaseAdmin.from('bookings').update({ internal_notes: updated }).eq('id', bookingId);
}

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function escapeHtml(str: unknown): string {
    if (str === null || str === undefined || str === '') return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

interface Change {
    field: string;
    oldValue: unknown;
    newValue: unknown;
}

export async function POST(request: NextRequest) {
    try {
        if (!isInternalRequest(request)) {
            const session = await getAdminSession(request);
            if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const ip = getClientIp(request);
        if (!checkRateLimit(`update-email:${ip}`, 10, 60_000)) {
            return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
        }

        const body = await request.json();
        const { bookingId, customerEmail, customerName, currency, changes } = body as {
            bookingId: string; customerEmail: string; customerName: string; currency?: string; changes: Change[];
        };

        if (!bookingId || !customerEmail || !Array.isArray(changes) || changes.length === 0) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        const safeName = escapeHtml(customerName);
        const curr = currency || 'SAR';
        const refId = bookingId.slice(0, 8).toUpperCase();

        // The booking as it is now, so the client gets the full up-to-date
        // trip in the same email (best effort: the email still goes without it).
        const { data: b } = await supabaseAdmin
            .from('bookings')
            .select('pickup_location, destination, pickup_date, pickup_time, vehicle_type, passengers, flight_number, has_return_trip, return_date, return_time, return_pickup_location, return_destination, total_price, currency, driver_name, driver_phone, driver_plate')
            .eq('id', bookingId)
            .single()
            .then((r: { data: Record<string, any> | null }) => r, () => ({ data: null }));
        const tripCard = b ? card('Your Trip Now', rows([
            ['Booking Ref', `#${refId}`],
            ['Pickup', escapeHtml(b.pickup_location)],
            ['Destination', escapeHtml(b.destination)],
            ['Date & Time', whenText(b.pickup_date, b.pickup_time)],
            b.has_return_trip && b.return_date ? ['Return', `${escapeHtml(b.return_pickup_location || b.destination)} → ${escapeHtml(b.return_destination || b.pickup_location)}<br>${whenText(b.return_date, b.return_time)}`] : null,
            ['Vehicle', escapeHtml(b.vehicle_type)],
            b.passengers ? ['Passengers', String(b.passengers)] : null,
            b.flight_number ? ['Flight', escapeHtml(b.flight_number)] : null,
            b.total_price ? ['Price', `${escapeHtml(b.currency || curr)} ${Number(b.total_price).toLocaleString('en-US', { maximumFractionDigits: 2 })}`] : null,
            b.driver_name ? ['Driver', `${escapeHtml(b.driver_name)}${b.driver_phone ? ` · ${escapeHtml(b.driver_phone)}` : ''}${b.driver_plate ? ` · ${escapeHtml(b.driver_plate)}` : ''}`] : null,
        ])) : '';

        const subject = `✏️ Your Booking Has Been Updated - #${refId}`;
        const html = renderEmail({
            preheader: `Updated on booking #${refId}: ${changes.map(c => c.field).join(', ')}.`,
            title: 'Booking Updated',
            subtitle: `Booking #${refId}`,
            greeting: `Dear <strong>${safeName || 'Customer'}</strong>,`,
            blocks: [
                para(`We have updated the following detail${changes.length > 1 ? 's' : ''} on your booking <strong>#${refId}</strong>:`),
                card('What Changed', changeRows(changes, curr)),
                tripCard,
                para('Questions about this change? Reply to this email or message us on WhatsApp.', { muted: true, size: 14 }),
                buttons([{ href: whatsappUrl(`Hello, about the update to my booking #${refId}.`), label: '💬 WhatsApp Us', tone: 'whatsapp' }]),
            ],
        });

        await sendLogged(bookingId, 'Update email', { to: customerEmail, subject, html }, `${changes.map(c => c.field).join(', ')} changed`);

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error sending update email:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
