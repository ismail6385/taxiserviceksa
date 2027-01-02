import { NextRequest, NextResponse } from 'next/server';
import { ksaToday } from '@/lib/ksa-time';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { sendMail } from '@/lib/mail-server';
import { sendLogged, appendBookingLog } from '@/lib/email-log';
import { time12 } from '@/lib/booking-groups';
import { returnLegs, nextLegs, itineraryRows } from '@/lib/trip-legs';
import { renderEmail, para, card, rows, highlight, notice, buttons, esc, niceDate, dataTable } from '@/lib/email-layout';

export const dynamic = 'force-dynamic';
// Always read the live email log, or a reminder could be sent twice.
export const fetchCache = 'force-no-store';
export const runtime = 'nodejs';

function formatTime12h(timeStr?: string): string {
    if (!timeStr) return '—';
    try {
        const parts = timeStr.split(':');
        if (parts.length < 2) return timeStr;
        let hours = parseInt(parts[0], 10);
        const minutes = parts[1];
        if (isNaN(hours)) return timeStr;
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12;
        hours = hours ? hours : 12;
        return `${hours}:${minutes} ${ampm}`;
    } catch {
        return timeStr;
    }
}

export async function GET(request: NextRequest) {
    // Verify cron secret to prevent unauthorized calls
    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tomorrowStr = ksaToday(1); // YYYY-MM-DD, Saudi date

    // Fetch confirmed bookings for tomorrow that haven't been reminded yet
    const { data: bookings, error } = await supabaseAdmin
        .from('bookings')
        .select('*')
        .eq('pickup_date', tomorrowStr)
        .eq('status', 'confirmed')
        .is('deleted_at', null)
        .eq('reminder_sent', false);

    if (error) {
        console.error('Reminder cron error:', error);
        return NextResponse.json({ error: 'DB error' }, { status: 500 });
    }

    // Return legs of round trips whose return date is tomorrow. The outbound
    // trip may already be completed, so confirmed and completed both count.
    // reminder_sent belongs to the outbound trip; a sent return reminder is
    // recorded in the booking's email log (internal_notes) instead.
    const RETURN_LABEL = 'Return trip reminder';
    const { data: roundTrips, error: returnError } = await supabaseAdmin
        .from('bookings')
        .select('*')
        .eq('return_date', tomorrowStr)
        .in('status', ['confirmed', 'completed', 'in_progress'])
        .is('deleted_at', null);
    if (returnError) console.error('Return reminder query error:', returnError);
    const returns = returnLegs(roundTrips || []).filter((b) => !String(b.internal_notes || '').includes(`✅ ${RETURN_LABEL} sent`));

    // Later trips of multi-trip bookings (itinerary_legs) that are tomorrow,
    // e.g. day 2 of Makkah to Riyadh to Dubai. At most one reminder per
    // booking per day, and none when its first trip is also tomorrow.
    const { data: multi, error: multiError } = await supabaseAdmin
        .from('bookings')
        .select('*')
        .contains('itinerary_legs', JSON.stringify([{ date: tomorrowStr }]))
        .in('status', ['confirmed', 'completed', 'in_progress'])
        .is('group_id', null)
        .is('deleted_at', null);
    if (multiError) console.error('Multi-trip reminder query error:', multiError);
    const nextLabel = (no?: number) => `Trip ${no} reminder`;
    const next = (multi || []).filter((b) => b.pickup_date !== tomorrowStr)
        .flatMap((b) => nextLegs([b]).filter((l) => l.pickup_date === tomorrowStr).slice(0, 1))
        .filter((b) => !String(b.internal_notes || '').includes(`✅ ${nextLabel(b._legNo)} sent`));

    // Transfers of a group booking (add_booking_groups.sql) get ONE email per
    // group listing all of tomorrow's transfers, sent to the group contact.
    const grouped = (bookings || []).filter((b) => b.group_id);
    const all = [...(bookings || []).filter((b) => !b.group_id), ...returns, ...next];
    if (all.length === 0 && grouped.length === 0) {
        return NextResponse.json({ message: 'No reminders to send', date: tomorrowStr });
    }

    let sent = 0;
    const groupIds = Array.from(new Set(grouped.map((b) => String(b.group_id))));
    if (groupIds.length) {
        const { data: groups, error: gErr } = await supabaseAdmin.from('booking_groups').select('*').in('id', groupIds);
        if (gErr) console.error('Group reminder query error:', gErr);
        for (const grp of groups || []) {
            if (grp.status === 'cancelled') continue;
            const list = grouped.filter((b) => b.group_id === grp.id)
                .sort((a, b) => (a.pickup_time || '99').localeCompare(b.pickup_time || '99'));
            const to = grp.customer_email || list.find((b) => b.customer_email)?.customer_email;
            if (!to || !list.length) continue;
            const cc = String(grp.cc_emails || '').split(/[,;\s]+/).map((e: string) => e.trim()).filter((e: string) => /@/.test(e) && e.toLowerCase() !== String(to).toLowerCase());
            const tbc = list.filter((b) => !b.pickup_time).length;
            const table = dataTable(['Time', 'Service', 'Vehicle', 'Driver'], list.map((b) => [
                esc(time12(b.pickup_time)),
                b.trip_type === 'hourly'
                    ? `Car with driver${b.duration_hours ? ` (${b.duration_hours} h)` : ''}${b.pickup_location ? `, from ${esc(b.pickup_location)}` : ''}${b.special_requests ? `<br><span style="color:#64748b;font-size:12px">${esc(b.special_requests)}</span>` : ''}`
                    : `${esc(b.pickup_location)} → ${esc(b.destination)}${b.flight_number ? ` (flight ${esc(b.flight_number)})` : ''}${b.passengers ? `<br><span style="color:#64748b;font-size:12px">${b.passengers} pax${b.special_requests ? ` · ${esc(b.special_requests)}` : ''}</span>` : ''}`,
                esc(b.vehicle_type),
                b.driver_name ? `${esc(b.driver_name)}${b.driver_phone ? `<br><a href="tel:${esc(b.driver_phone)}">${esc(b.driver_phone)}</a>` : ''}` : 'To be assigned',
            ]));
            const label = `Group reminder (${list.length} transfers)`;
            try {
                await sendMail({
                    to, cc,
                    subject: `⏰ Tomorrow: ${list.length} transfer${list.length === 1 ? '' : 's'} — ${grp.name}`,
                    html: renderEmail({
                        preheader: `Your ${list.length} transfer(s) for ${grp.name} tomorrow, ${niceDate(tomorrowStr)}.`,
                        title: `Your Transfers Tomorrow`,
                        subtitle: esc(grp.name),
                        greeting: `Dear <strong>${esc(grp.customer_name || grp.company || 'Customer')}</strong>,`,
                        blocks: [
                            para(`This is a reminder of your <strong>${list.length}</strong> transfer${list.length === 1 ? '' : 's'} with <strong>Taxi Service KSA</strong> tomorrow, <strong>${niceDate(tomorrowStr)}</strong>.`),
                            table,
                            tbc ? notice(`⏰ <strong>${tbc} transfer${tbc === 1 ? ' has' : 's have'} no pickup time yet.</strong> Please send us the time on WhatsApp so the driver is ready.`, 'warning') : '',
                            para('If a time, pickup point or number of passengers has changed, just reply to this email or message us on WhatsApp.'),
                            buttons([{ href: `https://wa.me/966575806733?text=${encodeURIComponent(`Hello, about our transfers tomorrow (${grp.name}):\n`)}`, label: '💬 WhatsApp Us', tone: 'whatsapp' }]),
                        ],
                    }),
                });
                sent++;
                for (const b of list) {
                    await supabaseAdmin.from('bookings').update({ reminder_sent: true }).eq('id', b.id);
                    await appendBookingLog(b.id, `📧 [${new Date().toLocaleString('en-GB', { timeZone: 'Asia/Riyadh', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}] ✅ ${label} sent to ${[to, ...cc].join(', ')}`);
                }
            } catch (err) {
                console.error(`Group reminder failed for group ${grp.id}:`, err);
                for (const b of list) await appendBookingLog(b.id, `📧 ❌ ${label} FAILED to ${to} — ${String((err as Error)?.message || err).slice(0, 160)}`);
            }
        }
    }

    for (const booking of all) {
        const isReturn = booking._leg === 'return';
        const isNext = booking._leg === 'next';
        if (!booking.customer_email) continue;

        const refId = `#${String(booking.id).slice(0, 8).toUpperCase()}`;
        const pickupTimeDisplay = formatTime12h(booking.pickup_time);
        const whatsappMsg = encodeURIComponent(
            `Hello, I have a ${isReturn ? 'return trip' : 'booking'} tomorrow.\n\n*Ref:* ${refId}\n*Route:* ${booking.pickup_location} → ${booking.destination}\n*Time:* ${pickupTimeDisplay}\n*Vehicle:* ${booking.vehicle_type}`
        );

        try {
            const mail = {
                to: booking.customer_email,
                subject: `⏰ Reminder: Your ${isReturn ? 'Return ' : ''}Trip Tomorrow — ${pickupTimeDisplay}`,
                html: renderEmail({
                    preheader: `Reminder: your ${isReturn ? 'return ' : ''}trip ${booking.pickup_location || ''} → ${booking.destination || ''} is tomorrow${booking.pickup_time ? ` at ${pickupTimeDisplay}` : ''}.`,
                    title: isReturn ? 'Your Return Trip is Tomorrow' : 'Your Trip is Tomorrow',
                    subtitle: `Booking ${refId}`,
                    greeting: `Dear <strong>${esc(booking.customer_name) || 'Customer'}</strong>,`,
                    blocks: [
                        para(isReturn
                            ? 'This is a friendly reminder that the <strong>return trip</strong> of your round-trip booking with <strong>Taxi Service KSA</strong> is scheduled for <strong>tomorrow</strong>. If your return time or pickup point has changed, please let us know on WhatsApp.'
                            : 'This is a friendly reminder that your transfer with <strong>Taxi Service KSA</strong> is scheduled for <strong>tomorrow</strong>.'),
                        highlight({ label: 'Pickup Time', big: booking.pickup_time ? esc(pickupTimeDisplay) : 'To be confirmed', sub: niceDate(booking.pickup_date) }),
                        card('Trip Details', rows([
                            ['Booking Ref', refId],
                            ['Pickup', esc(booking.pickup_location)],
                            ['Destination', esc(booking.destination)],
                            ['Vehicle', esc(booking.vehicle_type)],
                            ['Passengers', `${booking.passengers ?? '—'}`],
                            // Every trip after the first, so the whole plan is in one place.
                            ...(isReturn ? [] : itineraryRows(booking).slice(isNext ? (booking._legNo || 1) - 1 : 0).map(([k, v]): [string, string] => [k, esc(v)])),
                            !isReturn && !isNext && booking.flight_number ? ['Flight', esc(booking.flight_number)] : null,
                            booking.driver_name ? ['Driver', `${esc(booking.driver_name)}${booking.driver_phone ? ` · <a href="tel:${esc(booking.driver_phone)}">${esc(booking.driver_phone)}</a>` : ''}`] : null,
                        ])),
                        notice('💡 <strong>Please be ready 10 minutes before pickup.</strong> Your driver will contact you on arrival.', 'warning'),
                        buttons([{ href: `https://wa.me/966575806733?text=${whatsappMsg}`, label: '💬 Contact Us on WhatsApp', tone: 'whatsapp' }]),
                    ],
                }),
            };
            if (isNext) {
                await sendLogged(booking.id, nextLabel(booking._legNo), mail, `trip ${booking.pickup_date}`);
                sent++;
                continue;
            }
            if (isReturn) {
                // Logged as "✅ Return trip reminder sent to ..." in Email Activity;
                // that line is what stops a second reminder.
                await sendLogged(booking.id, RETURN_LABEL, mail, `return ${booking.pickup_date}`);
                sent++;
                continue;
            }
            await sendMail(mail);
            sent++;
            // Mark reminder as sent to prevent duplicate emails
            const { error: markError } = await supabaseAdmin
                .from('bookings')
                .update({ reminder_sent: true })
                .eq('id', booking.id);

            if (markError) {
                console.error('Failed to mark reminder_sent:', markError);
            }
        } catch (err) {
            console.error(`Reminder failed for booking ${booking.id}:`, err);
        }
    }

    return NextResponse.json({ success: true, sent, date: tomorrowStr });
}
