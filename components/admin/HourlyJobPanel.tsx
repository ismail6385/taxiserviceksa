'use client';

import { useState } from 'react';
import { Clock, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { readExtras, type ExtraCharge } from '@/lib/extra-charges';
import { ksaToday, ksaNowTime } from '@/lib/ksa-time';

// Hourly hire: booked N hours. When the job ends the admin enters the hours
// actually used; any extra hours x rate become an "Extra hours" line in the
// booking's extra charges, which the invoice, receipt and driver message
// already add to the total. One "Extra hours" line per booking: completing
// again replaces it instead of adding a second one.
export const EXTRA_HOURS_PREFIX = 'Extra hours';

type HourlyBooking = {
    id: string;
    vehicle_type?: string | null;
    duration_hours?: number | null;
    total_price?: number | null;
    currency?: string | null;
    status: string;
    internal_notes?: string | null;
    extra_charges?: unknown;
    pickup_date?: string | null;
    trip_started_at?: string | null;
};

// Hours from the recorded start time (Start Job) until now, KSA time,
// rounded up to the next half hour. Only for a job that started today.
function hoursSinceStart(b: HourlyBooking): number | null {
    if (!b.trip_started_at || b.pickup_date !== ksaToday()) return null;
    const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + (m || 0); };
    let mins = toMin(ksaNowTime()) - toMin(b.trip_started_at);
    if (mins < 0) mins += 24 * 60;
    return Math.ceil(mins / 30) / 2;
}

export default function HourlyJobPanel({ booking, hourlyRates, onCompleted }: {
    booking: HourlyBooking;
    hourlyRates: Record<string, number>;
    /** Called after saving; markCompleted=true when the status should become Completed. */
    onCompleted: (patch: { extra_charges: ExtraCharge[] | null; internal_notes: string }, markCompleted: boolean) => Promise<void> | void;
}) {
    const booked = Number(booking.duration_hours || 0);
    const curr = booking.currency || 'SAR';
    const extras = readExtras(booking.extra_charges);
    const existingExtra = extras.find(e => e.label.startsWith(EXTRA_HOURS_PREFIX));
    // Rate: the Pricing page rate for this vehicle, else this job's own price per booked hour.
    const defaultRate = hourlyRates[booking.vehicle_type || ''] || (booked > 0 && booking.total_price ? Math.round(Number(booking.total_price) / booked) : 0);

    const [open, setOpen] = useState(false);
    const sinceStart = hoursSinceStart(booking);
    const [actual, setActual] = useState<string>(sinceStart ? String(sinceStart) : booked ? String(booked) : '');
    const [rate, setRate] = useState<string>(defaultRate ? String(defaultRate) : '');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const actualNum = Number(actual) || 0;
    const extraHours = Math.max(0, Math.round((actualNum - booked) * 100) / 100);
    const extraAmount = Math.round(extraHours * (Number(rate) || 0) * 100) / 100;
    const basePrice = Number(booking.total_price || 0);
    const otherExtras = extras.filter(e => !e.label.startsWith(EXTRA_HOURS_PREFIX));
    const newTotal = basePrice + otherExtras.reduce((s, e) => s + e.amount, 0) + extraAmount;

    const save = async (markCompleted: boolean) => {
        if (!actualNum || actualNum <= 0) { setError('Enter the hours actually used.'); return; }
        if (extraHours > 0 && !(Number(rate) > 0)) { setError('Enter the rate per extra hour.'); return; }
        setSaving(true);
        setError(null);
        const nextExtras: ExtraCharge[] = [
            ...otherExtras,
            ...(extraHours > 0 ? [{ label: `${EXTRA_HOURS_PREFIX}: ${extraHours} h × ${curr} ${Number(rate)}`, amount: extraAmount }] : []),
        ];
        const note = `⏱ [${ksaToday()}] Hourly job: ${actualNum} h used (${booked} h booked)${extraHours > 0 ? `, ${extraHours} extra h × ${curr} ${Number(rate)} = ${curr} ${extraAmount}` : ', no extra hours'}`;
        const internal_notes = booking.internal_notes ? `${booking.internal_notes}\n${note}` : note;
        const extra_charges = nextExtras.length ? nextExtras : null;
        const { error: dbError } = await supabase.from('bookings').update({ extra_charges, internal_notes }).eq('id', booking.id);
        if (dbError) {
            setSaving(false);
            setError(dbError.code === '42703' || dbError.code === 'PGRST204'
                ? 'Not saved: run add_booking_extra_charges.sql in the Supabase SQL Editor once.'
                : `Not saved: ${dbError.message}`);
            return;
        }
        await onCompleted({ extra_charges, internal_notes }, markCompleted);
        setSaving(false);
        setOpen(false);
    };

    return (
        <div className="rounded-lg border border-violet-200 bg-violet-50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-violet-700" />
                    <span className="text-sm font-bold text-violet-900">Hourly Job</span>
                    <span className="text-xs text-violet-800">{booked ? `${booked} hours booked` : 'hours not set'}{basePrice ? ` · ${curr} ${basePrice}` : ''}</span>
                </div>
                {!open && (
                    <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-md bg-violet-700 px-3 h-8 text-xs font-bold text-white hover:bg-violet-800">
                        <CheckCircle2 className="w-4 h-4" /> {existingExtra || booking.status === 'completed' ? 'Edit Hours Used' : 'Complete Hourly Job'}
                    </button>
                )}
            </div>
            {existingExtra && !open && (
                <p className="text-xs text-violet-900">{existingExtra.label} = <b>{curr} {existingExtra.amount}</b> (on the invoice and receipt)</p>
            )}
            {open && (
                <div className="space-y-3">
                    {booking.trip_started_at && (
                        <p className="text-xs text-violet-900">Started at <b>{booking.trip_started_at.slice(0, 5)}</b>{sinceStart ? <> · <b>{sinceStart} h</b> so far (filled in below, change if needed)</> : null}</p>
                    )}
                    <div className="grid grid-cols-2 gap-3">
                        <label className="text-xs font-semibold text-gray-700">Hours actually used
                            <input type="number" min={0} step="0.5" inputMode="decimal" value={actual} onChange={e => setActual(e.target.value)} className="mt-1 w-full h-9 rounded-md border border-gray-300 px-2 text-sm font-bold bg-white" />
                        </label>
                        <label className="text-xs font-semibold text-gray-700">Rate per extra hour ({curr})
                            <input type="number" min={0} inputMode="decimal" value={rate} onChange={e => setRate(e.target.value)} placeholder="e.g. 100" className="mt-1 w-full h-9 rounded-md border border-gray-300 px-2 text-sm font-bold bg-white" />
                        </label>
                    </div>
                    <div className="rounded-md bg-white border border-violet-100 px-3 py-2 text-xs text-gray-800 space-y-0.5">
                        <div>Booked: <b>{booked} h</b> · Used: <b>{actualNum || 0} h</b> · Extra: <b>{extraHours} h</b></div>
                        <div>Extra charge: <b>{curr} {extraAmount}</b>{extraHours > 0 ? ` (${extraHours} × ${Number(rate) || 0})` : ''}</div>
                        <div>New total: <b>{curr} {newTotal}</b>{otherExtras.length ? ' (incl. other extra charges)' : ''}</div>
                        {!hourlyRates[booking.vehicle_type || ''] && <div className="text-gray-500">Rate suggested from this job&apos;s price per booked hour. Set hourly rates in Admin → Pricing to use those instead.</div>}
                    </div>
                    {error && <p className="text-xs font-semibold text-red-700">{error}</p>}
                    <div className="flex flex-wrap gap-2">
                        <button type="button" disabled={saving} onClick={() => save(true)} className="rounded-md bg-violet-700 px-3 h-9 text-xs font-bold text-white hover:bg-violet-800 disabled:opacity-50">
                            {saving ? 'Saving…' : booking.status === 'completed' ? 'Save Hours' : 'Save & Mark Completed'}
                        </button>
                        {booking.status !== 'completed' && (
                            <button type="button" disabled={saving} onClick={() => save(false)} className="rounded-md border border-violet-300 bg-white px-3 h-9 text-xs font-bold text-violet-800 hover:bg-violet-100 disabled:opacity-50">Save Hours Only</button>
                        )}
                        <button type="button" disabled={saving} onClick={() => { setOpen(false); setError(null); }} className="px-2 h-9 text-xs text-gray-500 hover:underline">Cancel</button>
                    </div>
                </div>
            )}
        </div>
    );
}
