'use client';

// One invoice (or ?type=receipt) for a whole group booking: every transfer,
// the extra lines, discount, VAT, payments received and the balance.
// Print with the browser (Save as PDF).

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Loader2, Printer } from 'lucide-react';
import { adminFetch } from '@/lib/admin-fetch';
import { ksaToday } from '@/lib/ksa-time';
import { groupTotals, money, time12, type BookingGroup } from '@/lib/booking-groups';

type Tr = { id: string; pickup_date: string | null; pickup_time: string | null; pickup_location: string; destination: string; vehicle_type: string; passengers: number | null; total_price: number | null; status: string; trip_type?: string | null; duration_hours?: number | null; flight_number?: string | null };

const niceDate = (d?: string | null) => (d ? new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : 'TBC');

export default function GroupInvoicePage({ params }: { params: { id: string } }) {
    const search = useSearchParams();
    const isReceipt = search.get('type') === 'receipt';
    const [group, setGroup] = useState<BookingGroup | null>(null);
    const [transfers, setTransfers] = useState<Tr[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [bank, setBank] = useState<Record<string, string>>({});
    const [showBank, setShowBank] = useState(false);

    useEffect(() => {
        adminFetch(`/api/admin/groups/${params.id}/`).then(async res => {
            const j = await res.json().catch(() => ({}));
            if (!res.ok) { setError(j.error || `HTTP ${res.status}`); return; }
            setGroup(j.group); setTransfers(j.transfers || []);
        });
        try { const b = localStorage.getItem('invoice-bank-details'); if (b) setBank(JSON.parse(b)); } catch { /* no saved bank details */ }
    }, [params.id]);

    if (error) return <p className="p-8 text-red-600">{error}</p>;
    if (!group) return <p className="p-8 text-gray-500 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</p>;

    const curr = group.currency || 'SAR';
    const active = transfers.filter(t => t.status !== 'cancelled');
    const tot = groupTotals(group, transfers);
    const ref = `GRP-${group.id.slice(0, 8).toUpperCase()}`;
    const dates = active.map(t => t.pickup_date).filter(Boolean).sort() as string[];
    const title = isReceipt ? 'Payment Receipt' : 'Invoice';
    const hasBank = !!(bank.iban || bank.accountNumber);

    return (
        <div className="min-h-screen bg-gray-100 py-6 print:bg-white print:py-0">
            <div className="max-w-4xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 px-4 print:hidden">
                <p className="text-sm text-gray-600">{title} for <b>{group.name}</b>. Use Print → Save as PDF.</p>
                <div className="flex items-center gap-4">
                    {!isReceipt && hasBank && <label className="text-sm flex items-center gap-2"><input type="checkbox" checked={showBank} onChange={e => setShowBank(e.target.checked)} /> Show bank details</label>}
                    <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-md bg-gray-900 px-4 py-2 text-sm font-bold text-white"><Printer className="w-4 h-4" /> Print / PDF</button>
                </div>
            </div>

            <div className="max-w-4xl mx-auto bg-white p-10 shadow print:shadow-none print:p-6 text-[13px] text-gray-800">
                <header className="flex justify-between gap-6 border-b-2 border-gray-900 pb-5 mb-6">
                    <div>
                        <p className="text-2xl font-black text-gray-900">Taxi Service KSA</p>
                        <p className="text-gray-500">Private Transportation &amp; Chauffeur Services</p>
                        <p className="mt-2">+966 57 580 6733 · info@taxiserviceksa.com · www.taxiserviceksa.com</p>
                    </div>
                    <div className="text-right">
                        <p className="text-2xl font-black uppercase tracking-wide">{title}</p>
                        <p>No. <b>{ref}</b></p>
                        <p>Date: {niceDate(ksaToday())}</p>
                    </div>
                </header>

                <section className="grid grid-cols-2 gap-6 mb-6">
                    <div>
                        <p className="text-[11px] font-bold uppercase text-gray-500">Bill to</p>
                        {group.company && <p className="font-bold">{group.company}</p>}
                        {group.customer_name && <p>{group.customer_name}</p>}
                        {group.customer_email && <p>{group.customer_email}</p>}
                        {group.customer_phone && <p>{group.customer_phone}</p>}
                    </div>
                    <div className="text-right">
                        <p className="text-[11px] font-bold uppercase text-gray-500">Service</p>
                        <p className="font-bold">{group.name}</p>
                        <p>{tot.count} services · {dates.length ? `${niceDate(dates[0])} – ${niceDate(dates[dates.length - 1])}` : 'dates TBC'}</p>
                    </div>
                </section>

                <table className="w-full border-collapse mb-6">
                    <thead>
                        <tr className="bg-gray-900 text-white text-left text-[11px] uppercase">
                            <th className="px-2 py-2 w-8">#</th><th className="px-2 py-2">Date</th><th className="px-2 py-2">Time</th><th className="px-2 py-2">Service</th><th className="px-2 py-2">Vehicle</th><th className="px-2 py-2 text-right">Pax</th><th className="px-2 py-2 text-right">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        {active.map((t, i) => (
                            <tr key={t.id} className="border-b border-gray-200 align-top break-inside-avoid">
                                <td className="px-2 py-1.5">{i + 1}</td>
                                <td className="px-2 py-1.5 whitespace-nowrap">{niceDate(t.pickup_date)}</td>
                                <td className="px-2 py-1.5 whitespace-nowrap">{time12(t.pickup_time)}</td>
                                <td className="px-2 py-1.5">
                                    {t.trip_type === 'hourly'
                                        ? <>Car with driver{t.duration_hours ? `, ${t.duration_hours} hours` : ''}{t.pickup_location ? ` from ${t.pickup_location}` : ''}</>
                                        : <>{t.pickup_location} → {t.destination}</>}
                                    {t.flight_number && <span className="text-gray-500"> (flight {t.flight_number})</span>}
                                </td>
                                <td className="px-2 py-1.5">{t.vehicle_type}</td>
                                <td className="px-2 py-1.5 text-right">{t.passengers ?? ''}</td>
                                <td className="px-2 py-1.5 text-right whitespace-nowrap">{t.total_price ? money(curr, t.total_price) : '—'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <section className="ml-auto w-full max-w-sm space-y-1 mb-6">
                    <div className="flex justify-between"><span>Services ({tot.count})</span><span>{money(curr, tot.transfersTotal)}</span></div>
                    {tot.extras.map((x, i) => <div key={i} className="flex justify-between"><span>{x.label}</span><span>{money(curr, x.amount)}</span></div>)}
                    {tot.discount > 0 && <div className="flex justify-between text-emerald-700"><span>{group.discount_label || 'Discount'}</span><span>− {money(curr, tot.discount)}</span></div>}
                    {group.vat_added
                        ? <><div className="flex justify-between border-t pt-1"><span>Subtotal</span><span>{money(curr, tot.net)}</span></div><div className="flex justify-between"><span>VAT 15%</span><span>{money(curr, tot.vat)}</span></div></>
                        : <p className="text-[11px] text-gray-500">No VAT added (cash / bank transfer).</p>}
                    <div className="flex justify-between border-t-2 border-gray-900 pt-1.5 text-base font-black"><span>Total</span><span>{money(curr, tot.total)}</span></div>
                    {tot.payments.map((p, i) => (
                        <div key={i} className="flex justify-between text-emerald-700"><span>Paid{p.note ? ` – ${p.note}` : ''} ({p.method}{p.date ? `, ${niceDate(p.date)}` : ''})</span><span>− {money(curr, p.amount)}</span></div>
                    ))}
                    <div className={`flex justify-between text-base font-black ${tot.balance > 0 ? 'text-red-700' : 'text-emerald-700'}`}><span>{tot.balance > 0 ? 'Balance due' : 'Paid in full'}</span><span>{money(curr, Math.max(0, tot.balance))}</span></div>
                </section>

                {isReceipt && (
                    <p className="mb-6 rounded border border-emerald-200 bg-emerald-50 p-3">
                        Received with thanks: <b>{money(curr, tot.paid)}</b> from {group.company || group.customer_name || group.name}.
                        {tot.balance > 0 ? <> Remaining balance: <b>{money(curr, tot.balance)}</b>.</> : ' The booking is paid in full.'}
                    </p>
                )}

                {!isReceipt && showBank && hasBank && (
                    <section className="mb-6 rounded border border-gray-200 p-3">
                        <p className="font-bold mb-1">Bank transfer details</p>
                        {bank.bankName && <p>Bank: {bank.bankName}</p>}
                        {bank.accountName && <p>Account name: {bank.accountName}</p>}
                        {bank.accountNumber && <p>Account number: {bank.accountNumber}</p>}
                        {bank.iban && <p>IBAN: {bank.iban}</p>}
                        {bank.swiftCode && <p>SWIFT / BIC: {bank.swiftCode}</p>}
                    </section>
                )}

                <footer className="border-t pt-3 text-center text-[11px] text-gray-500">
                    Thank you for choosing Taxi Service KSA. Extra services requested during the stay are charged separately after the price is confirmed with you.
                </footer>
            </div>
        </div>
    );
}
