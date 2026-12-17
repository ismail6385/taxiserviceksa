'use client';

import { ArrowRight } from 'lucide-react';

export type BahrainDestination = { name: string; to: string; text: string };

// Destination cards with a short, specific description each. "Quote for X"
// fills the destination in the RouteQuoteCard (#quote) and scrolls to it.
export default function BahrainDestinationGrid({ items }: { items: BahrainDestination[] }) {
    const pick = (to: string) => {
        window.dispatchEvent(new CustomEvent('routequote:set', { detail: { to } }));
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        document.getElementById('quote')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    };
    return (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {items.map((d) => (
                <li key={d.name} className="flex flex-col rounded-xl border border-slate-200 bg-white p-5">
                    <h3 className="text-[#0a1a3a] mb-2">{d.name}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed flex-1">{d.text}</p>
                    <button
                        type="button"
                        onClick={() => pick(d.to)}
                        className="group mt-4 inline-flex items-center gap-1.5 self-start text-sm font-bold text-[#ce1126] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce1126] rounded"
                    >
                        Quote for {d.name} <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
                    </button>
                </li>
            ))}
        </ul>
    );
}
