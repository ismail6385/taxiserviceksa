'use client';

import { Plus, X, Route, Moon } from 'lucide-react';
import { tripList, nightText, type ItineraryFields } from '@/lib/trip-legs';
import { shiftIsoDate } from '@/lib/ksa-time';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export interface ItineraryLeg {
    date: string;
    time: string;
    pickup: string;
    dropoff: string;
}

interface ItineraryLegsEditorProps {
    legs: ItineraryLeg[];
    onChange: (legs: ItineraryLeg[]) => void;
    minDate?: string;
    /** The booking's main trip, so the next one can continue from it. */
    first?: ItineraryFields;
}

/**
 * Repeatable editor for extra pickup/drop-off legs beyond the primary
 * pickup_location/destination and the single return leg — for multi-day or
 * multi-stop bookings (e.g. a retreat with several trips over several dates).
 * Used by both the admin create and edit booking forms.
 */
export default function ItineraryLegsEditor({ legs, onChange, minDate, first }: ItineraryLegsEditorProps) {
    // "1 night in Riyadh" between this trip and the one before it.
    const nightsBefore = (i: number) => {
        const prev = legs[i - 1];
        const from = prev ? { pickup_date: prev.date, destination: prev.dropoff } : { pickup_date: first?.pickup_date || minDate, destination: first?.destination };
        const [, t] = tripList({ ...from, itinerary_legs: [{ date: legs[i].date, pickup: '-' }] });
        return t.nightsBefore ? nightText(t) : '';
    };
    // The next trip starts where the last one ended, on the same day or after
    // a night there.
    const addLeg = (nights = 0) => {
        const last = legs[legs.length - 1];
        const lastDate = last?.date || minDate || '';
        onChange([...legs, {
            date: lastDate && nights ? shiftIsoDate(lastDate, { days: nights }) : lastDate,
            time: '',
            pickup: (last ? last.dropoff : first?.destination) || '',
            dropoff: '',
        }]);
    };

    const updateLeg = (index: number, field: keyof ItineraryLeg, value: string) => {
        onChange(legs.map((leg, i) => (i === index ? { ...leg, [field]: value } : leg)));
    };

    const removeLeg = (index: number) => {
        onChange(legs.filter((_, i) => i !== index));
    };

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
                    <Route className="w-3.5 h-3.5" /> More Trips in This Booking (optional)
                </label>
                <div className="flex gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => addLeg(1)} className="h-8 text-xs border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100">
                        <Moon className="w-3.5 h-3.5 mr-1" /> Night Stay + Next Day Trip
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => addLeg()} className="h-8 text-xs">
                        <Plus className="w-3.5 h-3.5 mr-1" /> Same Day Trip
                    </Button>
                </div>
            </div>
            <p className="text-[11px] text-gray-500">
                Example: Makkah → Riyadh today, one night in Riyadh, then Riyadh → Dubai at 10:30 AM. The main pickup and destination are trip 1. The price is for all trips together.
            </p>

            {legs.length > 0 && (
                <div className="space-y-2">
                    {legs.map((leg, i) => (
                        <div key={i} className="space-y-1.5">
                        {nightsBefore(i) && <p className="flex items-center gap-1 text-xs font-semibold text-indigo-800"><Moon className="w-3.5 h-3.5" />{nightsBefore(i)}</p>}
                        <div className="grid grid-cols-1 sm:grid-cols-[130px_115px_1fr_1fr_auto] gap-2 items-center bg-gray-50 border border-gray-200 rounded-lg p-2">
                            <Input
                                type="date"
                                value={leg.date}
                                min={minDate}
                                onChange={(e) => updateLeg(i, 'date', e.target.value)}
                                className="h-8 text-xs bg-white"
                            />
                            <Input
                                type="time"
                                value={leg.time}
                                onChange={(e) => updateLeg(i, 'time', e.target.value)}
                                className="h-8 text-xs bg-white"
                            />
                            <Input
                                placeholder="Pickup location"
                                value={leg.pickup}
                                onChange={(e) => updateLeg(i, 'pickup', e.target.value)}
                                className="h-8 text-xs bg-white"
                            />
                            <Input
                                placeholder="Drop-off location"
                                value={leg.dropoff}
                                onChange={(e) => updateLeg(i, 'dropoff', e.target.value)}
                                className="h-8 text-xs bg-white"
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => removeLeg(i)}
                                className="h-8 w-8 text-red-500 hover:bg-red-50 hover:text-red-600 justify-self-end"
                            >
                                <X className="w-4 h-4" />
                            </Button>
                        </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
