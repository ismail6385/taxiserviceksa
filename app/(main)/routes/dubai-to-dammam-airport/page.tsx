import { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Check, Clock, FileText, Info, Luggage, Moon, Plane, UserCheck, Users } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import RouteQuoteCard from '@/components/routes/RouteQuoteCard';

// Same distance and inclusions as /routes/dubai-dammam/, which already
// offers DMM as a drop-off. This page is about catching (or meeting) a flight.
const PAGE_URL = 'https://taxiserviceksa.com/routes/dubai-to-dammam-airport/';
const PHONE = '+966575806733';
const PRICE = 5500; // owner, 2027-01-02
const PRICE_TEXT = '5,500 SAR';
const SUV = 'GMC Yukon XL / Denali'; // booking-system vehicle name (lib/supabase.ts)
const DMM = 'King Fahd International Airport (DMM)';
const DXB = 'Dubai International Airport (DXB)';
const BOOK_HREF = `/booking/?${new URLSearchParams({ from: 'Dubai', to: DMM, vehicle: SUV }).toString()}`;
const WHATSAPP_HREF = `https://wa.me/966575806733?text=${encodeURIComponent('Hello, I need a private SUV from Dubai to Dammam Airport (DMM). Pickup address in Dubai, travel date, flight number and departure time, passengers and luggage: ')}`;

const TITLE = `Dubai to Dammam Airport Taxi | Private SUV to DMM – ${PRICE_TEXT}`;
const DESCRIPTION = `Private SUV from Dubai to King Fahd International Airport (DMM), ${PRICE_TEXT} one way per vehicle. When to leave Dubai for your flight, the border and the one-hour time difference.`;

export const metadata: Metadata = {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: PAGE_URL },
    openGraph: {
        title: TITLE,
        description: DESCRIPTION,
        url: PAGE_URL,
        siteName: 'Taxi Service KSA',
        type: 'website',
        images: [{ url: 'https://taxiserviceksa.com/og-image.jpg', width: 1200, height: 630, alt: 'Private SUV from Dubai to Dammam Airport' }],
    },
    twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: ['https://taxiserviceksa.com/og-image.jpg'] },
};

const faqs = [
    { q: 'How much is a taxi from Dubai to Dammam Airport?', a: `${PRICE_TEXT} one way in a private SUV. The fare is for the whole vehicle, not per passenger, and is confirmed with you before the booking is final.` },
    { q: 'How early should I leave Dubai for a flight from Dammam?', a: 'Plan on about 16 hours between pickup in Dubai and take-off for an international flight. That covers 8–9 hours of driving, stops, a margin for the border and about 3 hours at the airport. It is a planning figure, not a guarantee, because nobody can promise how long the border will take.' },
    { q: 'Is there a time difference between Dubai and Dammam?', a: 'Yes. Saudi Arabia is one hour behind the UAE. Your flight ticket from Dammam shows Saudi time, so a 23:00 departure is midnight in Dubai.' },
    { q: 'What happens if the border is slow and I miss my flight?', a: 'We cannot control the border and do not cover missed flights. If missing the flight would be expensive, travel the day before and sleep near the airport.' },
    { q: 'Can I stop overnight in Dammam or Al Khobar before my flight?', a: 'Yes. We can drive you to your hotel on the first day and take you to the airport the next day as part of the same booking. The second trip is quoted with the first. You book and pay for the hotel yourself.' },
    { q: 'Can the driver bring someone back from Dammam Airport to Dubai?', a: 'Yes, if it is agreed when you book. Send the arriving flight number. The trip back to Dubai and any waiting time are quoted separately.' },
    { q: 'Do all passengers need permission to enter Saudi Arabia?', a: 'Yes, even if you are only going to the airport. By road you enter Saudi Arabia at Al Batha, so every passenger must meet the entry rules for their own nationality and residency. Check with the official authorities before booking.' },
    { q: 'Can you collect me from Dubai Airport and drive me to Dammam Airport?', a: `Yes, pickup at ${DXB} is possible. Send both flight numbers so we can tell you whether the gap between them is realistic.` },
];

const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
        {
            '@type': 'TaxiService',
            '@id': `${PAGE_URL}#service`,
            name: 'Dubai to Dammam Airport private transfer',
            url: PAGE_URL,
            serviceType: 'Private cross-border airport transfer',
            description: `Private SUV with driver from Dubai to ${DMM} via the Al Ghuwaifat / Al Batha border.`,
            provider: { '@type': 'Organization', name: 'Taxi Service KSA', url: 'https://taxiserviceksa.com', telephone: PHONE },
            areaServed: [{ '@type': 'City', name: 'Dubai' }, { '@type': 'City', name: 'Dammam' }],
            offers: { '@type': 'Offer', name: 'Private SUV - Dubai to Dammam Airport, one way', price: PRICE, priceCurrency: 'SAR', url: PAGE_URL },
        },
        {
            '@type': 'FAQPage',
            '@id': `${PAGE_URL}#faq`,
            mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
        },
    ],
};

const link = 'font-semibold text-[#0f6674] underline-offset-2 hover:underline';
const h2 = 'text-3xl md:text-4xl font-extrabold text-[#10303a]';
const h3 = 'text-lg font-bold text-[#10303a]';
const section = 'py-16 md:py-20 px-4 sm:px-6 lg:px-8';
const primary = 'group inline-flex items-center justify-center gap-2 rounded-xl bg-[#0f6674] px-6 py-3.5 font-bold text-white hover:bg-[#0b4f5a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f6674] focus-visible:ring-offset-2';

function Arrow() {
    return <ArrowRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />;
}

function Tick({ children }: { children: React.ReactNode }) {
    return <li className="flex gap-2"><Check className="w-4 h-4 mt-1 text-[#0f6674] shrink-0" aria-hidden="true" /><span>{children}</span></li>;
}

export default function DubaiToDammamAirportPage() {
    return (
        <div className="bg-[#f2f6f6]">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

            {/* ================= HERO ================= */}
            <section className="bg-[#10303a]">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-20 grid grid-cols-1 lg:grid-cols-[1fr_0.95fr] gap-8 lg:gap-12 items-start">
                    <div className="text-white lg:pt-6 min-w-0">
                        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.05] tracking-tight text-white mb-5">Dubai to Dammam Airport Taxi</h1>
                        <p className="text-base sm:text-lg text-white/80 leading-relaxed mb-7 max-w-xl">
                            A private SUV from your address in Dubai to King Fahd International Airport (DMM), across the Saudi border in one car, with the start time worked back from your flight.
                        </p>
                        <p className="inline-flex flex-col rounded-2xl bg-[#f4c95d] text-[#10303a] px-6 py-4 mb-7">
                            <span className="text-4xl font-black leading-none">{PRICE_TEXT}</span>
                            <span className="text-sm font-semibold mt-1.5">Private SUV, one way, per vehicle</span>
                        </p>
                        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3">
                            <Button asChild size="lg" className="group h-auto py-4 px-7 rounded-xl font-bold text-base bg-white text-[#10303a] hover:bg-[#e3eeee]">
                                <Link href={BOOK_HREF}>Book Dubai → DMM <ArrowRight className="ml-2 w-5 h-5" aria-hidden="true" /></Link>
                            </Button>
                            <Button asChild size="lg" variant="outline" className="h-auto py-4 px-7 rounded-xl font-bold text-base bg-white/10 text-white border-white/40 hover:bg-white/20 hover:text-white">
                                <a href={WHATSAPP_HREF} target="_blank" rel="nofollow noopener noreferrer"><WhatsAppIcon className="w-5 h-5 mr-2 fill-current" /> WhatsApp Your Flight Time</a>
                            </Button>
                        </div>
                    </div>
                    <div id="quote" className="scroll-mt-32 min-w-0">
                        <RouteQuoteCard
                            title="Book your ride to Dammam Airport"
                            cta={`Book SUV — ${PRICE_TEXT}`}
                            fromPlaceholder="Hotel, home or office in Dubai"
                            toPlaceholder={DMM}
                            fromChips={['Downtown Dubai', 'Dubai Marina', 'Business Bay', 'Deira', DXB]}
                            toChips={[DMM]}
                            showFlight
                            returnNote="Return trip Dammam Airport to Dubai also needed - arrival flight to follow."
                            vehicleOptions={[{ value: SUV, label: `Private SUV (GMC Yukon or similar) - ${PRICE_TEXT}` }]}
                            buttonClass="bg-[#0f6674] hover:bg-[#0b4f5a] focus-visible:ring-[#0f6674]"
                        />
                    </div>
                </div>
            </section>

            {/* ================= TIMING ================= */}
            <section aria-labelledby="timing" className={`bg-white ${section}`}>
                <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
                    <div className="space-y-4 text-stone-700 leading-relaxed text-[1.05rem]">
                        <h2 id="timing" className={`${h2} mb-2`}>When to Leave Dubai for a Flight from Dammam</h2>
                        <p>
                            The road from Dubai to Dammam Airport is roughly 870–890 km, with around 8–9 hours of driving. Between you and the departure gate there is also an international border, so the start time matters more here than on any airport run inside one country.
                        </p>
                        <p>
                            For an international flight, allow about <strong>16 hours from pickup to take-off</strong>. If the flight is the one thing you cannot miss, go the day before.
                        </p>
                        <p className="flex gap-3 rounded-xl bg-[#f2f6f6] p-4 text-base"><Clock className="w-5 h-5 mt-0.5 text-[#0f6674] shrink-0" aria-hidden="true" /><span><strong>Saudi time is one hour behind Dubai.</strong> Your ticket from Dammam shows Saudi time. Check which clock you are using when you agree the pickup.</span></p>
                        <p className="text-sm text-stone-600">These are planning figures, not promises. The border can take longer at weekends, holidays and Eid, and airlines set their own check-in times.</p>
                    </div>
                    <div className="rounded-2xl border border-[#10303a]/10 bg-[#f2f6f6] p-6">
                        <p className="font-bold text-[#10303a] mb-4">Example: international flight at 23:00 Saudi time</p>
                        <ol className="space-y-3 text-sm">
                            {[
                                ['Pickup in Dubai', '08:00 Dubai time (07:00 Saudi)'],
                                ['Driving', '8–9 hours'],
                                ['Food, fuel and prayer stops', 'about 1.5 hours'],
                                ['Margin for both border posts', 'about 2.5 hours'],
                                ['At DMM departures', 'about 20:00 Saudi time'],
                                ['Flight departs', '23:00 Saudi time'],
                            ].map(([k, v]) => (
                                <li key={k} className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 border-b border-[#10303a]/10 pb-3 last:border-0 last:pb-0">
                                    <span className="text-stone-600">{k}</span>
                                    <span className="font-semibold text-[#10303a]">{v}</span>
                                </li>
                            ))}
                        </ol>
                    </div>
                </div>
            </section>

            {/* ================= SAME DAY OR NIGHT BEFORE ================= */}
            <section aria-labelledby="plan" className={section}>
                <div className="max-w-6xl mx-auto">
                    <h2 id="plan" className={`${h2} mb-8`}>Same Day, or the Night Before?</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div className="rounded-2xl bg-white border border-[#10303a]/10 p-6">
                            <Plane className="w-6 h-6 text-[#0f6674] mb-3" aria-hidden="true" />
                            <h3 className={`${h3} mb-2`}>Straight to the terminal</h3>
                            <p className="text-stone-700 leading-relaxed">Works for late-evening and after-midnight flights, with an early start from Dubai. Keep the day clear and let us know about any fixed stop you need, such as a pickup in Abu Dhabi on the way.</p>
                        </div>
                        <div className="rounded-2xl bg-white border border-[#10303a]/10 p-6">
                            <Moon className="w-6 h-6 text-[#0f6674] mb-3" aria-hidden="true" />
                            <h3 className={`${h3} mb-2`}>One night in Dammam or Al Khobar</h3>
                            <p className="text-stone-700 leading-relaxed">The safer choice for morning and afternoon flights, families with children, and anyone with a long-haul connection. We drive you to your hotel, then to DMM the next day. The airport is about 30–40 minutes from Dammam city centre. The second trip is quoted together with the first.</p>
                        </div>
                    </div>
                    <p className="mt-6 flex gap-3 rounded-2xl bg-[#e3eeee] p-5 text-stone-700">
                        <Info className="w-5 h-5 mt-0.5 text-[#0f6674] shrink-0" aria-hidden="true" />
                        <span>Travelling alone with one bag? A flight from Dubai is normally much quicker than the road. The car makes sense for groups, heavy luggage, or when flying out of Dubai is not an option for you.</span>
                    </p>
                </div>
            </section>

            {/* ================= BORDER ================= */}
            <section aria-labelledby="border" className={`bg-white ${section}`}>
                <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[0.8fr_1.2fr] gap-10">
                    <div>
                        <FileText className="w-7 h-7 text-[#0f6674] mb-4" aria-hidden="true" />
                        <h2 id="border" className={`${h2} mb-4`}>You Enter Saudi Arabia Before You Fly</h2>
                        <p className="text-stone-700 leading-relaxed">An airport-only trip is still an entry into Saudi Arabia. You clear UAE exit at Al Ghuwaifat and Saudi immigration at Al Batha, hours before you see the terminal.</p>
                    </div>
                    <ul className="space-y-3 text-stone-700 leading-relaxed">
                        <Tick>Every passenger, including children, needs the passport, visa or residency their own situation requires to enter Saudi Arabia. A flight ticket out of Dammam does not replace it.</Tick>
                        <Tick>Check the current rules with the official authorities before you book the car. A transfer booking does not confirm entry, and the driver cannot influence immigration.</Tick>
                        <Tick>Keep passports and your flight booking in the cabin, not in the suitcases.</Tick>
                        <Tick>Check what your onward destination needs as well: you will show those documents at check-in.</Tick>
                        <Tick>For the full crossing and the road itself, see <Link href="/routes/dubai-dammam/" className={link}>Dubai to Dammam</Link> and <Link href="/distance/dubai-to-dammam/" className={link}>the distance guide</Link>.</Tick>
                    </ul>
                </div>
            </section>

            {/* ================= VEHICLE ================= */}
            <section aria-labelledby="fare" className={section}>
                <div className="max-w-6xl mx-auto">
                    <h2 id="fare" className={`${h2} mb-8`}>The Fare and the Car</h2>
                    <div className="grid grid-cols-1 lg:grid-cols-2 rounded-3xl overflow-hidden bg-white border border-[#10303a]/10">
                        <div className="relative min-h-[240px]">
                            <Image src="/fleet/gmc-yukon-xl-premium-chauffeur-saudi.webp" alt="GMC Yukon SUV used for transfers from Dubai to Dammam Airport" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
                        </div>
                        <div className="p-6 sm:p-8">
                            <h3 className={h3}>Private SUV (GMC Yukon or similar)</h3>
                            <p className="text-4xl font-black text-[#0f6674] mt-2">{PRICE_TEXT}</p>
                            <p className="text-sm text-stone-600 mb-5">One way, Dubai address to DMM departures, per vehicle</p>
                            <ul className="space-y-2 text-stone-700 mb-6">
                                <Tick>Driver, fuel, road tolls and the vehicle&apos;s cross-border insurance are included.</Tick>
                                <Tick>Seats up to seven, with room for roughly five large suitcases when most seats are in use.</Tick>
                                <Tick>Not included: visas and entry fees, meals, hotels, and detours or long waits not agreed when booking.</Tick>
                            </ul>
                            <Link href={BOOK_HREF} className={primary}>Book the SUV <Arrow /></Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* ================= WHO ================= */}
            <section aria-labelledby="who" className={`bg-white ${section}`}>
                <div className="max-w-6xl mx-auto">
                    <h2 id="who" className={`${h2} mb-8`}>Who Books This Airport Run?</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {[
                            { icon: Users, t: 'Groups with a flight from Dammam', d: 'Families and teams already in Dubai whose ticket home or onward starts at DMM.' },
                            { icon: Luggage, t: 'Travellers with a lot of luggage', d: 'One car from door to terminal, without paying excess baggage on an extra flight.' },
                            { icon: UserCheck, t: 'People meeting an arrival', d: 'Ride to Dammam to meet family or a colleague, then return to Dubai together in the same SUV. Agree the return when booking.' },
                        ].map(({ icon: Icon, t, d }) => (
                            <div key={t}>
                                <Icon className="w-6 h-6 text-[#0f6674] mb-3" aria-hidden="true" />
                                <h3 className={`${h3} mb-2`}>{t}</h3>
                                <p className="text-stone-600 leading-relaxed">{d}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ================= BOOK ================= */}
            <section aria-labelledby="book" className="bg-[#10303a] text-white py-14 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    <h2 id="book" className="text-3xl md:text-4xl font-extrabold text-white mb-4">Send Us the Flight First</h2>
                    <p className="text-white/80 max-w-2xl leading-relaxed mb-6">Give us the flight number, departure time, pickup address, passengers and bags. We reply with a suggested start time, or tell you plainly if the gap is too short. Your booking is confirmed only after we have checked the car for your date.</p>
                    <div className="flex flex-col sm:flex-row gap-3">
                        <Link href={BOOK_HREF} className="group inline-flex items-center justify-center gap-2 rounded-xl bg-[#f4c95d] px-6 py-3.5 font-bold text-[#10303a] hover:bg-[#f7d680] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">Book Dubai → Dammam Airport <Arrow /></Link>
                        <a href={WHATSAPP_HREF} target="_blank" rel="nofollow noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/40 px-6 py-3.5 font-bold text-white hover:bg-white/10"><WhatsAppIcon className="w-4 h-4 fill-current" /> WhatsApp</a>
                        <a href={`tel:${PHONE}`} className="inline-flex items-center justify-center rounded-xl border border-white/40 px-6 py-3.5 font-bold text-white hover:bg-white/10">+966 57 580 6733</a>
                    </div>
                </div>
            </section>

            {/* ================= FAQ ================= */}
            <section aria-labelledby="faq" className={section}>
                <div className="max-w-3xl mx-auto">
                    <h2 id="faq" className={`${h2} mb-8`}>Frequently Asked Questions</h2>
                    <Accordion type="single" collapsible className="w-full rounded-2xl border border-[#10303a]/10 bg-white px-5">
                        {faqs.map((f, i) => (
                            <AccordionItem key={f.q} value={`faq-${i}`} className="last:border-0">
                                <AccordionTrigger className="text-left text-base font-semibold text-[#10303a] hover:no-underline">{f.q}</AccordionTrigger>
                                <AccordionContent className="text-stone-600 leading-relaxed">{f.a}</AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                </div>
            </section>

            {/* ================= RELATED ================= */}
            <section aria-labelledby="related" className="bg-white py-14 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    <h2 id="related" className="text-2xl md:text-3xl font-extrabold text-[#10303a] mb-5">Related Transfers</h2>
                    <div className="flex flex-wrap gap-2">
                        {[
                            ['Dubai to Dammam city', '/routes/dubai-dammam/'],
                            ['Dammam to Dubai', '/routes/dammam-dubai/'],
                            ['Dammam Airport taxi', '/dammam-airport-taxi/'],
                            ['Riyadh to Dammam Airport', '/routes/riyadh-to-dammam-airport/'],
                            ['Dubai to Riyadh', '/routes/dubai-riyadh/'],
                            ['Abu Dhabi to Dammam', '/routes/abu-dhabi-dammam/'],
                            ['GMC Yukon', '/fleet/gmc-yukon/'],
                        ].map(([l, h]) => (
                            <Link key={h} href={h} className="rounded-full border border-[#10303a]/15 px-4 py-2.5 text-sm font-semibold text-[#10303a] hover:border-[#0f6674] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f6674]">{l}</Link>
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
}
