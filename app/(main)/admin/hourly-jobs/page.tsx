'use client';

// Admin > Hourly Jobs: everything for hourly hire in one place - create an
// hourly job, set per-car hourly rates, see upcoming / to-complete jobs,
// record hours actually used (extra hours go on the invoice and receipt via
// HourlyJobPanel) and open the job's documents.

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Clock, Loader2, Plus, FileText, Receipt, ClipboardList, MessageCircle, ExternalLink, Save } from 'lucide-react';
import { supabase, vehicleClasses } from '@/lib/supabase';
import { fetchAll } from '@/lib/fetch-all';
import { adminFetch } from '@/lib/admin-fetch';
import { ksaToday, ksaNowTime } from '@/lib/ksa-time';
import { readExtras, extrasTotal } from '@/lib/extra-charges';
import HourlyJobPanel from '@/components/admin/HourlyJobPanel';
import PaymentsEditor from '@/components/admin/PaymentsEditor';

type Job = {
    id: string;
    created_at: string;
    customer_name: string | null;
    customer_phone: string | null;
    customer_email: string | null;
    pickup_location: string | null;
    destination: string | null;
    pickup_date: string | null;
    pickup_time: string | null;
    vehicle_type: string | null;
    duration_hours: number | null;
    total_price: number | null;
    currency: string | null;
    status: string;
    internal_notes: string | null;
    extra_charges?: unknown;
    driver_name?: string | null;
    special_requests?: string | null;
    trip_started_at?: string | null;
    payments?: unknown;
    vat_added?: boolean | null;
    payment_status?: string | null;
};

type Tab = 'upcoming' | 'progress' | 'complete' | 'done' | 'all';

const STATUSES: [string, string][] = [
    ['pending', 'Pending'], ['confirmed', 'Confirmed'], ['in_progress', 'In Progress'], ['completed', 'Completed'], ['cancelled', 'Cancelled'],
];

const VEHICLES = vehicleClasses.map(v => v.name);
const shortVehicle = (v: string) => v.replace(/\s*\(.*\)\s*$/, '');
const time12 = (t?: string | null) => {
    if (!t) return 'Time TBD';
    const [h, m] = t.split(':').map(Number);
    return `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
const STATUS_STYLE: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-800', quote_sent: 'bg-blue-100 text-blue-800', confirmed: 'bg-emerald-100 text-emerald-800',
    in_progress: 'bg-violet-100 text-violet-800', completed: 'bg-gray-200 text-gray-700', cancelled: 'bg-red-100 text-red-700',
};

const blankForm = () => ({
    customer_name: '', customer_phone: '', customer_email: '', pickup_location: '', pickup_date: ksaToday(), pickup_time: '',
    duration_hours: 4, vehicle_type: VEHICLES[0] || 'Sedan', total_price: '' as string | number, status: 'confirmed', special_requests: '',
});

export default function HourlyJobsPage() {
    const router = useRouter();
    const [jobs, setJobs] = useState<Job[]>([]);
    const [rates, setRates] = useState<Record<string, number>>({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [tab, setTab] = useState<Tab>('upcoming');
    const [form, setForm] = useState(blankForm());
    const [priceTouched, setPriceTouched] = useState(false);
    const [creating, setCreating] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [showRates, setShowRates] = useState(false);
    const [rateDraft, setRateDraft] = useState<Record<string, string>>({});
    const [rateMsg, setRateMsg] = useState<string | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        const [{ data, error: e }, r] = await Promise.all([
            fetchAll<Job>((from, to) => supabase.from('bookings').select('*').eq('trip_type', 'hourly').is('deleted_at', null)
                .order('pickup_date', { ascending: false }).order('id').range(from, to)),
            supabase.from('hourly_rates').select('vehicle,rate'),
        ]);
        if (e) setError(e.message || 'Could not load hourly jobs');
        setJobs(data || []);
        if (!r.error && r.data) {
            const map = Object.fromEntries(r.data.map((x: { vehicle: string; rate: number }) => [x.vehicle, Number(x.rate)]));
            setRates(map);
            setRateDraft(Object.fromEntries(VEHICLES.map(v => [v, map[v] ? String(map[v]) : ''])));
        } else {
            setRateDraft(Object.fromEntries(VEHICLES.map(v => [v, ''])));
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            if (!session) { router.push('/admin/login'); return; }
            load();
        });
    }, [router, load]);

    // Price = rate x hours, until the admin types a price themselves.
    const suggested = (rates[form.vehicle_type] || 0) * (Number(form.duration_hours) || 0);
    useEffect(() => {
        if (!priceTouched) setForm(f => ({ ...f, total_price: suggested ? suggested : '' }));
    }, [suggested, priceTouched]);

    const today = ksaToday();
    const lists = useMemo(() => {
        const open = (j: Job) => j.status !== 'completed' && j.status !== 'cancelled';
        const byDateAsc = (a: Job, b: Job) => `${a.pickup_date || '9999'} ${a.pickup_time || ''}`.localeCompare(`${b.pickup_date || '9999'} ${b.pickup_time || ''}`);
        return {
            upcoming: jobs.filter(j => open(j) && j.status !== 'in_progress' && (!j.pickup_date || j.pickup_date >= today)).sort(byDateAsc),
            progress: jobs.filter(j => j.status === 'in_progress').sort(byDateAsc),
            complete: jobs.filter(j => open(j) && j.pickup_date && j.pickup_date < today).sort(byDateAsc),
            done: jobs.filter(j => j.status === 'completed'),
            all: jobs,
        };
    }, [jobs, today]);

    const createJob = async () => {
        if (!form.customer_name.trim() && !form.customer_phone.trim()) { alert('Enter at least the customer name or phone.'); return; }
        if (!(Number(form.duration_hours) > 0)) { alert('Enter the number of hours.'); return; }
        setCreating(true);
        try {
            const res = await adminFetch('/api/booking/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...form,
                    trip_type: 'hourly',
                    destination: 'As Directed (Hourly Hire)',
                    duration_hours: Number(form.duration_hours),
                    total_price: form.total_price === '' ? null : Number(form.total_price),
                    passengers: 1,
                    currency: 'SAR',
                    payment_method: 'Cash to Driver',
                    sendCustomerEmail: false,
                }),
            });
            const result = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(result.fieldErrors ? Object.values(result.fieldErrors).join(' ') : result.error || `HTTP ${res.status}`);
            setForm(blankForm());
            setPriceTouched(false);
            setShowForm(false);
            setTab('upcoming');
            await load();
            alert('Hourly job created ✓');
        } catch (e) {
            alert(`Could not create the job: ${e instanceof Error ? e.message : e}`);
        } finally {
            setCreating(false);
        }
    };

    const saveRates = async () => {
        const rows = Object.entries(rateDraft).filter(([, r]) => r !== '' && Number(r) >= 0).map(([vehicle, r]) => ({ vehicle, rate: Math.round(Number(r)), currency: 'SAR' }));
        if (!rows.length) { setRateMsg('Enter at least one rate.'); return; }
        const { error: e } = await supabase.from('hourly_rates').upsert(rows, { onConflict: 'vehicle' });
        setRateMsg(e ? `Not saved: ${e.message}` : 'Saved ✓');
        if (!e) setRates(prev => ({ ...prev, ...Object.fromEntries(rows.map(r => [r.vehicle, r.rate])) }));
    };

    const setStatus = async (job: Job, status: string) => {
        // Starting the job records the start time, used later to work out the hours used.
        const patch: Partial<Job> = { status };
        if (status === 'in_progress' && !job.trip_started_at) patch.trip_started_at = ksaNowTime();
        const { error: e } = await supabase.from('bookings').update(patch).eq('id', job.id);
        if (e) { alert(`Not saved: ${e.message}`); return; }
        setJobs(prev => prev.map(j => j.id === job.id ? { ...j, ...patch } : j));
        if (job.customer_email && ['confirmed', 'cancelled', 'completed'].includes(status)) {
            adminFetch('/api/send-status-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ bookingId: job.id, status, customerEmail: job.customer_email, customerName: job.customer_name }),
            }).catch(() => {});
        }
    };

    const wa = (phone?: string | null) => {
        let d = String(phone || '').replace(/\D/g, '');
        if (d.startsWith('05') && d.length === 10) d = `966${d.slice(1)}`;
        return d ? `https://wa.me/${d}` : null;
    };

    const shown = lists[tab];

    return (
        <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><Clock className="w-6 h-6 text-violet-700" /> Hourly Jobs</h1>
                    <p className="text-sm text-gray-500">Hourly hire: create jobs, record the hours used, invoice extra hours.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => setShowRates(s => !s)} className="h-9 px-3 rounded-lg border border-gray-300 bg-white text-sm font-semibold text-gray-700 hover:bg-gray-50">Hourly Rates</button>
                    <button type="button" onClick={() => setShowForm(s => !s)} className="h-9 px-3 rounded-lg bg-violet-700 text-sm font-bold text-white hover:bg-violet-800 inline-flex items-center gap-1.5"><Plus className="w-4 h-4" /> New Hourly Job</button>
                </div>
            </div>

            {showRates && (
                <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
                    <p className="text-sm font-bold text-gray-900">Hourly rate per car (SAR / hour)</p>
                    <p className="text-xs text-gray-500">Used to price new hourly jobs (rate × hours) and as the extra-hour rate when a job is completed.</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {VEHICLES.map(v => (
                            <label key={v} className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 px-3 py-2">
                                <span className="text-sm text-gray-800">{shortVehicle(v)}</span>
                                <input type="number" min={0} inputMode="numeric" value={rateDraft[v] ?? ''} onChange={e => { setRateMsg(null); setRateDraft(d => ({ ...d, [v]: e.target.value })); }} placeholder="e.g. 100" className="w-24 h-8 rounded-md border border-gray-300 px-2 text-sm font-bold" />
                            </label>
                        ))}
                    </div>
                    <div className="flex items-center gap-3">
                        <button type="button" onClick={saveRates} className="h-9 px-3 rounded-lg bg-gray-900 text-sm font-bold text-white inline-flex items-center gap-1.5"><Save className="w-4 h-4" /> Save Rates</button>
                        {rateMsg && <span className={`text-sm font-semibold ${rateMsg.startsWith('Saved') ? 'text-emerald-700' : 'text-red-700'}`}>{rateMsg}</span>}
                    </div>
                </div>
            )}

            {showForm && (
                <div className="rounded-xl border border-violet-200 bg-violet-50/60 p-4 space-y-3">
                    <p className="text-sm font-bold text-violet-900">New Hourly Job</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {([
                            ['customer_name', 'Customer name', 'text'], ['customer_phone', 'Phone (WhatsApp)', 'tel'],
                            ['customer_email', 'Email (optional)', 'email'], ['pickup_location', 'Pickup location (hotel / address)', 'text'],
                            ['pickup_date', 'Date', 'date'], ['pickup_time', 'Start time (optional)', 'time'],
                        ] as const).map(([k, label, type]) => (
                            <label key={k} className="text-xs font-semibold text-gray-700">{label}
                                <input type={type} value={String(form[k] ?? '')} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))} className="mt-1 w-full h-9 rounded-md border border-gray-300 px-2 text-sm bg-white" />
                            </label>
                        ))}
                        <label className="text-xs font-semibold text-gray-700">Hours booked
                            <input type="number" min={1} step="0.5" value={form.duration_hours} onChange={e => setForm(f => ({ ...f, duration_hours: Number(e.target.value) }))} className="mt-1 w-full h-9 rounded-md border border-gray-300 px-2 text-sm font-bold bg-white" />
                        </label>
                        <label className="text-xs font-semibold text-gray-700">Vehicle
                            <select value={form.vehicle_type} onChange={e => setForm(f => ({ ...f, vehicle_type: e.target.value }))} className="mt-1 w-full h-9 rounded-md border border-gray-300 px-2 text-sm bg-white">
                                {VEHICLES.map(v => <option key={v} value={v}>{shortVehicle(v)}{rates[v] ? ` (SAR ${rates[v]}/h)` : ''}</option>)}
                            </select>
                        </label>
                        <label className="text-xs font-semibold text-gray-700">Price (SAR)
                            <input type="number" min={0} value={form.total_price} onChange={e => { setPriceTouched(true); setForm(f => ({ ...f, total_price: e.target.value })); }} placeholder={rates[form.vehicle_type] ? '' : 'Set hourly rates to auto-fill'} className="mt-1 w-full h-9 rounded-md border border-gray-300 px-2 text-sm font-bold bg-white" />
                            {suggested > 0 && <span className="block mt-1 font-normal text-gray-500">{Number(form.duration_hours)} h × SAR {rates[form.vehicle_type]} = SAR {suggested}{priceTouched && Number(form.total_price) !== suggested ? <button type="button" onClick={() => setPriceTouched(false)} className="ml-2 text-violet-700 underline">use this</button> : null}</span>}
                        </label>
                        <label className="text-xs font-semibold text-gray-700">Status
                            <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))} className="mt-1 w-full h-9 rounded-md border border-gray-300 px-2 text-sm bg-white">
                                <option value="confirmed">Confirmed</option>
                                <option value="pending">Pending (quote)</option>
                            </select>
                        </label>
                        <label className="text-xs font-semibold text-gray-700 sm:col-span-2">Notes (places to visit, waiting, etc.)
                            <textarea value={form.special_requests} onChange={e => setForm(f => ({ ...f, special_requests: e.target.value }))} rows={2} className="mt-1 w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm bg-white" />
                        </label>
                    </div>
                    <div className="flex gap-2">
                        <button type="button" disabled={creating} onClick={createJob} className="h-9 px-4 rounded-lg bg-violet-700 text-sm font-bold text-white hover:bg-violet-800 disabled:opacity-50">{creating ? 'Creating…' : 'Create Hourly Job'}</button>
                        <button type="button" onClick={() => setShowForm(false)} className="h-9 px-3 text-sm text-gray-500 hover:underline">Cancel</button>
                    </div>
                </div>
            )}

            <div className="flex flex-wrap gap-1.5 rounded-xl bg-gray-100 p-1.5">
                {([['upcoming', 'Upcoming'], ['progress', 'In Progress'], ['complete', 'Needs completing'], ['done', 'Completed'], ['all', 'All']] as [Tab, string][]).map(([k, label]) => (
                    <button key={k} type="button" onClick={() => setTab(k)} className={`flex-1 min-w-[110px] h-9 rounded-lg text-sm font-bold ${tab === k ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}>
                        {label} <span className={`ml-1 text-xs ${(k === 'complete' && lists.complete.length) ? 'text-red-600' : (k === 'progress' && lists.progress.length) ? 'text-violet-700' : 'text-gray-400'}`}>{lists[k].length}</span>
                    </button>
                ))}
            </div>
            {tab === 'complete' && lists.complete.length > 0 && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">These jobs&apos; dates have passed but they are not completed yet. Enter the hours used and complete them so extra hours get invoiced.</p>
            )}

            {loading ? (
                <div className="flex justify-center py-16"><Loader2 className="w-7 h-7 animate-spin text-gray-400" /></div>
            ) : error ? (
                <p className="text-sm text-red-700">{error}</p>
            ) : shown.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
                    No hourly jobs here yet. Use <b>New Hourly Job</b> to add one.
                </div>
            ) : (
                <div className="space-y-3">
                    {shown.map(job => {
                        const extras = readExtras(job.extra_charges);
                        const total = Number(job.total_price || 0) + extrasTotal(extras);
                        const waLink = wa(job.customer_phone);
                        return (
                            <div key={job.id} className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <p className="font-bold text-gray-900">{job.customer_name || 'No name'} <span className="text-xs font-mono text-gray-400">#{job.id.slice(0, 8).toUpperCase()}</span></p>
                                        <p className="text-sm text-gray-600">{job.pickup_date || 'Date TBD'} · {time12(job.pickup_time)} · <b>{job.duration_hours || '?'} h</b> · {shortVehicle(job.vehicle_type || '')}</p>
                                        <p className="text-sm text-gray-600 truncate">📍 {job.pickup_location || 'Pickup TBD'}{job.driver_name ? ` · 🚗 ${job.driver_name}` : ''}</p>
                                        {job.trip_started_at && <p className="text-xs font-semibold text-violet-700">▶ Started at {time12(job.trip_started_at)}</p>}
                                    </div>
                                    <div className="text-right">
                                        <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS_STYLE[job.status] || 'bg-gray-100 text-gray-700'}`}>{job.status.replace('_', ' ')}</span>
                                        <p className="mt-1 text-sm font-bold text-gray-900">{job.currency || 'SAR'} {total || '—'}</p>
                                        {extras.length > 0 && <p className="text-[11px] text-gray-500">incl. extras {extrasTotal(extras)}</p>}
                                    </div>
                                </div>

                                {job.status !== 'cancelled' && (
                                    <HourlyJobPanel
                                        booking={job}
                                        hourlyRates={rates}
                                        onCompleted={async (patch, markCompleted) => {
                                            setJobs(prev => prev.map(j => j.id === job.id ? { ...j, ...patch } : j));
                                            if (markCompleted && job.status !== 'completed') await setStatus({ ...job, ...patch }, 'completed');
                                        }}
                                    />
                                )}

                                {job.status !== 'cancelled' && (
                                    <PaymentsEditor key={`${job.id}-${job.total_price}-${extrasTotal(extras)}`} booking={job} onSaved={patch => setJobs(prev => prev.map(j => j.id === job.id ? { ...j, ...patch } as Job : j))} />
                                )}

                                <div className="flex flex-wrap gap-1.5">
                                    {job.status === 'pending' && <button type="button" onClick={() => setStatus(job, 'confirmed')} className="h-8 px-2.5 rounded-md bg-emerald-600 text-xs font-bold text-white">Confirm</button>}
                                    {job.status === 'confirmed' && <button type="button" onClick={() => setStatus(job, 'in_progress')} className="h-8 px-2.5 rounded-md bg-violet-700 text-xs font-bold text-white">▶ Start Job</button>}
                                    <select value={job.status} onChange={e => { const v = e.target.value; if (v === 'cancelled' && !confirm('Cancel this hourly job?')) return; setStatus(job, v); }} title="Change status" className="h-8 rounded-md border border-gray-200 bg-white px-1.5 text-xs font-semibold text-gray-700">
                                        {STATUSES.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
                                    </select>
                                    <a href={`/admin/bookings/${job.id}/letterhead/`} target="_blank" className="h-8 px-2.5 rounded-md border border-gray-200 text-xs font-semibold text-gray-700 inline-flex items-center gap-1 hover:bg-gray-50"><FileText className="w-3.5 h-3.5" /> Quotation</a>
                                    <a href={`/admin/bookings/${job.id}/invoice/`} target="_blank" className="h-8 px-2.5 rounded-md border border-gray-200 text-xs font-semibold text-gray-700 inline-flex items-center gap-1 hover:bg-gray-50"><FileText className="w-3.5 h-3.5" /> Invoice</a>
                                    <a href={`/admin/bookings/${job.id}/receipt/`} target="_blank" className="h-8 px-2.5 rounded-md border border-gray-200 text-xs font-semibold text-gray-700 inline-flex items-center gap-1 hover:bg-gray-50"><Receipt className="w-3.5 h-3.5" /> Receipt</a>
                                    <a href={`/admin/bookings/${job.id}/handover/`} target="_blank" className="h-8 px-2.5 rounded-md border border-gray-200 text-xs font-semibold text-gray-700 inline-flex items-center gap-1 hover:bg-gray-50"><ClipboardList className="w-3.5 h-3.5" /> Driver sheet</a>
                                    {waLink && <a href={waLink} target="_blank" className="h-8 px-2.5 rounded-md border border-green-200 text-xs font-semibold text-green-700 inline-flex items-center gap-1 hover:bg-green-50"><MessageCircle className="w-3.5 h-3.5" /> WhatsApp</a>}
                                    <Link href={`/admin/bookings/?open=${job.id}`} className="h-8 px-2.5 rounded-md border border-gray-200 text-xs font-semibold text-gray-700 inline-flex items-center gap-1 hover:bg-gray-50"><ExternalLink className="w-3.5 h-3.5" /> Edit in Bookings</Link>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
