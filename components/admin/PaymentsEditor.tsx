'use client';

import { useState } from 'react';
import { Plus, Trash2, Wallet } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { ksaToday } from '@/lib/ksa-time';
import { readExtras, extrasTotal } from '@/lib/extra-charges';
import { PAYMENT_METHODS, readPayments, paymentsTotal, paymentsPatch, amountDue, type Payment } from '@/lib/payments';

type PayBooking = {
    id: string;
    total_price?: number | null;
    vat_added?: boolean | null;
    extra_charges?: unknown;
    currency?: string | null;
    payments?: unknown;
};

/** Record the payments received for a booking (cash, bank transfer, card... in parts). */
export default function PaymentsEditor({ booking, onSaved }: {
    booking: PayBooking;
    onSaved: (patch: Record<string, unknown>) => void;
}) {
    const curr = booking.currency || 'SAR';
    const due = amountDue(booking, extrasTotal(readExtras(booking.extra_charges)));
    const saved = readPayments(booking.payments);
    const [rows, setRows] = useState<{ method: string; amount: string; date: string; note: string }[]>(
        saved.map(p => ({ method: p.method, amount: String(p.amount), date: p.date || '', note: p.note || '' })),
    );
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [msg, setMsg] = useState<string | null>(null);

    const clean: Payment[] = rows
        .map(r => ({ method: r.method, amount: Math.round((Number(r.amount) || 0) * 100) / 100, date: r.date || null, note: r.note.trim() || null }))
        .filter(p => p.amount > 0);
    const shown = editing ? clean : saved;
    const paid = paymentsTotal(shown);
    const balance = Math.round((due - paid) * 100) / 100;
    const update = (i: number, k: 'method' | 'amount' | 'date' | 'note', v: string) => { setMsg(null); setRows(rs => rs.map((r, j) => (j === i ? { ...r, [k]: v } : r))); };

    const save = async () => {
        setSaving(true);
        setMsg(null);
        const patch = paymentsPatch(clean, due);
        const { error } = await supabase.from('bookings').update(patch).eq('id', booking.id);
        setSaving(false);
        if (error) {
            setMsg(error.code === '42703' || error.code === 'PGRST204'
                ? 'Not saved: run add_booking_payments.sql once in the Supabase SQL Editor.'
                : `Not saved: ${error.message}`);
            return;
        }
        setEditing(false);
        setMsg('Saved ✓');
        onSaved(patch);
    };

    return (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-emerald-700" />
                    <span className="text-sm font-bold text-emerald-900">Payments received</span>
                </div>
                {!editing && (
                    <button type="button" onClick={() => { setEditing(true); setMsg(null); if (!rows.length) setRows([{ method: 'Cash', amount: '', date: ksaToday(), note: '' }]); }} className="rounded-md bg-emerald-700 px-3 h-8 text-xs font-bold text-white hover:bg-emerald-800">
                        {saved.length ? 'Edit Payments' : 'Add Payment'}
                    </button>
                )}
            </div>

            {!editing && saved.length > 0 && (
                <div className="space-y-1">
                    {saved.map((p, i) => (
                        <div key={i} className="flex justify-between gap-2 text-xs text-gray-800 bg-white rounded-md border border-emerald-100 px-3 py-1.5">
                            <span><b>{p.method}</b>{p.date ? ` · ${p.date}` : ''}{p.note ? ` · ${p.note}` : ''}</span>
                            <b className="whitespace-nowrap">{curr} {p.amount}</b>
                        </div>
                    ))}
                </div>
            )}

            {editing && (
                <div className="space-y-2">
                    {rows.map((r, i) => (
                        <div key={i} className="grid grid-cols-2 sm:grid-cols-[130px_100px_130px_1fr_auto] gap-2 items-center bg-white rounded-md border border-emerald-100 p-2">
                            <select value={r.method} onChange={e => update(i, 'method', e.target.value)} className="h-8 rounded border border-gray-300 px-1 text-xs bg-white">
                                {PAYMENT_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
                            </select>
                            <input type="number" min={0} inputMode="decimal" value={r.amount} onChange={e => update(i, 'amount', e.target.value)} placeholder="Amount" className="h-8 rounded border border-gray-300 px-2 text-xs font-bold" />
                            <input type="date" value={r.date} onChange={e => update(i, 'date', e.target.value)} className="h-8 rounded border border-gray-300 px-1 text-xs" />
                            <input value={r.note} onChange={e => update(i, 'note', e.target.value)} placeholder="Note (optional)" className="h-8 rounded border border-gray-300 px-2 text-xs" />
                            <button type="button" aria-label="Remove payment" onClick={() => setRows(rs => rs.filter((_, j) => j !== i))} className="justify-self-end text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                        </div>
                    ))}
                    <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => setRows(rs => [...rs, { method: rs.some(r => r.method === 'Cash') ? 'Bank Transfer' : 'Cash', amount: '', date: ksaToday(), note: '' }])} className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-white px-2.5 h-8 text-xs font-semibold text-emerald-800"><Plus className="w-3.5 h-3.5" /> Add another payment</button>
                        {balance > 0 && <button type="button" onClick={() => setRows(rs => [...rs, { method: 'Cash', amount: String(balance), date: ksaToday(), note: '' }])} className="rounded-md border border-gray-200 bg-white px-2.5 h-8 text-xs font-semibold text-gray-700">+ Balance {curr} {balance}</button>}
                    </div>
                </div>
            )}

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-md bg-white border border-emerald-100 py-1.5"><p className="text-gray-500">Total due</p><p className="font-bold text-gray-900">{curr} {due}</p></div>
                <div className="rounded-md bg-white border border-emerald-100 py-1.5"><p className="text-gray-500">Paid</p><p className="font-bold text-emerald-800">{curr} {paid}</p></div>
                <div className="rounded-md bg-white border border-emerald-100 py-1.5"><p className="text-gray-500">{balance < 0 ? 'Overpaid' : 'Balance'}</p><p className={`font-bold ${balance > 0 ? 'text-red-700' : 'text-gray-900'}`}>{curr} {Math.abs(balance)}</p></div>
            </div>

            {editing && (
                <div className="flex items-center gap-2">
                    <button type="button" disabled={saving} onClick={save} className="rounded-md bg-emerald-700 px-3 h-9 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50">{saving ? 'Saving…' : 'Save Payments'}</button>
                    <button type="button" disabled={saving} onClick={() => { setEditing(false); setMsg(null); setRows(saved.map(p => ({ method: p.method, amount: String(p.amount), date: p.date || '', note: p.note || '' }))); }} className="px-2 h-9 text-xs text-gray-500 hover:underline">Cancel</button>
                </div>
            )}
            {msg && <p className={`text-xs font-semibold ${msg.startsWith('Saved') ? 'text-emerald-700' : 'text-red-700'}`}>{msg}</p>}
            {!editing && saved.length === 0 && <p className="text-xs text-gray-500">No payments recorded yet. Add each payment as it comes in (e.g. cash to driver + bank transfer).</p>}
        </div>
    );
}
