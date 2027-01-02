import { Moon, Route } from 'lucide-react';
import { tripList, tripDateText, nightText, type ItineraryFields } from '@/lib/trip-legs';
import { formatTime12h } from '@/lib/format-time';

/** Every trip of a multi-trip booking, in order, with the nights in between.
 *  Renders nothing for an ordinary single trip. */
export default function TripItinerary({ booking, title = 'Your trips' }: { booking: ItineraryFields; title?: string }) {
    const trips = tripList(booking);
    if (trips.length < 2) return null;
    return (
        <div className="rounded-xl border border-blue-100 bg-blue-50 p-3">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-blue-800"><Route className="w-3.5 h-3.5" />{title} ({trips.length})</p>
            <ol className="space-y-2">
                {trips.map(t => (
                    <li key={t.no} className="space-y-2">
                        {t.nightsBefore > 0 && (
                            <p className="flex items-start gap-1.5 text-xs font-semibold text-indigo-800"><Moon className="w-3.5 h-3.5 mt-0.5 shrink-0" />{nightText(t)}</p>
                        )}
                        <div className="rounded-lg bg-white px-3 py-2">
                            <p className="text-xs text-gray-600">{t.no}. {tripDateText(t.date)}{t.time ? `, ${formatTime12h(t.time)}` : ''}</p>
                            <p className="text-sm font-bold text-gray-900 break-words">{t.pickup || '?'} → {t.dropoff || '?'}</p>
                        </div>
                    </li>
                ))}
            </ol>
        </div>
    );
}
