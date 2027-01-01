import { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Check, Info, Clock, Plane, PlaneLanding, MapPin, Car, CalendarCheck, Users, Receipt, MessageCircle, Train, Route as RouteIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import RouteQuoteCard from '@/components/routes/RouteQuoteCard';
import QuotePrefillButton from '@/components/routes/QuotePrefillButton';

const PAGE_URL = 'https://taxiserviceksa.com/locations/hofuf/';
const QUOTE_HREF = '/booking/';
const wa = (text: string) => `https://wa.me/966575806733?text=${encodeURIComponent(text)}`;
const WHATSAPP_HREF = wa('Hello, I would like a quote for a private transfer from Hofuf. Pickup, destination, date, time, passengers and bags: ');

const TITLE = 'Hofuf Taxi & Private Transfers | Al Ahsa Airport';
const DESCRIPTION = 'Book a private Hofuf taxi for airport pickups and intercity transfers. Travel from Al Ahsa to Dammam, Khobar, Riyadh and beyond. Get a quote.';

export const metadata: Metadata = {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    alternates: { canonical: PAGE_URL },
    robots: { index: true, follow: true },
    openGraph: {
        title: 'Private Taxi & Intercity Transfers in Hofuf, Al Ahsa',
        description: 'Pre-booked private transfers from Hofuf: Al Ahsa Airport, Dammam Airport and intercity journeys to Dammam, Khobar, Riyadh and Bahrain.',
        url: PAGE_URL,
        siteName: 'Taxi Service KSA',
        type: 'website',
        images: [{ url: 'https://taxiserviceksa.com/og-image.jpg', width: 1200, height: 630, alt: 'Private taxi and intercity transfers from Hofuf, Al Ahsa' }],
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Hofuf Taxi & Private Transfers',
        description: 'Pre-booked private transfers from Hofuf to airports and Saudi cities.',
        images: ['https://taxiserviceksa.com/og-image.jpg'],
    },
};

// Road distances from central Hofuf (OpenStreetMap routing, Dec 2026), shown as
// ranges because the real figure depends on the exact pickup and drop-off.
// Durations are driving time in normal traffic, without stops.
const ROUTES = [
    { to: 'Dammam', field: 'Dammam', km: 'About 145–160 km', time: 'About 1 h 45 min – 2 h', vehicles: 'Sedan, SUV, van', text: 'The most common trip from Hofuf: business in Dammam, family visits and onward travel. The road runs north past Abqaiq.', link: { href: '/locations/dammam/', label: 'Dammam travel' } },
    { to: 'Al Khobar', field: 'Al Khobar', km: 'About 150–165 km', time: 'About 1 h 45 min – 2 h', vehicles: 'Sedan, SUV, van', text: 'For offices, hotels and the Corniche in Al Khobar. Also the usual first leg for travellers heading on to Bahrain.', link: { href: '/locations/al-khobar/', label: 'Al Khobar' } },
    { to: 'Dhahran', field: 'Dhahran', km: 'About 140–155 km', time: 'About 1 h 45 min – 2 h', vehicles: 'Sedan, SUV', text: 'Meetings, campus visits and hotel stays in Dhahran. Some areas have controlled access, so share the gate and building.', link: { href: '/locations/dhahran/', label: 'Dhahran' } },
    { to: 'Jubail', field: 'Jubail', km: 'About 220–240 km', time: 'About 2 h 30 min – 3 h', vehicles: 'Sedan, SUV, van', text: 'Industrial city and residential areas on the Gulf coast, popular with shift workers and contractors travelling for projects.', link: { href: '/locations/jubail/', label: 'Jubail' } },
    { to: 'Riyadh', field: 'Riyadh', km: 'About 325–345 km', time: 'About 3 h 45 min – 4 h 15 min', vehicles: 'Sedan, SUV', text: 'A long highway journey west to the capital. A rest stop on the way can be planned into your booking.', link: { href: '/locations/riyadh/', label: 'Riyadh' } },
    { to: 'Bahrain', field: 'Manama, Bahrain', km: 'About 195–215 km', time: 'About 2 h 30 min, plus border time', vehicles: 'Sedan, SUV, van', text: 'Via Al Khobar and the King Fahd Causeway, subject to vehicle, driver and passenger entry arrangements.', link: { href: '/routes/khobar-bahrain/', label: 'Causeway route' } },
];

const VEHICLES = [
    { name: 'Toyota Camry', type: 'Sedan', img: '/toyota-camry.webp', pax: 4, bags: 2, use: 'Individuals, couples and small groups with light luggage.' },
    { name: 'GMC Yukon XL / Denali', type: 'Large SUV', img: '/fleet/gmc-yukon-xl-premium-chauffeur-saudi.webp', pax: 7, bags: 5, use: 'Families, business travellers and passengers with more luggage.' },
    { name: 'Hyundai Staria', type: 'Family van', img: '/hyundai-staria.webp', pax: 7, bags: 4, use: 'Families and small groups who want room to move.' },
    { name: 'Toyota Hiace / Mercedes Sprinter', type: 'Minibus', img: '/toyota-hiace.webp', pax: 11, bags: 12, use: 'Larger groups and corporate travel, subject to availability.' },
    { name: 'Luxury SUV (Cadillac Escalade or similar)', type: 'Premium SUV', img: '/fleet/cadillac-escalade-chauffeur-service-ksa.webp', pax: 7, bags: 4, use: 'Executive transportation where a vehicle can be arranged.' },
];

const faqs = [
    { q: 'Do you provide private taxi services in Hofuf?', a: 'Yes, as pre-booked private transfers. We arrange a car and driver for your group for airport runs and journeys to other cities. Send your trip details and we confirm availability and the fare.' },
    { q: 'Can I book a private transfer from Hofuf to Dammam?', a: 'Yes. It is about 145–160 km, usually around 1 h 45 min to 2 hours by road, depending on your exact pickup, drop-off and traffic.' },
    { q: 'How can I travel from Hofuf to Al Khobar?', a: 'Book a private car from your Hofuf address to your Al Khobar destination. The drive is about 150–165 km, typically 1 h 45 min to 2 hours.' },
    { q: 'Do you provide airport transfers from Al Ahsa International Airport?', a: 'Yes. We can arrange pickups and drop-offs at Al-Ahsa International Airport (HOF). Share your flight number and times so the pickup can be planned.' },
    { q: 'Can I book transportation to King Fahd International Airport?', a: 'Yes. Dammam’s King Fahd International Airport (DMM) is about 170–180 km from central Hofuf, roughly 2 hours by road. Allow extra time before an international flight.' },
    { q: 'How much does a private transfer from Hofuf cost?', a: 'The final fare is confirmed according to the requested route, vehicle and travel requirements. You receive the price before you book.' },
    { q: 'Can I book a return transfer?', a: 'Yes. Tick "I also need a return trip" in the quote form and add the return date and time, or mention it on WhatsApp.' },
    { q: 'Are SUVs available for families?', a: 'A GMC Yukon XL or similar SUV seats up to 7 passengers with about 5 large bags, subject to availability on your date.' },
    { q: 'Can I request a vehicle for additional luggage?', a: 'Yes. Tell us how many suitcases you have and we suggest an SUV or van with enough space.' },
    { q: 'Do you provide local short-distance taxi rides?', a: 'No. Taxi Service KSA specializes in pre-booked intercity transportation and airport transfers, rather than ordinary local short-distance taxi hailing.' },
    { q: 'Can I book transportation to Riyadh?', a: 'Yes. Hofuf to Riyadh is about 325–345 km, usually 3 h 45 min to 4 h 15 min. A rest stop can be planned on the way.' },
    { q: 'Can you arrange a private transfer from Al Ahsa to Bahrain?', a: 'Cross-border arrangements are subject to vehicle availability, driver arrangements and passenger immigration eligibility. Ask for a quote with your travel date and passport details checked beforehand.' },
    { q: 'How far in advance should I book?', a: 'As early as you can, especially for airport transfers, early mornings, weekends and public holidays. Same-day requests are possible only when a vehicle is available.' },
    { q: 'Is transportation available late at night?', a: 'Booking inquiries can be submitted at any time. Actual vehicle availability must be confirmed.' },
    { q: 'How can I receive driver and vehicle details?', a: 'Once your booking is confirmed, driver and vehicle details can be shared before pickup where arranged, usually on WhatsApp.' },
];

const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
        {
            '@type': 'WebPage',
            '@id': `${PAGE_URL}#webpage`,
            url: PAGE_URL,
            name: TITLE,
            description: DESCRIPTION,
            isPartOf: { '@id': 'https://taxiserviceksa.com/#website' },
            breadcrumb: { '@id': `${PAGE_URL}#breadcrumb` },
        },
        {
            '@type': 'BreadcrumbList',
            '@id': `${PAGE_URL}#breadcrumb`,
            itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://taxiserviceksa.com/' },
                { '@type': 'ListItem', position: 2, name: 'Locations', item: 'https://taxiserviceksa.com/locations/' },
                { '@type': 'ListItem', position: 3, name: 'Hofuf', item: PAGE_URL },
            ],
        },
        {
            '@type': 'Organization',
            '@id': 'https://taxiserviceksa.com/#organization',
            name: 'Taxi Service KSA',
            url: 'https://taxiserviceksa.com/',
            telephone: '+966575806733',
            email: 'info@taxiserviceksa.com',
        },
        {
            '@type': 'TaxiService',
            '@id': `${PAGE_URL}#service`,
            name: 'Private transfers from Hofuf',
            url: PAGE_URL,
            serviceType: 'Pre-booked private transfer',
            description: 'Pre-booked private airport and intercity transfers from Hofuf and Al Ahsa to Dammam, Al Khobar, Dhahran, Jubail, Riyadh and Bahrain.',
            provider: { '@id': 'https://taxiserviceksa.com/#organization' },
            areaServed: [
                { '@type': 'City', name: 'Hofuf' },
                { '@type': 'City', name: 'Al-Mubarraz' },
                { '@type': 'AdministrativeArea', name: 'Al Ahsa' },
            ],
        },
        {
            '@type': 'FAQPage',
            '@id': `${PAGE_URL}#faq`,
            mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
        },
    ],
};

const GOLD = 'text-[#b8892e]';
const link = 'font-semibold text-[#8a6620] underline decoration-[#b8892e]/40 underline-offset-2 hover:decoration-[#b8892e]';

export default function HofufLocationPage() {
    return (
        <div className="bahrain-page bg-[#f7f6f2]">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

            {/* ================= HERO + QUOTE FORM ================= */}
            <section className="relative isolate overflow-hidden bg-[#0a1a3a]">
                <svg className="absolute inset-0 -z-10 w-full h-full" viewBox="0 0 1440 860" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                    {/* Hofuf with lines out to the cities it connects to */}
                    {[[1180, 250], [1290, 330], [1260, 210], [1150, 120], [820, 420], [1360, 300]].map(([x, y], i) => (
                        <path key={i} d={`M1040 560 L ${x} ${y}`} stroke="#b8892e" strokeOpacity="0.28" strokeWidth="1.5" strokeDasharray="4 8" />
                    ))}
                    <circle cx="1040" cy="560" r="7" fill="#b8892e" />
                    <circle cx="1040" cy="560" r="22" fill="none" stroke="#b8892e" strokeOpacity="0.35" />
                </svg>
                <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0a1a3a] via-[#0a1a3a]/92 to-[#0a1a3a]/40" aria-hidden="true" />

                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-20 grid grid-cols-1 lg:grid-cols-[1fr_0.95fr] gap-6 lg:gap-10 items-center">
                    <div className="text-white">
                        <p className={`text-xs font-bold uppercase tracking-[0.18em] ${GOLD} mb-4`}>Private transportation in Al Ahsa</p>
                        <h1 className="text-4xl sm:text-5xl lg:text-[3.3rem] font-extrabold leading-[1.07] tracking-tight mb-5">Private Taxi &amp; Intercity Transfers in Hofuf, Al Ahsa</h1>
                        <p className="text-base sm:text-lg text-white/85 leading-relaxed mb-6 max-w-xl">
                            Arrange a private car from Hofuf and the wider Al Ahsa region for airport pickups, business travel and long-distance journeys across Saudi Arabia. Choose a suitable vehicle, share your travel details and receive a confirmed quote before booking.
                        </p>
                        <ul className="grid grid-cols-2 gap-x-4 gap-y-2 mb-7 max-w-lg text-sm font-semibold">
                            {['Private transportation', 'Airport transfers', 'Intercity journeys', 'Advance booking'].map((f) => (
                                <li key={f} className="flex items-center gap-2"><Check className={`w-4 h-4 ${GOLD} shrink-0`} aria-hidden="true" />{f}</li>
                            ))}
                        </ul>
                        <div className="flex flex-col sm:flex-row gap-3">
                            <Button asChild size="lg" className="group h-auto py-4 px-7 rounded-lg font-bold text-base bg-[#b8892e] text-[#0a1a3a] hover:bg-[#cfa148]">
                                <a href={QUOTE_HREF}>Get Your Transfer Quote <ArrowRight className="ml-2 w-5 h-5 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" /></a>
                            </Button>
                            <Button asChild size="lg" variant="outline" className="h-auto py-4 px-7 rounded-lg font-bold text-base bg-white/5 text-white border-white/40 hover:bg-white/15 hover:text-white">
                                <a href={WHATSAPP_HREF} target="_blank" rel="nofollow noopener noreferrer"><WhatsAppIcon className="w-5 h-5 mr-2 fill-current" /> Book via WhatsApp</a>
                            </Button>
                        </div>
                    </div>
                    <div id="quote" className="scroll-mt-32">
                        <RouteQuoteCard
                            title="Transfer from Hofuf"
                            cta="Get Your Transfer Quote"
                            fromPlaceholder="Hofuf address, hotel or airport"
                            toPlaceholder="Destination city, airport or address"
                            fromChips={['Hofuf', 'Al-Mubarraz', 'Al-Ahsa International Airport (HOF)', 'Hotel in Al Ahsa', 'Dammam', 'King Fahd International Airport (DMM)']}
                            toChips={['Dammam', 'Al Khobar', 'Dhahran', 'Jubail', 'Riyadh', 'Bahrain', 'King Fahd International Airport (DMM)']}
                            showFlight="auto"
                            returnNote="Return trip also needed - date and time to confirm."
                            buttonClass="bg-[#0a1a3a] hover:bg-black focus-visible:ring-[#b8892e]"
                        />
                    </div>
                </div>
            </section>

            {/* ================= SERVICE STRIP ================= */}
            <section aria-label="Service information" className="bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto py-6">
                    <dl className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                        {[
                            ['Service area', 'Hofuf & wider Al Ahsa'],
                            ['Service type', 'Pre-booked private transport'],
                            ['Airport', 'Al-Ahsa International (HOF)'],
                            ['Nearby major airport', 'King Fahd International (DMM)'],
                            ['Booking', 'Advance confirmation required'],
                        ].map(([k, v]) => (
                            <div key={k} className="border-l-2 border-[#b8892e] pl-3 py-1">
                                <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{k}</dt>
                                <dd className="text-sm font-bold text-[#0a1a3a] leading-snug mt-0.5">{v}</dd>
                            </div>
                        ))}
                    </dl>
                </div>
            </section>

            {/* ================= PRIVATE TRANSPORT IN HOFUF ================= */}
            <section aria-labelledby="overview" className="py-16 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-10 items-start">
                    <div className="text-slate-700 leading-relaxed space-y-4">
                        <h2 id="overview" className="text-3xl md:text-4xl font-bold text-[#0a1a3a] mb-2">Private Transportation in Hofuf and Al Ahsa</h2>
                        <p>
                            Hofuf is the main urban centre of the Al Ahsa governorate, with Al-Mubarraz directly to its north. Together they form one large built-up area surrounded by the date-palm farms of the Al Ahsa Oasis, and they are the starting point for most of our requests in the region.
                        </p>
                        <p>
                            We arrange pre-booked private cars for journeys out of the city: to an airport, a business meeting in Dammam or Al Khobar, a family visit in Riyadh, or across the causeway to Bahrain. You can be collected from an agreed location such as your home, hotel or office, and the car carries only your group.
                        </p>
                        <p>
                            This is not a street-hail or ride-hailing service. Every trip is booked in advance, the vehicle and fare are confirmed before you travel, and airport pickups are planned around your flight times and our confirmed availability.
                        </p>
                    </div>
                    <div className="rounded-xl bg-white border border-slate-200 p-6">
                        <h3 className="text-[#0a1a3a] mb-4">Pre-booked transfer vs local taxi</h3>
                        <ul className="space-y-3 text-sm text-slate-700">
                            {[
                                ['Booked ahead with a confirmed fare', 'Hailed or called for an immediate short ride'],
                                ['Private car for your group only', 'Usually a quick trip within the city'],
                                ['Vehicle chosen for passengers and bags', 'Whatever car is nearby'],
                                ['Best for airports and other cities', 'Best for short local hops'],
                            ].map(([a, b]) => (
                                <li key={a} className="grid grid-cols-2 gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                                    <span className="flex gap-2"><Check className={`w-4 h-4 ${GOLD} shrink-0 mt-0.5`} aria-hidden="true" />{a}</span>
                                    <span className="text-slate-500">{b}</span>
                                </li>
                            ))}
                        </ul>
                        <p className="text-xs text-slate-500 mt-4">We focus on the first column. For short rides inside Hofuf, a local taxi or ride-hailing app is the better choice.</p>
                    </div>
                </div>
            </section>

            {/* ================= AIRPORT TRANSFERS ================= */}
            <section aria-labelledby="airports" className="bg-white py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    <h2 id="airports" className="text-3xl md:text-4xl font-bold text-[#0a1a3a] mb-3">Private Airport Transfers from Hofuf and Al Ahsa</h2>
                    <p className="text-slate-700 max-w-3xl mb-10">Two airports serve travellers from the region: the local Al-Ahsa International Airport, and Dammam&apos;s much larger King Fahd International Airport for most international flights.</p>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <article className="rounded-xl border border-slate-200 p-7">
                            <div className="flex items-center gap-3 mb-4">
                                <PlaneLanding className={`w-7 h-7 ${GOLD}`} aria-hidden="true" />
                                <div>
                                    <h3 className="text-[#0a1a3a]">Al-Ahsa International Airport (HOF)</h3>
                                    <p className="text-sm text-slate-500">About 15–25 km from central Hofuf, roughly 20–30 minutes</p>
                                </div>
                            </div>
                            <div className="space-y-3 text-slate-700 leading-relaxed text-sm">
                                <p>For arrivals, send your flight number, the scheduled landing time and the number of passengers and suitcases. The pickup is set for your landing time and confirmed with the driver&apos;s details before the day.</p>
                                <p>For departures, tell us your flight time and we suggest a pickup time with enough margin for check-in. Drop-offs and pickups can be arranged to and from agreed addresses in Hofuf, Al-Mubarraz and the surrounding area.</p>
                                <p className="text-slate-500">HOF mainly handles domestic routes with a smaller number of international flights, so check your airline before you book.</p>
                            </div>
                            <QuotePrefillButton from="Al-Ahsa International Airport (HOF)" to="" label="Quote an HOF airport transfer" className="mt-5 text-sm text-[#8a6620]" />
                        </article>
                        <article className="rounded-xl border border-slate-200 p-7">
                            <div className="flex items-center gap-3 mb-4">
                                <Plane className={`w-7 h-7 ${GOLD}`} aria-hidden="true" />
                                <div>
                                    <h3 className="text-[#0a1a3a]">King Fahd International Airport (DMM)</h3>
                                    <p className="text-sm text-slate-500">About 170–180 km from central Hofuf, roughly 2 hours</p>
                                </div>
                            </div>
                            <div className="space-y-3 text-slate-700 leading-relaxed text-sm">
                                <p>Many international and long-haul flights from the Eastern Province leave from Dammam, so a road transfer between Hofuf and DMM is one of our most practical bookings for travellers from Al Ahsa.</p>
                                <p>For a departure, plan the pickup around the airline&apos;s check-in time plus the two-hour drive and a buffer for traffic. For an arrival, share your flight details and we schedule the pickup accordingly. Families with several suitcases usually need an SUV or van; tell us the bag count when you ask for a quote.</p>
                                <p className="text-slate-500">More about Dammam airport pickups: <Link href="/dammam-airport-taxi/" className={link}>Dammam Airport transfers</Link>.</p>
                            </div>
                            <QuotePrefillButton from="Hofuf" to="King Fahd International Airport (DMM)" label="Quote Hofuf to DMM" className="mt-5 text-sm text-[#8a6620]" />
                        </article>
                    </div>
                    <p className="text-sm text-slate-600 mt-6 flex gap-2"><Clock className={`w-4 h-4 mt-0.5 shrink-0 ${GOLD}`} aria-hidden="true" />Driving times are estimates for normal traffic and depend on your exact address, the time of day and road conditions.</p>
                </div>
            </section>

            {/* ================= INTERCITY ROUTES ================= */}
            <section aria-labelledby="routes" className="py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    <h2 id="routes" className="text-3xl md:text-4xl font-bold text-[#0a1a3a] mb-3">Popular Private Transfers from Hofuf to Major Saudi Cities</h2>
                    <p className="text-slate-700 max-w-3xl mb-8">Distances are by road from central Hofuf; times are normal-traffic driving estimates without stops.</p>
                    <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {ROUTES.map((r) => (
                            <li key={r.to} className="flex flex-col rounded-xl bg-white border border-slate-200 p-6">
                                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Hofuf <span aria-hidden="true">→</span><span className="sr-only">to</span> {r.to}</p>
                                <h3 className="text-[#0a1a3a] mt-1 mb-3">Hofuf to {r.to}</h3>
                                <dl className="grid grid-cols-2 gap-2 text-sm mb-3">
                                    <div><dt className="text-slate-500 text-xs">Distance</dt><dd className="font-semibold text-[#0a1a3a]">{r.km}</dd></div>
                                    <div><dt className="text-slate-500 text-xs">Driving time</dt><dd className="font-semibold text-[#0a1a3a]">{r.time}</dd></div>
                                    <div className="col-span-2"><dt className="text-slate-500 text-xs">Suitable vehicles</dt><dd className="font-semibold text-[#0a1a3a]">{r.vehicles}</dd></div>
                                </dl>
                                <p className="text-sm text-slate-600 leading-relaxed flex-1">{r.text} <Link href={r.link.href} className={link}>{r.link.label}</Link></p>
                                <QuotePrefillButton from="Hofuf" to={r.field} label="Get quote" className="mt-4 self-start text-sm text-[#8a6620]" />
                            </li>
                        ))}
                        <li className="flex flex-col rounded-xl bg-[#0a1a3a] text-white p-6">
                            <RouteIcon className={`w-6 h-6 ${GOLD} mb-3`} aria-hidden="true" />
                            <h3 className="mb-2">Other destinations</h3>
                            <p className="text-sm text-white/75 leading-relaxed flex-1">Need another Saudi city? Type it in the form and we confirm whether the journey can be arranged and what it costs. See all <Link href="/routes/" className="font-semibold text-[#e0b867] underline underline-offset-2">intercity routes</Link>.</p>
                            <QuotePrefillButton from="Hofuf" to="" label="Request a route" className="mt-4 self-start text-sm text-[#e0b867]" />
                        </li>
                    </ul>
                </div>
            </section>

            {/* ================= PRICES ================= */}
            <section aria-labelledby="prices" className="bg-white py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    <h2 id="prices" className="text-3xl md:text-4xl font-bold text-[#0a1a3a] mb-4">Private Taxi Prices from Hofuf</h2>
                    <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-8">
                        <div className="text-slate-700 leading-relaxed space-y-4">
                            <p>Every transfer is priced for the whole vehicle, not per passenger. The fare depends on:</p>
                            <ul className="grid grid-cols-2 gap-2 text-sm">
                                {['Destination', 'Travel distance', 'Vehicle type', 'Passenger count', 'Luggage', 'Travel date and time', 'Return trip', 'Special requirements'].map((i) => (
                                    <li key={i} className="flex gap-2"><Check className={`w-4 h-4 ${GOLD} shrink-0 mt-0.5`} aria-hidden="true" />{i}</li>
                                ))}
                            </ul>
                            <p>Send your trip details and we reply with a fixed quote. The quote states clearly whether tolls, VAT, waiting time and any extra stops are included, so you know the full amount before you confirm.</p>
                        </div>
                        <div className="overflow-x-auto rounded-xl border border-slate-200">
                            <table className="w-full min-w-[420px] text-left text-sm">
                                <caption className="sr-only">Vehicle categories for transfers from Hofuf</caption>
                                <thead className="bg-[#0a1a3a] text-white">
                                    <tr>
                                        <th scope="col" className="px-4 py-3 font-semibold">Vehicle</th>
                                        <th scope="col" className="px-4 py-3 font-semibold">Seats / bags</th>
                                        <th scope="col" className="px-4 py-3 font-semibold">Price</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {VEHICLES.map((v) => (
                                        <tr key={v.name}>
                                            <th scope="row" className="px-4 py-3 font-semibold text-[#0a1a3a]">{v.name}<span className="block text-xs font-normal text-slate-500">{v.type}</span></th>
                                            <td className="px-4 py-3 text-slate-700">{v.pax} / {v.bags}</td>
                                            <td className="px-4 py-3"><a href={QUOTE_HREF} className={link}>Request your fixed quote</a></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </section>

            {/* ================= VEHICLES ================= */}
            <section aria-labelledby="vehicles" className="py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    <h2 id="vehicles" className="text-3xl md:text-4xl font-bold text-[#0a1a3a] mb-3">Choose a Suitable Private Vehicle</h2>
                    <p className="text-slate-700 max-w-3xl mb-8">Vehicles are arranged for each booking and confirmed with your quote; not every model is available on every date. See the <Link href="/fleet/" className={link}>full fleet</Link>.</p>
                    <ul className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 -mx-4 px-4 lg:mx-0 lg:px-0 lg:grid lg:grid-cols-5 lg:overflow-visible" aria-label="Vehicles">
                        {VEHICLES.map((v) => (
                            <li key={v.name} className="snap-start shrink-0 w-64 lg:w-auto flex flex-col rounded-xl overflow-hidden bg-white border border-slate-200">
                                <div className="relative aspect-[4/3] bg-slate-100">
                                    <Image src={v.img} alt={`${v.name} for private transfers from Hofuf`} fill sizes="(min-width: 1024px) 20vw, 256px" className="object-cover" />
                                </div>
                                <div className="p-4 flex flex-col flex-1">
                                    <p className="text-xs font-bold uppercase tracking-wider text-[#8a6620]">{v.type}</p>
                                    <h3 className="text-[#0a1a3a] text-base mt-0.5">{v.name}</h3>
                                    <p className="text-xs text-slate-500 mt-1">Up to {v.pax} passengers · about {v.bags} large bags</p>
                                    <p className="text-sm text-slate-600 mt-2 flex-1">{v.use}</p>
                                    <div className="flex items-center gap-3 mt-4">
                                        <a href={QUOTE_HREF} className="text-sm font-bold text-[#0a1a3a] hover:underline">Quote</a>
                                        <a href={wa(`Hello, I would like a quote for a ${v.name} from Hofuf. Destination, date, passengers and bags: `)} target="_blank" rel="nofollow noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-bold text-emerald-700 hover:underline" aria-label={`WhatsApp about the ${v.name}`}><WhatsAppIcon className="w-4 h-4 fill-current" /> WhatsApp</a>
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            {/* ================= WHY US ================= */}
            <section aria-labelledby="why" className="bg-white py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[0.85fr_1.15fr] gap-10 items-start">
                    <div>
                        <h2 id="why" className="text-3xl md:text-4xl font-bold text-[#0a1a3a] mb-4">Why Arrange Your Hofuf Transfer with Taxi Service KSA?</h2>
                        <p className="text-slate-700 leading-relaxed">We coordinate private transfers through independent drivers and operating partners, and we handle the planning: the right vehicle, a pickup time that fits your flight or meeting, and a fare you agree before the trip.</p>
                    </div>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6">
                        {[
                            [Car, 'Private, not shared', 'The car carries your group only, with no stops for other passengers.'],
                            [CalendarCheck, 'Planned in advance', 'Pickup times are agreed before the day, not dispatched on the spot.'],
                            [MapPin, 'Door-to-door', 'Collected from your agreed address and dropped at your destination.'],
                            [Plane, 'Airport coordination', 'Pickups planned around your flight details at HOF or DMM.'],
                            [Users, 'Right-sized vehicle', 'Chosen for your passenger count and suitcases.'],
                            [Receipt, 'Fare confirmed first', 'You see the price and what it includes before you book.'],
                            [MessageCircle, 'WhatsApp assistance', 'Ask questions and confirm details in one chat.'],
                            [RouteIcon, 'Intercity planning', 'Long drives planned with sensible timing and rest stops.'],
                        ].map(([Icon, t, d]) => {
                            const I = Icon as typeof Car;
                            return (
                                <div key={t as string} className="flex gap-3">
                                    <I className={`w-5 h-5 ${GOLD} shrink-0 mt-0.5`} aria-hidden="true" />
                                    <div>
                                        <dt className="font-bold text-[#0a1a3a]">{t as string}</dt>
                                        <dd className="text-sm text-slate-600 mt-0.5">{d as string}</dd>
                                    </div>
                                </div>
                            );
                        })}
                    </dl>
                </div>
            </section>

            {/* ================= PICKUP LOCATIONS ================= */}
            <section aria-labelledby="pickups" className="py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    <h2 id="pickups" className="text-3xl md:text-4xl font-bold text-[#0a1a3a] mb-8">Pickup Locations Across Hofuf and Al Ahsa</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-7 text-slate-700">
                        {[
                            ['Hofuf', 'Homes, hotels and offices across the city, including the older central districts. Narrow streets in some areas are easier with a nearby landmark or map pin.'],
                            ['Al-Mubarraz', <>The neighbouring city to the north, with its own residential districts and businesses. Pickups here are arranged the same way as in Hofuf; see <Link key="m" href="/locations/al-mubarraz/" className={link}>Al-Mubarraz</Link>.</>],
                            ['Al-Ahsa International Airport', 'Arrival and departure transfers planned around your flight number and times.'],
                            ['Hotels', 'Pickup at the hotel entrance or lobby at an agreed time. Share the hotel name and the name the room is booked under.'],
                            ['Business and office locations', 'Company offices and work sites in the region, including early-morning departures for meetings in Dammam or Al Khobar.'],
                            ['Residential addresses', 'Agreed pickup points at homes and villas. Farm and village locations around the oasis need an exact map pin.'],
                        ].map(([t, d]) => (
                            <div key={t as string} className="border-t-2 border-[#b8892e]/60 pt-4">
                                <h3 className="text-[#0a1a3a] mb-2">{t}</h3>
                                <p className="text-sm leading-relaxed">{d}</p>
                            </div>
                        ))}
                    </div>
                    <p className="text-sm text-slate-600 mt-8 flex gap-2"><Info className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />Please provide the exact pickup address or a map link. Availability is confirmed for each address and time when we send your quote.</p>
                </div>
            </section>

            {/* ================= REGIONAL CONTEXT ================= */}
            <section aria-labelledby="region" className="bg-white py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-10 items-start">
                    <div className="text-slate-700 leading-relaxed space-y-4">
                        <h2 id="region" className="text-3xl md:text-4xl font-bold text-[#0a1a3a] mb-2">Getting Around Al Ahsa: Travel Context</h2>
                        <p>
                            Al Ahsa is the largest governorate in Saudi Arabia&apos;s Eastern Province and lies inland, roughly 150 km south-west of the Gulf coast cities. Its centre is the Al Ahsa Oasis, a UNESCO World Heritage Site and one of the largest palm oases in the world, with Hofuf and Al-Mubarraz at its heart and villages spread among the farms.
                        </p>
                        <p>
                            Because the region sits between Riyadh and the coast, most long journeys head either north towards Dammam, Al Khobar and Jubail, or west on the highway to the capital. Trips to Bahrain continue past Al Khobar to the King Fahd Causeway. For a broader picture of the governorate and its towns, see our <Link href="/locations/al-ahsa/" className={link}>Al Ahsa region page</Link>.
                        </p>
                        <p>
                            Visitors often come for the oasis landscape, Al Qaisariah Souq and the old Ibrahim Palace in Hofuf. If you are arriving for a visit, the practical question is usually how to get here from an airport or another city, which is where a pre-booked transfer helps.
                        </p>
                    </div>
                    <aside className="rounded-xl bg-[#f7f6f2] border border-slate-200 p-6 space-y-4">
                        <h3 className="text-[#0a1a3a]">Other ways in and out</h3>
                        <div className="flex gap-3 text-sm text-slate-700"><Train className={`w-5 h-5 ${GOLD} shrink-0`} aria-hidden="true" /><p><span className="font-semibold text-[#0a1a3a]">Hofuf railway station</span> is on the Riyadh–Dammam line. A private car can connect you between the station and your address, or replace the train when times do not fit.</p></div>
                        <div className="flex gap-3 text-sm text-slate-700"><PlaneLanding className={`w-5 h-5 ${GOLD} shrink-0`} aria-hidden="true" /><p><span className="font-semibold text-[#0a1a3a]">Al-Ahsa International Airport</span> lies just outside Hofuf and connects mainly to other Saudi cities.</p></div>
                        <div className="flex gap-3 text-sm text-slate-700"><RouteIcon className={`w-5 h-5 ${GOLD} shrink-0`} aria-hidden="true" /><p><span className="font-semibold text-[#0a1a3a]">Highways</span> link Hofuf north to the Dammam area and west to Riyadh, the routes most of our transfers use.</p></div>
                    </aside>
                </div>
            </section>

            {/* ================= FAQ ================= */}
            <section aria-labelledby="faq" className="py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-3xl mx-auto">
                    <h2 id="faq" className="text-3xl md:text-4xl font-bold text-[#0a1a3a] mb-8">Frequently Asked Questions About Private Transfers in Hofuf</h2>
                    <Accordion type="single" collapsible className="w-full rounded-xl border border-slate-200 bg-white px-5">
                        {faqs.map((f, i) => (
                            <AccordionItem key={f.q} value={`faq-${i}`} className="last:border-0">
                                <AccordionTrigger className="text-left text-base font-semibold text-[#0a1a3a] hover:no-underline">{f.q}</AccordionTrigger>
                                <AccordionContent className="text-slate-600 leading-relaxed">{f.a}</AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                    <p className="text-sm text-slate-600 mt-6">
                        Also nearby: <Link href="/locations/dammam/" className={link}>Dammam</Link>, <Link href="/locations/al-khobar/" className={link}>Al Khobar</Link>, <Link href="/routes/dammam-bahrain/" className={link}>Dammam to Bahrain</Link>. Questions first? <Link href="/contact/" className={link}>Contact us</Link>.
                    </p>
                </div>
            </section>

            {/* ================= FINAL CTA ================= */}
            <section className="relative isolate overflow-hidden py-24 px-4 sm:px-6 lg:px-8 bg-[#0a1a3a]">
                <div className="max-w-3xl mx-auto text-center text-white">
                    <h2 className="text-3xl md:text-5xl font-extrabold mb-5">Arrange Your Private Transfer from Hofuf</h2>
                    <p className="text-lg text-white/80 mb-3">Whether you need an airport pickup, a business transfer or a long-distance journey from Al Ahsa to another Saudi city, Taxi Service KSA can help coordinate a suitable private transportation arrangement.</p>
                    <p className="text-base text-white/70 mb-10">Share your pickup location, destination, travel date, passenger count and luggage details to receive a confirmed quote.</p>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                        <Button asChild size="lg" className="h-auto py-4 px-7 rounded-lg font-bold bg-[#b8892e] text-[#0a1a3a] hover:bg-[#cfa148]">
                            <a href={QUOTE_HREF}>Get Your Quote</a>
                        </Button>
                        <Button asChild size="lg" variant="outline" className="h-auto py-4 px-7 rounded-lg font-bold bg-white/5 text-white border-white/40 hover:bg-white/15 hover:text-white">
                            <a href={WHATSAPP_HREF} target="_blank" rel="nofollow noopener noreferrer"><WhatsAppIcon className="w-5 h-5 mr-2 fill-current" /> Book via WhatsApp</a>
                        </Button>
                    </div>
                </div>
            </section>
        </div>
    );
}
