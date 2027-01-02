'use client';

import { useEffect, useState } from 'react';
import { Car, Mail, Plus, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import {
    type VehicleOption, type VehicleOptionTrip, newOptionId, readVehicleOptions, sameVehicle, suggestionText,
} from '@/lib/vehicle-options';
import type { ItineraryLegRow } from '@/lib/trip-legs';

const CURRENCIES = ['SAR', 'USD', 'AED', 'KWD', 'OMR', 'BHD', 'QAR'];

export interface SuggestBooking {
    id: string;
    customer_name: string;
    customer_email?: string | null;
    customer_phone?: string | null;
    pickup_location: string;
    destination: string;
    pickup_date: string;
    vehicle_type: string;
    total_price?: number | null;
    currency?: string | null;
    has_return_trip?: boolean;
    vehicle_options?: unknown;
    pickup_time?: string | null;
    itinerary_legs?: ItineraryLegRow[] | null;
}

export type SuggestChannel = 'email' | 'whatsapp';

// The client asked for one car, the office offers another: pick the car(s)
// and price, then email the offer or open it in WhatsApp. The client accepts
// on the same /booking/quote link used for normal quotes.
export default function SuggestVehicleDialog({ booking, vehicles, busy, onClose, onSend }: {
    booking: SuggestBooking | null;
    vehicles: string[];
    busy: boolean;
    onClose: () => void;
    onSend: (options: VehicleOption[], note: string, channel: SuggestChannel) => void;
}) {
    const [rows, setRows] = useState<VehicleOption[]>([]);
    const [keepRequested, setKeepRequested] = useState(false);
    const [requestedPrice, setRequestedPrice] = useState(0);
    const [currency, setCurrency] = useState('SAR');
    const [note, setNote] = useState('');

    const bookingId = booking?.id;
    useEffect(() => {
        if (!booking) return;
        const existing = readVehicleOptions(booking.vehicle_options);
        const requested = existing.find(o => sameVehicle(o.vehicle, booking.vehicle_type));
        const others = existing.filter(o => o !== requested);
        const cur = booking.currency || 'SAR';
        setCurrency(cur);
        setRows(others.length ? others : [blankRow(cur, booking.has_return_trip)]);
        setKeepRequested(!!requested);
        setRequestedPrice(requested?.price || Number(booking.total_price) || 0);
        setNote('');
        // Reset only when another booking is opened, not on live refreshes
        // of the same one (that would wipe what the admin is typing).
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [bookingId]);

    if (!booking) return null;

    const trip: VehicleOptionTrip = booking.has_return_trip ? 'round_trip' : 'one_way';
    const update = (id: string, patch: Partial<VehicleOption>) => setRows(rows.map(r => (r.id === id ? { ...r, ...patch } : r)));

    const options: VehicleOption[] = [
        ...(keepRequested ? [{ id: 'requested', vehicle: booking.vehicle_type, price: requestedPrice, currency, trip, notes: null, selected: false, suggested: false }] : []),
        ...rows.filter(r => r.vehicle.trim()).map(r => ({ ...r, vehicle: r.vehicle.trim(), currency, selected: false, suggested: true })),
    ];
    const problem = !rows.some(r => r.vehicle.trim()) ? 'Choose the car you want to suggest.'
        : rows.some(r => sameVehicle(r.vehicle, booking.vehicle_type)) ? 'This is the car the client already requested. Choose a different one.'
        : options.some(o => !(o.price > 0)) ? 'Enter a price for each car.'
        : '';

    return (
        // The site's Dialog, not a plain overlay: the booking panel underneath is
        // modal and would swallow clicks and typing in anything outside it.
        <Dialog open onOpenChange={open => { if (!open && !busy) onClose(); }}>
            <DialogContent className="flex max-h-[92vh] w-[calc(100%-1rem)] max-w-lg flex-col gap-0 overflow-hidden bg-white p-0 text-gray-900">
                <div className="px-5 py-4 pr-12 border-b border-gray-100">
                    <DialogTitle className="flex items-center gap-2 text-base font-bold"><Car className="w-5 h-5 text-amber-600" />Suggest another car</DialogTitle>
                    <DialogDescription className="mt-1 text-xs text-gray-500">The client gets a link to accept it.</DialogDescription>
                </div>

                <div className="px-5 py-4 space-y-4 overflow-y-auto">
                    <div className="rounded-lg bg-gray-50 border border-gray-200 p-3 space-y-2">
                        <p className="text-sm">Client requested: <b>{booking.vehicle_type || 'No car given'}</b></p>
                        {booking.vehicle_type && (
                            <label className="flex items-center gap-2 text-sm text-gray-700">
                                <input type="checkbox" className="h-4 w-4" checked={keepRequested} onChange={e => setKeepRequested(e.target.checked)} />
                                This car is also available (client can choose either)
                            </label>
                        )}
                        {keepRequested && (
                            <label className="flex items-center gap-2 text-sm text-gray-700">Its price
                                <input type="number" min={0} inputMode="decimal" value={requestedPrice || ''} onChange={e => setRequestedPrice(Number(e.target.value) || 0)}
                                    className="h-9 w-28 rounded-md border border-gray-300 bg-white px-2 font-bold" /> {currency}
                            </label>
                        )}
                    </div>

                    {rows.map((r, i) => (
                        <div key={r.id} className="rounded-lg border border-gray-200 p-3 space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-semibold">Suggested car{rows.length > 1 ? ` ${i + 1}` : ''}</span>
                                {rows.length > 1 && (
                                    <button type="button" aria-label={`Remove suggested car ${i + 1}`} onClick={() => setRows(rows.filter(x => x.id !== r.id))} className="text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                                )}
                            </div>
                            <input value={r.vehicle} list="suggest-car-list" onChange={e => update(r.id, { vehicle: e.target.value })}
                                aria-label={`Suggested car ${i + 1}`} placeholder="Choose or type a car, e.g. GMC Yukon" className="w-full h-10 rounded-md border border-gray-300 px-3 text-sm" />
                            <div className="grid grid-cols-[1fr_90px] gap-2">
                                <input type="number" min={0} inputMode="decimal" value={r.price || ''} onChange={e => update(r.id, { price: Number(e.target.value) || 0 })}
                                    aria-label={`Price for suggested car ${i + 1}`} placeholder="Price" className="h-10 rounded-md border border-gray-300 px-3 text-sm font-bold" />
                                <select value={currency} onChange={e => setCurrency(e.target.value)} aria-label="Currency" className="h-10 rounded-md border border-gray-300 px-1 text-sm bg-white">
                                    {(CURRENCIES.includes(currency) ? CURRENCIES : [currency, ...CURRENCIES]).map(c => <option key={c}>{c}</option>)}
                                </select>
                            </div>
                            <input value={r.notes || ''} maxLength={500} onChange={e => update(r.id, { notes: e.target.value || null })}
                                aria-label={`Details for suggested car ${i + 1}`} placeholder="Details (optional), e.g. 7 seats, 5 bags" className="w-full h-9 rounded-md border border-gray-200 px-3 text-xs" />
                        </div>
                    ))}
                    <datalist id="suggest-car-list">{vehicles.map(v => <option key={v} value={v} />)}</datalist>
                    {rows.length < 5 && (
                        <button type="button" onClick={() => setRows([...rows, blankRow(currency, booking.has_return_trip)])} className="inline-flex items-center gap-1 text-sm font-semibold text-gray-700 hover:text-black">
                            <Plus className="w-4 h-4" /> Add another car
                        </button>
                    )}

                    <label className="block text-sm font-semibold">Message to client (optional)
                        <textarea value={note} onChange={e => setNote(e.target.value)} rows={2} maxLength={600} placeholder="e.g. This car has more space for your luggage."
                            className="mt-1 w-full rounded-md border border-gray-300 p-2 text-sm font-normal" />
                    </label>

                    {!problem && (
                        <div>
                            <p className="text-xs font-semibold text-gray-500 mb-1">WhatsApp message preview</p>
                            <pre className="whitespace-pre-wrap break-words rounded-lg bg-emerald-50 border border-emerald-100 p-3 text-xs font-sans">{suggestionText(booking, options, note)}</pre>
                        </div>
                    )}
                </div>

                <div className="px-5 py-4 border-t border-gray-100 space-y-2">
                    {problem && <p className="text-xs text-amber-700">{problem}</p>}
                    <div className="grid grid-cols-2 gap-2">
                        <button type="button" disabled={busy || !!problem || !booking.customer_email} onClick={() => onSend(options, note.trim(), 'email')}
                            className="inline-flex items-center justify-center gap-2 h-11 rounded-lg bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 disabled:opacity-50">
                            <Mail className="w-4 h-4" /> {busy ? 'Sending...' : 'Send Email'}
                        </button>
                        <button type="button" disabled={busy || !!problem || !booking.customer_phone} onClick={() => onSend(options, note.trim(), 'whatsapp')}
                            className="inline-flex items-center justify-center gap-2 h-11 rounded-lg bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 disabled:opacity-50">
                            <WhatsAppIcon className="w-4 h-4" color="white" /> WhatsApp
                        </button>
                    </div>
                    {!booking.customer_email && <p className="text-xs text-gray-500">No email address on this booking.</p>}
                </div>
            </DialogContent>
        </Dialog>
    );
}

const blankRow = (currency: string, roundTrip?: boolean): VehicleOption => ({
    id: newOptionId(), vehicle: '', price: 0, currency, trip: roundTrip ? 'round_trip' : 'one_way', notes: null, selected: false, suggested: true,
});
