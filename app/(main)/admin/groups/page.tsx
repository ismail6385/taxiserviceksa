'use client';

// Admin > Group Bookings: one client with many transfers on different dates.

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Layers, Loader2, Plus } from 'lucide-react';
import { adminFetch } from '@/lib/admin-fetch';
import { money } from '@/lib/booking-groups';

type Row = {
    id: string; name: string; company?: string | null; customer_name?: string | null; status: string; currency: string;
    transfer_count: number; first_date: string | null; last_date: string | null; total: number; paid: number; balance: number;
};

const niceDate = (d: string | null) => (d ? new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '—');
const STATUS: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-800', confirmed: 'bg-emerald-100 text-emerald-800',
    completed: 'bg-blue-100 text-blue-800', cancelled: 'bg-red-100 text-red-700',
};

export default function GroupBookingsPage() {
    const router = useRouter();
    const [groups, setGroups] = useState<Row[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [form, setForm] = useState({ name: '', company: '', customer_name: '', customer_email: '', customer_phone: '' });
    const [creating, setCreating] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        const res = await adminFetch('/api/admin/groups/');
        const j = await res.json().catch(() => ({}));
        if (!res.ok) setError(j.error || `HTTP ${res.status}`);
        else { setError(null); setGroups(j.groups || []); }
        setLoading(false);
    }, []);
    useEffect(() => { load(); }, [load]);

    const create = async () => {
        if (!form.name.trim()) { alert('Enter a group name, e.g. "The Watchers – AlUla (Jan 2027)".'); return; }
        setCreating(true);
        const res = await adminFetch('/api/admin/groups/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
        const j = await res.json().catch(() => ({}));
        setCreating(false);
        if (!res.ok) { alert(j.error || `HTTP ${res.status}`); return; }
        router.push(`/admin/groups/${j.group.id}/`);
    };

    const input = 'h-9 w-full rounded-md border border-gray-300 bg-white px-3 text-sm';
    return (
        <div className="max-w-6xl">
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><Layers className="w-6 h-6 text-indigo-700" /> Group Bookings</h1>
            <p className="text-sm text-gray-500 mb-6">One client, many transfers on different dates: one total, one advance, one invoice. Every transfer still shows on its own date with its own driver and reminder.</p>

            {error && <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

            <section className="mb-8 rounded-xl border border-gray-200 bg-white p-5">
                <h2 className="font-bold text-gray-900 mb-3 flex items-center gap-2"><Plus className="w-4 h-4" /> New group</h2>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                    <input className={input} placeholder="Group name *" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                    <input className={input} placeholder="Company" value={form.company} onChange={e => setForm({ ...form, company: e.target.value })} />
                    <input className={input} placeholder="Contact name" value={form.customer_name} onChange={e => setForm({ ...form, customer_name: e.target.value })} />
                    <input className={input} placeholder="Email" value={form.customer_email} onChange={e => setForm({ ...form, customer_email: e.target.value })} />
                    <input className={input} placeholder="Phone" value={form.customer_phone} onChange={e => setForm({ ...form, customer_phone: e.target.value })} />
                </div>
                <button onClick={create} disabled={creating} className="mt-3 inline-flex items-center gap-2 rounded-md bg-indigo-700 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-800 disabled:opacity-60">
                    {creating && <Loader2 className="w-4 h-4 animate-spin" />} Create group
                </button>
            </section>

            {loading ? <p className="text-gray-500 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</p> : groups.length === 0 ? (
                !error && <p className="text-gray-500">No group bookings yet.</p>
            ) : (
                <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50 text-left text-gray-600">
                            <tr><th className="px-4 py-3">Group</th><th className="px-4 py-3">Dates</th><th className="px-4 py-3">Transfers</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Paid</th><th className="px-4 py-3">Balance</th><th className="px-4 py-3">Status</th></tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {groups.map(g => (
                                <tr key={g.id} className="hover:bg-gray-50">
                                    <td className="px-4 py-3"><Link href={`/admin/groups/${g.id}/`} className="font-bold text-indigo-700 hover:underline">{g.name}</Link><div className="text-xs text-gray-500">{g.company || g.customer_name || ''}</div></td>
                                    <td className="px-4 py-3 whitespace-nowrap">{niceDate(g.first_date)} – {niceDate(g.last_date)}</td>
                                    <td className="px-4 py-3">{g.transfer_count}</td>
                                    <td className="px-4 py-3 whitespace-nowrap font-semibold">{money(g.currency, g.total)}</td>
                                    <td className="px-4 py-3 whitespace-nowrap text-emerald-700">{money(g.currency, g.paid)}</td>
                                    <td className={`px-4 py-3 whitespace-nowrap font-semibold ${g.balance > 0 ? 'text-red-600' : 'text-emerald-700'}`}>{money(g.currency, g.balance)}</td>
                                    <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 text-xs font-bold capitalize ${STATUS[g.status] || 'bg-gray-100 text-gray-700'}`}>{g.status}</span></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
