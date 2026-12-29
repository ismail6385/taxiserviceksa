import Link from 'next/link';

/*
 * Text-only list of employers of travellers who have completed or confirmed trips
 * with us (taken from booking email domains, 2026-12-29). Deliberately NO logos and
 * NO "client" / "partner" wording: these were individual staff bookings, not
 * corporate contracts. Only add a logo, or call a company a client, with written
 * permission from that company.
 */
const COMPANIES = [
    'PwC',
    'Adobe',
    'Microsoft',
    'Salesforce',
    'EY',
    'Alshaya',
    'Parsons',
    'Christian Dior',
    'Hermès',
    'Asus',
    'Aggreko',
    'Temenos',
    'Alfanar',
    'Almabani',
    'Dar Engineering',
    'Analysys Mason',
];

export default function BusinessTravellersStrip({ className = '', showLink = true }: { className?: string; showLink?: boolean }) {
    return (
        <section id="business-travellers" aria-label="Companies our business travellers work for" className={`px-4 sm:px-6 lg:px-8 py-10 ${className}`}>
            <div className="max-w-5xl mx-auto text-center">
                <p className="text-xs sm:text-sm font-bold uppercase tracking-[0.15em] text-gray-500 mb-4">
                    Business travellers from these companies have travelled with us
                </p>
                <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2.5 text-gray-700 text-base sm:text-lg font-semibold">
                    {COMPANIES.map((c) => (
                        <li key={c}>{c}</li>
                    ))}
                    <li className="text-gray-500 font-medium">and more</li>
                </ul>
                <p className="text-xs text-gray-500 mt-4 max-w-2xl mx-auto">
                    Company names refer to the employers of individual travellers. They are not endorsements or corporate contracts.
                    {showLink && (
                        <>
                            {' '}
                            <Link href="/services/business/" className="font-semibold text-emerald-700 hover:underline">
                                Business chauffeur service
                            </Link>
                        </>
                    )}
                </p>
            </div>
        </section>
    );
}
