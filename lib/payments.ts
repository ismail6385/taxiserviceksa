// Payments received for a booking, possibly in parts by different methods
// (e.g. SAR 500 cash to the driver + SAR 150 bank transfer). Stored as JSON
// in bookings.payments (add_booking_payments.sql). Saving them also keeps the
// older summary fields in step, so the invoice, receipt and reports that read
// those keep working:
//   deposit_amount = total received, payment_status = paid / partial / unpaid,
//   payment_method = "Cash to Driver" / "Bank Transfer" / "Cash + Bank Transfer"...

export const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'Card', 'Online Link', 'Other'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export interface Payment {
    method: PaymentMethod | string;
    amount: number;
    date?: string | null; // YYYY-MM-DD (KSA)
    note?: string | null;
}

export function readPayments(value: unknown): Payment[] {
    if (!Array.isArray(value)) return [];
    return value
        .map((p: Record<string, unknown>) => ({
            method: String(p?.method || 'Other'),
            amount: Math.round((Number(p?.amount) || 0) * 100) / 100,
            date: p?.date ? String(p.date) : null,
            note: p?.note ? String(p.note) : null,
        }))
        .filter(p => p.amount > 0);
}

export const paymentsTotal = (ps: Payment[]) => Math.round(ps.reduce((s, p) => s + p.amount, 0) * 100) / 100;

/** "Cash to Driver", "Bank Transfer", "Cash + Bank Transfer", "Cash + Card"... */
export function paymentMethodSummary(ps: Payment[]): string | null {
    const methods = Array.from(new Set(ps.map(p => p.method)));
    if (!methods.length) return null;
    if (methods.length === 1) return methods[0] === 'Cash' ? 'Cash to Driver' : methods[0];
    if (methods.length === 2 && methods.includes('Cash') && methods.includes('Bank Transfer')) return 'Cash + Bank Transfer';
    return methods.join(' + ');
}

/** What the customer owes in total: price (+15% VAT if added) + extra charges. */
export function amountDue(b: { total_price?: number | null; vat_added?: boolean | null; extra_charges?: unknown }, extrasTotal: number): number {
    const price = Number(b.total_price || 0);
    const vat = b.vat_added ? Math.round(price * 15) / 100 : 0;
    return Math.round((price + vat + extrasTotal) * 100) / 100;
}

/** Fields to save on the booking for this list of payments. */
export function paymentsPatch(ps: Payment[], due: number) {
    const paid = paymentsTotal(ps);
    const status = paid <= 0 ? 'unpaid' : due > 0 && paid + 0.009 >= due ? 'paid' : 'partial';
    const method = paymentMethodSummary(ps);
    return {
        payments: ps.length ? ps : null,
        deposit_amount: paid > 0 ? paid : null,
        payment_status: status,
        ...(method ? { payment_method: method } : {}),
    };
}
