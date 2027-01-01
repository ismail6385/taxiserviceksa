'use client';

// Admin > Group Bookings > one group: client details, money (discount,
// extras, VAT, advance / payments, balance) and every transfer, editable in
// place. Each transfer is a normal booking, so it also appears on its date in
// the Dashboard, Calendar and Bookings list, with its own driver and reminder.

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Copy, ExternalLink, FileText, Layers, Loader2, Plus, Receipt, Save, Trash2, CheckCircle2 } from 'lucide-react';
import { adminFetch } from '@/lib/admin-fetch';
import { ksaToday } from '@/lib/ksa-time';
import { PAYMENT_METHODS } from '@/lib/payments';
import { groupTotals, money, round2, readExtraLines, GROUP_STATUSES, type BookingGroup } from '@/lib/booking-groups';

type T = {
    key: string; id?: string; dirty?: boolean; _delete?: boolean;
    pickup_date: string; pickup_time: string; pickup_location: string; destination: string;
    passengers: string; luggage: string; vehicle_type: string; total_price: string;
    trip_type: string; duration_hours: string; flight_number: string;
    driver_name: string; driver_phone: string; driver_plate: string;
    special_requests: string; status: string; internal_notes?: string;
};

const VEHICLES = ['Sedan', 'Toyota Camry', 'SUV', 'GMC Yukon XL / Denali', 'Hyundai Staria VIP', 'Toyota Hiace', 'Coaster 17 seats', 'Coaster 28 seats', 'Toyota Coaster', 'Luggage van', 'Mercedes Sprinter'];
const TRANSFER_STATUSES = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'];
const s = (v: unknown) => (v == null ? '' : String(v));
let seq = 0;
const newKey = () => `new-${Date.now()}-${seq++}`;

function toRow(b: Record<string, unknown>): T {
    return {
        key: String(b.id), id: String(b.id),
        pickup_date: s(b.pickup_date), pickup_time: s(b.pickup_time).slice(0, 5), pickup_location: s(b.pickup_location), destination: s(b.destination),
        passengers: s(b.passengers), luggage: s(b.luggage), vehicle_type: s(b.vehicle_type), total_price: s(b.total_price),
        trip_type: s(b.trip_type) || 'point_to_point', duration_hours: s(b.duration_hours), flight_number: s(b.flight_number),
        driver_name: s(b.driver_name), driver_phone: s(b.driver_phone), driver_plate: s(b.driver_plate),
        special_requests: s(b.special_requests), status: s(b.status) || 'pending', internal_notes: s(b.internal_notes),
    };
}
function toPayload(r: T) {
    const num = (v: string) => (v.trim() === '' ? null : Number(v.replace(/[^\d.-]/g, '')));
    return {
        id: r.id, _delete: r._delete,
        pickup_date: r.pickup_date || null, pickup_time: r.pickup_time || null,
        pickup_location: r.pickup_location, destination: r.destination,
        passengers: num(r.passengers), luggage: num(r.luggage), vehicle_type: r.vehicle_type, total_price: num(r.total_price),
        trip_type: r.trip_type === 'hourly' ? 'hourly' : 'point_to_point', duration_hours: r.trip_type === 'hourly' ? num(r.duration_hours) : null,
        flight_number: r.flight_number || null, driver_name: r.driver_name || null, driver_phone: r.driver_phone || null, driver_plate: r.driver_plate || null,
        special_requests: r.special_requests || null, status: r.status,
    };
}
const blankRow = (date = ''): T => ({
    key: newKey(), dirty: true, pickup_date: date, pickup_time: '', pickup_location: '', destination: '', passengers: '', luggage: '', vehicle_type: '',
    total_price: '', trip_type: 'point_to_point', duration_hours: '', flight_number: '', driver_name: '', driver_phone: '', driver_plate: '', special_requests: '', status: 'pending',
});
const dayTitle = (d: string) => (d ? new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : 'No date yet');

export default function GroupPage({ params }: { params: { id: string } }) {
    const id = params.id;
    const [group, setGroup] = useState<BookingGroup | null>(null);
    const [g, setG] = useState<Record<string, string>>({});
    const [extras, setExtras] = useState<{ label: string; amount: string }[]>([]);
    const [pays, setPays] = useState<{ method: string; amount: string; date: string; note: string }[]>([]);
    const [vat, setVat] = useState(false);
    const [groupDirty, setGroupDirty] = useState(false);
    const [rows, setRows] = useState<T[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [msg, setMsg] = useState<string | null>(null);

    const apply = useCallback((j: { group: BookingGroup; transfers: Record<string, unknown>[] }) => {
        const gr = j.group;
        setGroup(gr);
        setG({
            name: s(gr.name), company: s(gr.company), customer_name: s(gr.customer_name), customer_email: s(gr.customer_email), cc_emails: s(gr.cc_emails),
            customer_phone: s(gr.customer_phone), currency: s(gr.currency) || 'SAR', discount_amount: s(gr.discount_amount), discount_label: s(gr.discount_label),
            notes: s(gr.notes), status: s(gr.status) || 'pending',
        });
        setExtras(readExtraLines(gr.extra_lines).map(x => ({ label: x.label, amount: String(x.amount) })));
        setPays((Array.isArray(gr.payments) ? gr.payments : []).map(p => ({ method: s(p.method), amount: s(p.amount), date: s(p.date), note: s(p.note) })));
        setVat(!!gr.vat_added);
        setGroupDirty(false);
        setRows(j.transfers.map(toRow));
    }, []);

    const load = useCallback(async () => {
        setLoading(true);
        const res = await adminFetch(`/api/admin/groups/${id}/`);
        const j = await res.json().catch(() => ({}));
        if (!res.ok) setError(j.error || `HTTP ${res.status}`); else { setError(null); apply(j); }
        setLoading(false);
    }, [id, apply]);
    useEffect(() => { load(); }, [load]);

    const dirtyRows = rows.filter(r => r.dirty || r._delete);
    const unsaved = groupDirty || dirtyRows.length > 0;
    useEffect(() => {
        const h = (e: BeforeUnloadEvent) => { if (unsaved) { e.preventDefault(); e.returnValue = ''; } };
        window.addEventListener('beforeunload', h);
        return () => window.removeEventListener('beforeunload', h);
    }, [unsaved]);

    const groupPayload = () => ({
        ...g,
        discount_amount: Number(g.discount_amount || 0),
        vat_added: vat,
        extra_lines: extras.map(x => ({ label: x.label, amount: Number(x.amount) })),
        payments: pays.map(p => ({ method: p.method, amount: Number(p.amount), date: p.date || null, note: p.note || null })),
    });

    const save = async (extra?: { applyStatusToAll?: boolean; status?: string }) => {
        // Rows that would break the schedule.
        const bad = rows.filter(r => !r._delete && (r.dirty) && (!r.pickup_date || !r.pickup_location.trim() || !r.vehicle_type.trim()));
        if (bad.length) { alert(`Every transfer needs a date, a pickup and a vehicle. Check ${bad.length} row(s) marked in red.`); return; }
        setSaving(true); setMsg(null);
        const body: Record<string, unknown> = { transfers: dirtyRows.map(toPayload) };
        if (groupDirty || extra?.status) body.group = extra?.status ? { ...groupPayload(), status: extra.status } : groupPayload();
        if (extra?.applyStatusToAll) body.applyStatusToAll = true;
        const res = await adminFetch(`/api/admin/groups/${id}/`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        const j = await res.json().catch(() => ({}));
        setSaving(false);
        if (!res.ok) { alert(j.error || `HTTP ${res.status}`); return; }
        apply(j);
        if (j.errors?.length) alert(`Saved, but some rows failed:\n${j.errors.join('\n')}`);
        else setMsg(`Saved ✓ ${ksaToday()}`);
    };

    const setRow = (key: string, k: keyof T, v: string) => setRows(rs => rs.map(r => (r.key === key ? { ...r, [k]: v, dirty: true } : r)));
    const addRow = (date = '') => setRows(rs => [...rs, blankRow(date)]);
    const copyRow = (r: T) => setRows(rs => { const i = rs.findIndex(x => x.key === r.key); const c = { ...r, key: newKey(), id: undefined, dirty: true, status: 'pending', driver_name: '', driver_phone: '', driver_plate: '', internal_notes: '' }; return [...rs.slice(0, i + 1), c, ...rs.slice(i + 1)]; });
    const delRow = (r: T) => {
        if (!r.id) { setRows(rs => rs.filter(x => x.key !== r.key)); return; }
        if (!confirm(`Remove this transfer (${r.pickup_date} ${r.pickup_location} → ${r.destination})?\nIt is removed when you press Save.`)) return;
        setRows(rs => rs.map(x => (x.key === r.key ? { ...x, _delete: true } : x)));
    };
    const setGF = (k: string, v: string) => { setG(x => ({ ...x, [k]: v })); setGroupDirty(true); };

    const curr = g.currency || 'SAR';
    const totals = useMemo(() => groupTotals(
        { discount_amount: Number(g.discount_amount || 0), extra_lines: extras.map(x => ({ label: x.label, amount: Number(x.amount) })), vat_added: vat, payments: pays.map(p => ({ method: p.method, amount: Number(p.amount) })) },
        rows.filter(r => !r._delete).map(r => ({ total_price: Number(r.total_price) || 0, status: r.status })),
    ), [g.discount_amount, extras, vat, pays, rows]);

    const byDate = useMemo(() => {
        const m = new Map<string, T[]>();
        rows.forEach(r => { const k = r.pickup_date; if (!m.has(k)) m.set(k, []); m.get(k)!.push(r); });
        return Array.from(m.entries()).sort(([a], [b]) => (a || '9999').localeCompare(b || '9999'))
            .map(([date, list]) => [date, list.slice().sort((a, b) => (a.pickup_time || '99').localeCompare(b.pickup_time || '99'))] as const);
    }, [rows]);
    const rowNumber = useMemo(() => { const m = new Map<string, number>(); byDate.forEach(([, list]) => list.forEach(r => m.set(r.key, m.size + 1))); return m; }, [byDate]);

    if (loading && !group) return <p className="text-gray-500 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</p>;
    if (error && !group) return <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>;

    const inp = 'h-8 w-full rounded border border-gray-300 bg-white px-2 text-xs';
    const lbl = 'block text-[11px] font-semibold text-gray-500 mb-0.5';
    return (
        <div className="max-w-[1400px] pb-28">
            <Link href="/admin/groups/" className="text-sm text-indigo-700 hover:underline inline-flex items-center gap-1 mb-3"><ArrowLeft className="w-4 h-4" /> All group bookings</Link>
            <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><Layers className="w-6 h-6 text-indigo-700" /> {g.name}</h1>
                    <p className="text-sm text-gray-500">{totals.count} transfers{totals.cancelled ? ` (+${totals.cancelled} cancelled)` : ''} · {byDate.length} days · status <b className="capitalize">{g.status}</b></p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Link href={`/admin/groups/${id}/invoice/`} target="_blank" className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-gray-50"><FileText className="w-4 h-4" /> Invoice</Link>
                    <Link href={`/admin/groups/${id}/invoice/?type=receipt`} target="_blank" className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-gray-50"><Receipt className="w-4 h-4" /> Receipt</Link>
                    {g.status !== 'confirmed' && (
                        <button onClick={() => { if (confirm('Mark the group and all pending transfers as CONFIRMED? Confirmed transfers get a reminder email the day before.')) save({ applyStatusToAll: true, status: 'confirmed' }); }} disabled={saving}
                            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"><CheckCircle2 className="w-4 h-4" /> Confirm group</button>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 mb-6">
                {/* Client */}
                <section className="rounded-xl border border-gray-200 bg-white p-5">
                    <h2 className="font-bold text-gray-900 mb-3">Client</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {([['name', 'Group name *'], ['company', 'Company'], ['customer_name', 'Contact name'], ['customer_phone', 'Phone / WhatsApp'], ['customer_email', 'Email (gets the reminders)'], ['cc_emails', 'CC emails (comma separated)']] as const).map(([k, l]) => (
                            <label key={k}><span className={lbl}>{l}</span><input className={inp + ' h-9 text-sm'} value={g[k] || ''} onChange={e => setGF(k, e.target.value)} /></label>
                        ))}
                        <label><span className={lbl}>Group status</span>
                            <select className={inp + ' h-9 text-sm'} value={g.status} onChange={e => setGF('status', e.target.value)}>{GROUP_STATUSES.map(x => <option key={x} value={x}>{x}</option>)}</select>
                        </label>
                        <label><span className={lbl}>Currency</span><input className={inp + ' h-9 text-sm'} value={g.currency || ''} onChange={e => setGF('currency', e.target.value)} /></label>
                        <label className="sm:col-span-2"><span className={lbl}>Notes (internal)</span><textarea className="w-full rounded border border-gray-300 p-2 text-sm" rows={3} value={g.notes || ''} onChange={e => setGF('notes', e.target.value)} /></label>
                    </div>
                </section>

                {/* Money */}
                <section className="rounded-xl border border-gray-200 bg-white p-5">
                    <h2 className="font-bold text-gray-900 mb-3">Price & payments</h2>
                    <dl className="text-sm space-y-1.5">
                        <div className="flex justify-between"><dt>Transfers ({totals.count}{totals.priced < totals.count ? `, ${totals.count - totals.priced} without price` : ''})</dt><dd className="font-semibold">{money(curr, totals.transfersTotal)}</dd></div>
                        {extras.map((x, i) => (
                            <div key={i} className="flex gap-2 items-center">
                                <input className={inp} placeholder="Extra line (e.g. Luggage van)" value={x.label} onChange={e => { setExtras(xs => xs.map((y, j) => (j === i ? { ...y, label: e.target.value } : y))); setGroupDirty(true); }} />
                                <input className={inp + ' w-28'} inputMode="decimal" value={x.amount} onChange={e => { setExtras(xs => xs.map((y, j) => (j === i ? { ...y, amount: e.target.value } : y))); setGroupDirty(true); }} />
                                <button onClick={() => { setExtras(xs => xs.filter((_, j) => j !== i)); setGroupDirty(true); }} className="text-red-600" aria-label="Remove line"><Trash2 className="w-4 h-4" /></button>
                            </div>
                        ))}
                        <button onClick={() => { setExtras(xs => [...xs, { label: '', amount: '' }]); setGroupDirty(true); }} className="text-xs font-semibold text-indigo-700 hover:underline">+ Add extra line</button>
                        <div className="flex gap-2 items-center">
                            <input className={inp} placeholder="Discount label (e.g. 5% group discount)" value={g.discount_label || ''} onChange={e => setGF('discount_label', e.target.value)} />
                            <span className="text-xs text-gray-500">−</span>
                            <input className={inp + ' w-28'} inputMode="decimal" placeholder="0" value={g.discount_amount || ''} onChange={e => setGF('discount_amount', e.target.value)} />
                        </div>
                        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={vat} onChange={e => { setVat(e.target.checked); setGroupDirty(true); }} /> Add 15% VAT (card payment)</label>
                        {vat && <div className="flex justify-between text-gray-600"><dt>VAT 15%</dt><dd>{money(curr, totals.vat)}</dd></div>}
                        <div className="flex justify-between border-t pt-2 text-base"><dt className="font-bold">Total</dt><dd className="font-black">{money(curr, totals.total)}</dd></div>
                        <div className="flex justify-between text-xs text-gray-500"><dt>50% advance</dt><dd>{money(curr, round2(totals.total / 2))}</dd></div>
                    </dl>

                    <h3 className="font-semibold text-gray-900 mt-4 mb-2 text-sm">Payments received</h3>
                    <div className="space-y-2">
                        {pays.map((p, i) => (
                            <div key={i} className="grid grid-cols-[1fr_90px_120px_1fr_24px] gap-2 items-center">
                                <select className={inp} value={p.method} onChange={e => { setPays(ps => ps.map((y, j) => (j === i ? { ...y, method: e.target.value } : y))); setGroupDirty(true); }}>{PAYMENT_METHODS.map(m => <option key={m}>{m}</option>)}</select>
                                <input className={inp} inputMode="decimal" placeholder="Amount" value={p.amount} onChange={e => { setPays(ps => ps.map((y, j) => (j === i ? { ...y, amount: e.target.value } : y))); setGroupDirty(true); }} />
                                <input className={inp} type="date" value={p.date} onChange={e => { setPays(ps => ps.map((y, j) => (j === i ? { ...y, date: e.target.value } : y))); setGroupDirty(true); }} />
                                <input className={inp} placeholder="Note (e.g. 50% advance)" value={p.note} onChange={e => { setPays(ps => ps.map((y, j) => (j === i ? { ...y, note: e.target.value } : y))); setGroupDirty(true); }} />
                                <button onClick={() => { setPays(ps => ps.filter((_, j) => j !== i)); setGroupDirty(true); }} className="text-red-600" aria-label="Remove payment"><Trash2 className="w-4 h-4" /></button>
                            </div>
                        ))}
                        <div className="flex flex-wrap gap-3">
                            <button onClick={() => { setPays(ps => [...ps, { method: 'Bank Transfer', amount: '', date: ksaToday(), note: '' }]); setGroupDirty(true); }} className="text-xs font-semibold text-indigo-700 hover:underline">+ Add payment</button>
                            <button onClick={() => { setPays(ps => [...ps, { method: 'Bank Transfer', amount: String(round2(totals.total / 2)), date: ksaToday(), note: '50% advance' }]); setGroupDirty(true); }} className="text-xs font-semibold text-indigo-700 hover:underline">+ Add 50% advance ({money(curr, round2(totals.total / 2))})</button>
                        </div>
                    </div>
                    <dl className="text-sm mt-3 space-y-1">
                        <div className="flex justify-between"><dt>Paid</dt><dd className="font-semibold text-emerald-700">{money(curr, totals.paid)}</dd></div>
                        <div className="flex justify-between text-base"><dt className="font-bold">Balance due</dt><dd className={`font-black ${totals.balance > 0 ? 'text-red-600' : 'text-emerald-700'}`}>{money(curr, totals.balance)}</dd></div>
                    </dl>
                </section>
            </div>

            {/* Transfers */}
            <section className="rounded-xl border border-gray-200 bg-white">
                <header className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3">
                    <h2 className="font-bold text-gray-900">Transfers</h2>
                    <button onClick={() => addRow()} className="inline-flex items-center gap-1.5 rounded-md bg-indigo-700 px-3 py-1.5 text-sm font-bold text-white hover:bg-indigo-800"><Plus className="w-4 h-4" /> Add transfer</button>
                </header>
                {byDate.length === 0 && <p className="p-5 text-sm text-gray-500">No transfers yet. Press “Add transfer”.</p>}
                {byDate.map(([date, list]) => (
                    <div key={date || 'none'} className="border-b last:border-b-0">
                        <div className="flex items-center justify-between bg-indigo-50 px-5 py-2">
                            <p className="text-sm font-bold text-indigo-900">{dayTitle(date)} <span className="font-normal text-indigo-700">· {list.filter(r => !r._delete).length} transfer(s)</span></p>
                            {date && <button onClick={() => addRow(date)} className="text-xs font-semibold text-indigo-700 hover:underline">+ Add on this day</button>}
                        </div>
                        <div className="divide-y">
                            {list.map(r => {
                                const invalid = !r._delete && r.dirty && (!r.pickup_date || !r.pickup_location.trim() || !r.vehicle_type.trim());
                                return (
                                    <div key={r.key} className={`px-5 py-3 ${r._delete ? 'opacity-40 line-through bg-red-50' : r.dirty ? 'bg-amber-50' : ''} ${invalid ? 'ring-2 ring-inset ring-red-400' : ''}`}>
                                        <div className="flex items-center justify-between mb-2">
                                            <p className="text-xs font-black text-gray-700">#{rowNumber.get(r.key)} {r.trip_type === 'hourly' && <span className="ml-1 rounded bg-violet-100 px-1.5 py-0.5 text-violet-700">Hourly</span>} {r.dirty && !r._delete && <span className="ml-1 text-amber-700">unsaved</span>}</p>
                                            <div className="flex items-center gap-3 text-xs">
                                                {r.id && <Link href={`/admin/bookings/?open=${r.id}`} target="_blank" className="text-indigo-700 hover:underline inline-flex items-center gap-1"><ExternalLink className="w-3 h-3" /> Open booking</Link>}
                                                <button onClick={() => copyRow(r)} className="text-gray-600 hover:underline inline-flex items-center gap-1"><Copy className="w-3 h-3" /> Duplicate</button>
                                                {r._delete
                                                    ? <button onClick={() => setRows(rs => rs.map(x => (x.key === r.key ? { ...x, _delete: false } : x)))} className="text-gray-700 hover:underline">Undo remove</button>
                                                    : <button onClick={() => delRow(r)} className="text-red-600 hover:underline inline-flex items-center gap-1"><Trash2 className="w-3 h-3" /> Remove</button>}
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 md:grid-cols-6 xl:grid-cols-12 gap-2">
                                            <label><span className={lbl}>Date *</span><input type="date" className={inp} value={r.pickup_date} onChange={e => setRow(r.key, 'pickup_date', e.target.value)} /></label>
                                            <label><span className={lbl}>Time (blank = TBC)</span><input type="time" className={inp} value={r.pickup_time} onChange={e => setRow(r.key, 'pickup_time', e.target.value)} /></label>
                                            <label className="col-span-2"><span className={lbl}>Pickup *</span><input className={inp} value={r.pickup_location} onChange={e => setRow(r.key, 'pickup_location', e.target.value)} /></label>
                                            <label className="col-span-2"><span className={lbl}>Drop-off</span><input className={inp} value={r.destination} onChange={e => setRow(r.key, 'destination', e.target.value)} /></label>
                                            <label><span className={lbl}>Pax</span><input className={inp} inputMode="numeric" value={r.passengers} onChange={e => setRow(r.key, 'passengers', e.target.value)} /></label>
                                            <label><span className={lbl}>Bags</span><input className={inp} inputMode="numeric" value={r.luggage} onChange={e => setRow(r.key, 'luggage', e.target.value)} /></label>
                                            <label className="col-span-2"><span className={lbl}>Vehicle *</span><input className={inp} list="group-vehicles" value={r.vehicle_type} onChange={e => setRow(r.key, 'vehicle_type', e.target.value)} /></label>
                                            <label><span className={lbl}>Price ({curr})</span><input className={inp} inputMode="decimal" value={r.total_price} onChange={e => setRow(r.key, 'total_price', e.target.value)} /></label>
                                            <label><span className={lbl}>Status</span><select className={inp} value={r.status} onChange={e => setRow(r.key, 'status', e.target.value)}>{TRANSFER_STATUSES.map(x => <option key={x} value={x}>{x.replace('_', ' ')}</option>)}</select></label>

                                            <label><span className={lbl}>Type</span><select className={inp} value={r.trip_type === 'hourly' ? 'hourly' : 'point_to_point'} onChange={e => setRow(r.key, 'trip_type', e.target.value)}><option value="point_to_point">Transfer</option><option value="hourly">Car with driver (hours)</option></select></label>
                                            {r.trip_type === 'hourly' && <label><span className={lbl}>Hours</span><input className={inp} inputMode="numeric" value={r.duration_hours} onChange={e => setRow(r.key, 'duration_hours', e.target.value)} /></label>}
                                            <label><span className={lbl}>Flight</span><input className={inp} value={r.flight_number} onChange={e => setRow(r.key, 'flight_number', e.target.value)} /></label>
                                            <label className="col-span-2"><span className={lbl}>Driver</span><input className={inp} value={r.driver_name} onChange={e => setRow(r.key, 'driver_name', e.target.value)} /></label>
                                            <label><span className={lbl}>Driver phone</span><input className={inp} value={r.driver_phone} onChange={e => setRow(r.key, 'driver_phone', e.target.value)} /></label>
                                            <label><span className={lbl}>Plate</span><input className={inp} value={r.driver_plate} onChange={e => setRow(r.key, 'driver_plate', e.target.value)} /></label>
                                            <label className={r.trip_type === 'hourly' ? 'col-span-2 md:col-span-6 xl:col-span-5' : 'col-span-2 md:col-span-6 xl:col-span-6'}><span className={lbl}>Passengers / luggage details / notes (shown to driver & client)</span><input className={inp} value={r.special_requests} onChange={e => setRow(r.key, 'special_requests', e.target.value)} /></label>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ))}
                <datalist id="group-vehicles">{VEHICLES.map(v => <option key={v} value={v} />)}</datalist>
            </section>

            {/* Save bar */}
            <div className={`fixed bottom-0 left-0 right-0 z-40 border-t px-6 py-3 flex items-center justify-end gap-4 ${unsaved ? 'bg-amber-100 border-amber-300' : 'bg-white/95'}`}>
                <span className="text-sm text-gray-700">{unsaved ? `Unsaved changes: ${dirtyRows.length} transfer(s)${groupDirty ? ' + group details' : ''}` : msg || 'All changes saved'}</span>
                <button onClick={() => save()} disabled={saving || !unsaved} className="inline-flex items-center gap-2 rounded-md bg-indigo-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-800 disabled:opacity-50">
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save
                </button>
            </div>
        </div>
    );
}
