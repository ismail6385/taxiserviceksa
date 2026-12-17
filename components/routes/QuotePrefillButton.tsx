'use client';

import { ArrowRight } from 'lucide-react';

// Fills the RouteQuoteCard on the same page (#quote) and scrolls to it.
// Pass `from` and/or `to`; an empty string clears that field.
export default function QuotePrefillButton({ from, to, label, className = '' }: { from?: string; to?: string; label: string; className?: string }) {
    const go = () => {
        window.dispatchEvent(new CustomEvent('routequote:set', { detail: { ...(from !== undefined ? { from } : {}), ...(to !== undefined ? { to } : {}) } }));
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        document.getElementById('quote')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    };
    return (
        <button type="button" onClick={go} className={`group inline-flex items-center gap-1.5 font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b8892e] rounded ${className}`}>
            {label} <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
        </button>
    );
}
