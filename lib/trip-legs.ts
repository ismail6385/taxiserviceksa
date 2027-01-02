import { formatTime12h } from './format-time';

// A round-trip booking is one row with the return leg in the return_* columns.
// Admin schedules list trips by pickup_date only, so the return leg was never
// shown on its own day. returnLegs() turns each round trip into an extra
// schedule entry dated return_date, with the route reversed unless a separate
// return pickup / destination was entered.

export const RETURN_LEG_COLUMNS = 'has_return_trip,return_date,return_time,return_pickup_location,return_destination,itinerary_legs';

export interface ItineraryLegRow { date?: string; time?: string; pickup?: string; dropoff?: string }
export type LegKind = 'return' | 'next';

export interface ItineraryFields {
    pickup_date?: string | null;
    pickup_time?: string | null;
    pickup_location?: string | null;
    destination?: string | null;
    itinerary_legs?: ItineraryLegRow[] | null;
}

export interface TripRow {
    no: number;
    date: string;
    time: string;
    pickup: string;
    dropoff: string;
    /** Nights between the previous trip and this one, and where they are spent. */
    nightsBefore: number;
    stayAt: string;
}

const dayNumber = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 86_400_000;

/** All trips of a booking in the order entered: the main pickup/destination,
 *  then itinerary_legs (e.g. Makkah to Riyadh, a night in Riyadh, then Riyadh
 *  to Dubai). The round-trip return leg is separate, see returnLegs(). */
export function tripList(b: ItineraryFields): TripRow[] {
    const rows = [
        { date: b.pickup_date || '', time: b.pickup_time || '', pickup: b.pickup_location || '', dropoff: b.destination || '' },
        ...(Array.isArray(b.itinerary_legs) ? b.itinerary_legs : [])
            .filter((l) => l && (l.pickup || l.dropoff))
            .map((l) => ({ date: l.date || '', time: l.time || '', pickup: l.pickup || '', dropoff: l.dropoff || '' })),
    ];
    return rows.map((r, i) => {
        const prev = rows[i - 1];
        const nights = prev?.date && r.date ? dayNumber(r.date) - dayNumber(prev.date) : 0;
        return { ...r, no: i + 1, nightsBefore: nights > 0 ? nights : 0, stayAt: prev?.dropoff || '' };
    });
}

/** Every date the car is needed on, apart from a round trip's return. */
export const tripDates = (b: ItineraryFields) => tripList(b).map((t) => t.date).filter(Boolean);

export const nightText = (t: TripRow) => `${t.nightsBefore} night${t.nightsBefore === 1 ? '' : 's'}${t.stayAt ? ` in ${t.stayAt}` : ''}`;

export function tripDateText(iso: string): string {
    const d = new Date(`${iso}T12:00:00Z`);
    if (!iso || Number.isNaN(d.getTime())) return iso || 'Date to confirm';
    return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

/** Plain-text list of the trips for WhatsApp; empty for a single trip. */
export function itineraryText(b: ItineraryFields): string {
    const trips = tripList(b);
    if (trips.length < 2) return '';
    return ['🗓 *Your trips:*', ...trips.flatMap((t) => [
        ...(t.nightsBefore ? [`🌙 ${nightText(t)}`] : []),
        `${t.no}. ${tripDateText(t.date)}${t.time ? `, ${formatTime12h(t.time)}` : ''}: ${t.pickup || '?'} → ${t.dropoff || '?'}`,
    ])].join('\n');
}

/** Label/value rows for the trips after the first, for emails. */
export const itineraryRows = (b: ItineraryFields): [string, string][] =>
    tripList(b).slice(1).map((t) => [`Trip ${t.no}`, `${tripDateText(t.date)}${t.time ? `, ${formatTime12h(t.time)}` : ''}: ${t.pickup || '?'} → ${t.dropoff || '?'}`]);

export interface ReturnFields {
    id: string;
    status: string;
    pickup_date: string;
    pickup_time: string;
    pickup_location: string;
    destination: string;
    has_return_trip?: boolean | null;
    return_date?: string | null;
    return_time?: string | null;
    return_pickup_location?: string | null;
    return_destination?: string | null;
    itinerary_legs?: ItineraryLegRow[] | null;
    _leg?: LegKind;
    _legNo?: number;
}

export function returnLegs<T extends ReturnFields>(bookings: T[]): T[] {
    return bookings
        .filter((b) => b.return_date && b.has_return_trip !== false && b.status !== 'cancelled')
        .map((b) => ({
            ...b,
            _leg: 'return' as const,
            pickup_date: String(b.return_date),
            pickup_time: b.return_time || '',
            pickup_location: b.return_pickup_location?.trim() || b.destination,
            destination: b.return_destination?.trim() || b.pickup_location,
        }));
}

/** The trips after the first of a multi-trip booking, as schedule entries on
 *  their own dates. */
export function nextLegs<T extends ReturnFields>(bookings: T[]): T[] {
    return bookings
        .filter((b) => b.status !== 'cancelled')
        .flatMap((b) => tripList(b).slice(1).filter((t) => t.date).map((t) => ({
            ...b,
            _leg: 'next' as const,
            _legNo: t.no,
            pickup_date: t.date,
            pickup_time: t.time,
            pickup_location: t.pickup,
            destination: t.dropoff,
        })));
}

/** Everything a schedule must show besides the first trip. */
export const extraLegs = <T extends ReturnFields>(bookings: T[]): T[] => [...returnLegs(bookings), ...nextLegs(bookings)];

export const legLabel = (b: { _leg?: LegKind; _legNo?: number }) => (b._leg === 'next' ? `Trip ${b._legNo}` : '↩ Return trip');

/** Unique React key for a schedule entry (a booking and its later legs share an id). */
export const legKey = (b: { id: string; _leg?: LegKind; _legNo?: number }) => (b._leg ? `${b.id}-${b._leg}${b._legNo ?? ''}` : b.id);
