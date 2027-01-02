// Several vehicle quotes for the SAME trip on one booking (e.g. Sedan
// 1,250 SAR vs Tahoe 1,500 SAR). Stored as structured JSON in
// bookings.vehicle_options (see add_booking_vehicle_options.sql); null/empty
// means an ordinary single-vehicle booking, which keeps using vehicle_type +
// total_price exactly as before.
//
// When the admin marks an option Selected, its vehicle/price/currency are
// also copied onto vehicle_type / total_price / currency (applySelectedOption)
// so every existing screen (invoice, receipt, driver message, reports) works
// without knowing about options. The other options stay for reference.

import { itineraryText, type ItineraryFields } from './trip-legs';

export type VehicleOptionTrip = 'one_way' | 'round_trip';

export interface VehicleOption {
    id: string;
    vehicle: string;
    price: number;
    currency: string;
    trip: VehicleOptionTrip;
    notes?: string | null;
    selected?: boolean;
    /** Offered by the office instead of (or next to) the car the client asked for. */
    suggested?: boolean;
}

export const TRIP_LABEL: Record<VehicleOptionTrip, string> = {
    one_way: 'One Way',
    round_trip: 'Round Trip',
};

export const newOptionId = () => Math.random().toString(36).slice(2, 10);

/** Tolerant reader for whatever is stored (null, old/partial rows). */
export function readVehicleOptions(value: unknown): VehicleOption[] {
    if (!Array.isArray(value)) return [];
    return value
        .filter(v => v && typeof v === 'object')
        .map((v: Record<string, unknown>) => ({
            id: String(v.id || newOptionId()),
            vehicle: String(v.vehicle ?? '').trim(),
            price: Number(v.price) || 0,
            currency: String(v.currency || 'SAR').toUpperCase(),
            trip: (v.trip === 'round_trip' ? 'round_trip' : 'one_way') as VehicleOptionTrip,
            notes: v.notes ? String(v.notes) : null,
            selected: !!v.selected,
            suggested: !!v.suggested,
        }))
        .filter(o => o.vehicle);
}

/** Drop blank rows before saving; null when nothing is left. */
export function cleanVehicleOptions(options: VehicleOption[] | null | undefined): VehicleOption[] | null {
    const clean = readVehicleOptions(options);
    // At most one selected option.
    let seen = false;
    for (const o of clean) {
        if (o.selected && !seen) seen = true;
        else o.selected = false;
    }
    return clean.length ? clean : null;
}

export const selectedOption = (options: VehicleOption[]) => options.find(o => o.selected) || null;

/** Mark one option selected (or none with null) and mirror it onto the
 *  booking's main vehicle/price fields. */
export function applySelectedOption<T extends { vehicle_type?: string; total_price?: number | null; currency?: string | null }>(
    booking: T,
    options: VehicleOption[],
    selectedId: string | null,
): T & { vehicle_options: VehicleOption[] } {
    const next = options.map(o => ({ ...o, selected: o.id === selectedId }));
    const chosen = next.find(o => o.selected);
    return {
        ...booking,
        vehicle_options: next,
        ...(chosen ? { vehicle_type: chosen.vehicle, total_price: chosen.price, currency: chosen.currency } : {}),
    };
}

/** Server-side: the fields to write for a booking's options. Cleans them,
 *  and when one is selected, mirrors it onto vehicle_type/total_price/currency
 *  so the main fields can never disagree with the chosen option. */
export function vehicleOptionFields(options: unknown): Record<string, unknown> {
    const clean = cleanVehicleOptions(readVehicleOptions(options));
    const chosen = clean ? selectedOption(clean) : null;
    return {
        vehicle_options: clean,
        ...(chosen ? { vehicle_type: chosen.vehicle, total_price: chosen.price, currency: chosen.currency } : {}),
    };
}

export const formatOptionPrice = (o: Pick<VehicleOption, 'price' | 'currency'>) =>
    `${o.currency} ${Number(o.price).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;

export const sameVehicle = (a?: string | null, b?: string | null) =>
    !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

/** The office suggested another car and the client has not chosen yet. */
export const isSuggestionOpen = (options: VehicleOption[]) =>
    options.some(o => o.suggested) && !options.some(o => o.selected);

/** One sentence explaining the suggestion, shared by email, WhatsApp and the
 *  client's quote page. Says "not available" only when the requested car is
 *  not among the cars offered. */
export function suggestionIntro(requested: string | null | undefined, options: VehicleOption[]): string {
    const many = options.filter(o => o.suggested).length > 1;
    if (!requested) return `We suggest the following ${many ? 'vehicles' : 'vehicle'} for your trip.`;
    return options.some(o => sameVehicle(o.vehicle, requested))
        ? `You requested ${requested}. It is available, and we can also offer you ${many ? 'other vehicles' : 'another vehicle'} for the same trip.`
        : `You requested ${requested}. It is not available for this trip, so we suggest the following ${many ? 'vehicles' : 'vehicle'} instead.`;
}

/** WhatsApp message offering the suggested car(s), with the accept link. */
export function suggestionText(
    booking: { id: string; customer_name: string; pickup_location: string; destination: string; pickup_date?: string | null; vehicle_type?: string | null } & ItineraryFields,
    options: VehicleOption[],
    note = '',
): string {
    return [
        `Hi ${booking.customer_name}! About your trip *${booking.pickup_location} → ${booking.destination}*${booking.pickup_date ? ` on ${booking.pickup_date}` : ''}:`,
        itineraryText(booking),
        suggestionIntro(booking.vehicle_type, options),
        vehicleOptionsText(options),
        note.trim(),
        `${options.length > 1 ? 'Choose your car and confirm here' : 'See and confirm here'}:\nhttps://taxiserviceksa.com/booking/quote?ref=${booking.id.slice(0, 8)}`,
        'Or just reply to this message. *Taxi Service KSA*',
    ].filter(Boolean).join('\n\n');
}

/** Plain-text list for WhatsApp messages. */
export function vehicleOptionsText(options: VehicleOption[]): string {
    return options
        .map((o, i) => `${i + 1}. ${o.vehicle} — ${TRIP_LABEL[o.trip]} — ${formatOptionPrice(o)}${o.selected ? ' ✅ (selected)' : ''}${o.notes ? ` (${o.notes})` : ''}`)
        .join('\n');
}
