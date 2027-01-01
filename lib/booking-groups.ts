// Group bookings (add_booking_groups.sql): one client, many transfers.
// The money lives on the group; each transfer is a normal booking row.

import { readPayments, paymentsTotal, type Payment } from './payments';

export const GROUP_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'] as const;

/** Transfers in a group are paid to the office, so drivers never collect cash for them. */
export const GROUP_PAYMENT_METHOD = 'Group account (paid to office)';

export interface ExtraLine { label: string; amount: number }

export interface BookingGroup {
    id: string;
    name: string;
    company?: string | null;
    customer_name?: string | null;
    customer_email?: string | null;
    cc_emails?: string | null;
    customer_phone?: string | null;
    currency: string;
    discount_amount: number;
    discount_label?: string | null;
    extra_lines?: ExtraLine[] | null;
    vat_added: boolean;
    payments?: Payment[] | null;
    status: string;
    notes?: string | null;
    created_at?: string;
    updated_at?: string;
}

/** Booking columns a group transfer uses (what the group editor shows and saves). */
export const TRANSFER_FIELDS = [
    'pickup_date', 'pickup_time', 'pickup_location', 'destination', 'passengers', 'luggage',
    'vehicle_type', 'total_price', 'driver_name', 'driver_phone', 'driver_plate', 'flight_number',
    'special_requests', 'status', 'trip_type', 'duration_hours',
] as const;

export interface GroupTransfer {
    id?: string;
    pickup_date: string | null;
    pickup_time: string | null;
    pickup_location: string;
    destination: string;
    passengers: number | null;
    luggage: number | null;
    vehicle_type: string;
    total_price: number | null;
    driver_name?: string | null;
    driver_phone?: string | null;
    driver_plate?: string | null;
    flight_number?: string | null;
    special_requests?: string | null;
    status: string;
    trip_type?: string | null;
    duration_hours?: number | null;
    internal_notes?: string | null;
}

export const round2 = (n: number) => Math.round((Number(n) || 0) * 100) / 100;

export function readExtraLines(v: unknown): ExtraLine[] {
    if (!Array.isArray(v)) return [];
    return v
        .map((x: Record<string, unknown>) => ({ label: String(x?.label || '').trim(), amount: round2(Number(x?.amount)) }))
        .filter(x => x.label && x.amount !== 0);
}

/** Every money figure of a group, worked out the same way everywhere (page, invoice, receipt). */
export function groupTotals(group: Pick<BookingGroup, 'discount_amount' | 'extra_lines' | 'vat_added' | 'payments'>, transfers: { total_price?: number | null; status?: string | null }[]) {
    const active = transfers.filter(t => t.status !== 'cancelled');
    const transfersTotal = round2(active.reduce((s, t) => s + (Number(t.total_price) || 0), 0));
    const extras = readExtraLines(group.extra_lines);
    const extrasTotal = round2(extras.reduce((s, x) => s + x.amount, 0));
    const discount = round2(Number(group.discount_amount) || 0);
    const net = round2(transfersTotal + extrasTotal - discount);
    const vat = group.vat_added ? round2(net * 0.15) : 0;
    const total = round2(net + vat);
    const payments = readPayments(group.payments);
    const paid = paymentsTotal(payments);
    const balance = round2(total - paid);
    const priced = active.filter(t => t.total_price != null && t.total_price !== 0).length;
    return { count: active.length, cancelled: transfers.length - active.length, priced, transfersTotal, extras, extrasTotal, discount, net, vat, total, payments, paid, balance };
}

export const money = (curr: string, n: number) =>
    `${curr} ${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(round2(n)) ? 0 : 2, maximumFractionDigits: 2 })}`;

/** "10:10" / "10:10:00" -> "10:10 AM"; empty -> "Time TBC". */
export function time12(t?: string | null): string {
    if (!t) return 'Time TBC';
    const [h, m] = t.split(':').map(Number);
    if (!Number.isFinite(h)) return t;
    return `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
