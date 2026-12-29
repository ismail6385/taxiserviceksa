// A round-trip booking is one row with the return leg in the return_* columns.
// Admin schedules list trips by pickup_date only, so the return leg was never
// shown on its own day. returnLegs() turns each round trip into an extra
// schedule entry dated return_date, with the route reversed unless a separate
// return pickup / destination was entered.

export const RETURN_LEG_COLUMNS = 'has_return_trip,return_date,return_time,return_pickup_location,return_destination';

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
    _leg?: 'return';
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

/** Unique React key for a schedule entry (a booking and its return leg share an id). */
export const legKey = (b: { id: string; _leg?: 'return' }) => (b._leg ? `${b.id}-return` : b.id);
