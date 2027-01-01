import { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Check, X, FileText, ShieldAlert, Info, Clock, MapPin, Route as RouteIcon, Car, CalendarCheck, Users, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import RouteQuoteCard from '@/components/routes/RouteQuoteCard';
import BahrainFleet from '@/components/bahrain/BahrainFleet';
import BahrainDestinationGrid, { type BahrainDestination } from '@/components/bahrain/BahrainDestinationGrid';

const PAGE_URL = 'https://taxiserviceksa.com/routes/khobar-bahrain/';
const QUOTE_HREF = '/booking/?from=Al+Khobar&to=Bahrain';
const WHATSAPP_HREF = `https://wa.me/966575806733?text=${encodeURIComponent('Hello, I would like a quote for a private car from Al Khobar to Bahrain. Pickup address, Bahrain destination, date, time, passengers and bags: ')}`;

const TITLE = 'Al Khobar to Bahrain Taxi | Private Transfers';
const DESCRIPTION = 'Book a private Al Khobar to Bahrain taxi with professional drivers. Door-to-door transfers via King Fahd Causeway to Manama, hotels and Bahrain Airport. Get a quote.';

export const metadata: Metadata = {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    alternates: { canonical: PAGE_URL },
    robots: { index: true, follow: true },
    openGraph: {
        title: 'Al Khobar to Bahrain Taxi – Private Door-to-Door Transfers',
        description: 'Private car from Al Khobar to Manama, Bahrain Airport and destinations across Bahrain via the King Fahd Causeway.',
        url: PAGE_URL,
        siteName: 'Taxi Service KSA',
        type: 'website',
        images: [{ url: 'https://taxiserviceksa.com/og-image.jpg', width: 1200, height: 630, alt: 'Private taxi from Al Khobar to Bahrain via the King Fahd Causeway' }],
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Al Khobar to Bahrain Taxi – Private Transfers',
        description: 'Door-to-door private transfers from Al Khobar to Bahrain via the King Fahd Causeway.',
        images: ['https://taxiserviceksa.com/og-image.jpg'],
    },
};

// One method for every figure: central Al Khobar to central Manama, road only.
// Border processing is separate and varies.
const DISTANCE = 'About 50–65 km';
const DRIVING = 'About 45 min – 1 hour';
const TOTAL = 'Around 1–2 hours';

const FEATURES = ['100% private transfers', 'Professional chauffeur', 'Door-to-door pickup', 'Advance booking available'];

const ROUTE_STEPS = [
    { t: 'Al Khobar pickup', d: 'Your home, hotel, office or compound.' },
    { t: 'Causeway approach', d: 'A short drive west from most of the city.' },
    { t: 'King Fahd Causeway', d: 'About 25 km of bridges and embankments.' },
    { t: 'Border island', d: 'Saudi exit, then Bahrain entry procedures.' },
    { t: 'Your Bahrain address', d: 'Manama, the airport or another destination.' },
];

const VEHICLES = [
    { name: 'Toyota Camry', type: 'Standard sedan', pax: '4', bags: '2', best: 'Individuals, couples and business trips with light luggage' },
    { name: 'Toyota Veloz', type: 'Family MPV', pax: '7', bags: '4', best: 'Families and small groups' },
    { name: 'GMC Yukon XL / Denali', type: 'Executive SUV', pax: '7', bags: '5', best: 'Executives, families and passengers with more luggage' },
    { name: 'Toyota Hiace', type: 'Large van', pax: '11', bags: '16', best: 'Groups, events and lots of luggage' },
];

const DESTINATIONS: BahrainDestination[] = [
    { name: 'Manama', to: 'Manama, Bahrain', text: 'The capital and the most requested drop-off: hotels, offices, the Diplomatic Area, Bab Al Bahrain and the souq.' },
    { name: 'Seef District', to: 'Seef District, Bahrain', text: 'Malls, waterfront hotels and offices along the north coast, convenient for shopping trips and business meetings.' },
    { name: 'Juffair', to: 'Juffair, Bahrain', text: 'Serviced apartments, hotels and restaurants. A common choice for longer stays and family visits.' },
    { name: 'Bahrain Bay', to: 'Bahrain Bay, Manama', text: 'The waterfront development beside central Manama, with upscale hotels and residences.' },
    { name: 'Muharraq', to: 'Muharraq, Bahrain', text: 'The island next to the airport, with older neighbourhoods, the Pearling Path and hotels near BAH.' },
    { name: 'Amwaj Islands', to: 'Amwaj Islands, Bahrain', text: 'Residential islands off Muharraq with beach hotels and villas. Share the exact building or villa number.' },
    { name: 'Riffa', to: 'Riffa, Bahrain', text: 'A largely residential city in the south-centre of the island, home to many families and the Riffa Fort.' },
    { name: 'Bahrain Airport (BAH)', to: 'Bahrain International Airport (BAH)', text: 'For flights out of Bahrain. Tell us your departure time so we can plan enough time for the border.' },
];

const faqs = [
    { q: 'How much does a taxi from Al Khobar to Bahrain cost?', a: 'The fare is per vehicle and depends on your exact pickup, Bahrain destination, vehicle, one-way or return, and any waiting. Send your trip details and we confirm a fixed price, and what it includes, before you book.' },
    { q: 'How far is Al Khobar from Manama?', a: `${DISTANCE} by road from central Al Khobar to central Manama, crossing the King Fahd Causeway. The exact distance depends on where you are picked up and dropped off.` },
    { q: 'How long does it take to travel from Khobar to Bahrain?', a: `${DRIVING} of driving under normal traffic, plus border processing. In total, allow ${TOTAL.toLowerCase()}; weekends, holidays and evenings can take longer at the border.` },
    { q: 'Is there a private taxi from Al Khobar to Manama?', a: 'Yes. We arrange a private car with a driver for your group only, from your Al Khobar address to your Manama hotel, office or home.' },
    { q: 'Do you provide door-to-door transfers?', a: 'Yes. The driver collects you from the address you give us and drops you at your confirmed Bahrain address.' },
    { q: 'Can I travel in the same vehicle across the causeway?', a: 'Yes. You stay in the same car and with the same driver from Al Khobar to your Bahrain destination, subject to border approval for passengers and the vehicle.' },
    { q: 'Are King Fahd Causeway toll charges included?', a: 'We confirm this in your quote. The quote states whether the causeway vehicle charges are included, so there are no surprises on the day.' },
    { q: 'Can I book a return taxi from Bahrain to Al Khobar?', a: 'Yes, on the same day or a later date. Tick "I also need a return trip" in the quote form and add your return time.' },
    { q: 'Can you pick me up from Dammam or Dhahran?', a: 'Yes. Dhahran is next to Al Khobar, and Dammam pickups, including King Fahd International Airport (DMM), can be arranged. Give the exact address when you request your quote.' },
    { q: 'Can you drop me at Bahrain International Airport?', a: 'Yes. Share your flight time and we plan the pickup with extra time for the border crossing.' },
    { q: 'What documents do I need to enter Bahrain from Saudi Arabia?', a: 'Each passenger needs valid travel documents for their nationality and residency status, plus a Bahrain visa where one is required. Check the official Bahrain eVisa site before you travel; immigration officers make the final decision.' },
    { q: 'Can families travel with children?', a: 'Yes. Tell us the children’s ages when you book. If you need child seats, mention it and we confirm what can be provided.' },
    { q: 'Are SUVs available for passengers with luggage?', a: 'Yes. A GMC Yukon XL or similar SUV carries up to 7 passengers with about 5 large bags. For more luggage, a van is the better choice. Availability is confirmed with your quote.' },
    { q: 'Can I book a transfer at night?', a: 'Yes, night pickups can be arranged on request. Booking ahead is best, as late-night vehicles are subject to availability.' },
    { q: 'How do I confirm my booking?', a: 'Request a quote through the form or WhatsApp. Once you accept the price we confirm the booking and share the details before pickup.' },
    { q: 'Do you offer shared taxis?', a: 'No. Taxi Service KSA arranges private transportation only. Shared taxi services are not offered.' },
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
                { '@type': 'ListItem', position: 2, name: 'Routes', item: 'https://taxiserviceksa.com/routes/' },
                { '@type': 'ListItem', position: 3, name: 'Al Khobar to Bahrain Taxi', item: PAGE_URL },
            ],
        },
        {
            '@type': 'TaxiService',
            '@id': `${PAGE_URL}#service`,
            name: 'Al Khobar to Bahrain private taxi',
            url: PAGE_URL,
            serviceType: 'Cross-border private transfer',
            description: 'Private door-to-door transfer from Al Khobar, Dhahran or Dammam to destinations in Bahrain via the King Fahd Causeway.',
            provider: {
                '@type': 'Organization',
                '@id': 'https://taxiserviceksa.com/#organization',
                name: 'Taxi Service KSA',
                url: 'https://taxiserviceksa.com/',
                telephone: '+966575806733',
                email: 'info@taxiserviceksa.com',
            },
            areaServed: [
                { '@type': 'City', name: 'Al Khobar' },
                { '@type': 'City', name: 'Dhahran' },
                { '@type': 'City', name: 'Dammam' },
                { '@type': 'Country', name: 'Bahrain' },
            ],
        },
        {
            '@type': 'FAQPage',
            '@id': `${PAGE_URL}#faq`,
            mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
        },
    ],
};

function Arrow() {
    return <ArrowRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />;
}
const link = 'font-semibold text-[#ce1126] hover:underline';
const ext = 'font-semibold text-[#ce1126] hover:underline inline-flex items-center gap-1';

export default function KhobarBahrainRoutePage() {
    return (
        <div className="bahrain-page bg-[#f5f6f9]">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

            {/* ================= HERO + QUOTE FORM ================= */}
            <section className="relative isolate overflow-hidden bg-[#0a1a3a]">
                <svg className="absolute inset-0 -z-10 w-full h-full" viewBox="0 0 1440 860" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                    <defs>
                        <linearGradient id="kb-sea" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0" stopColor="#0a1a3a" stopOpacity="0" />
                            <stop offset="1" stopColor="#15356e" stopOpacity="0.9" />
                        </linearGradient>
                    </defs>
                    <rect x="720" y="0" width="720" height="860" fill="url(#kb-sea)" />
                    <path d="M780 600 L 1260 520" stroke="#ffffff" strokeOpacity="0.15" strokeWidth="14" strokeLinecap="round" />
                    <path d="M780 600 L 1260 520" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="2" strokeDasharray="1" pathLength={1} className="route-draw" />
                    <rect x="1010" y="548" width="22" height="22" rx="4" fill="#ce1126" transform="rotate(-9 1021 559)" />
                </svg>
                <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0a1a3a] via-[#0a1a3a]/90 to-[#0a1a3a]/30" aria-hidden="true" />

                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-20 grid grid-cols-1 lg:grid-cols-[1fr_0.95fr] gap-6 lg:gap-10 items-center">
                    <div className="text-white animate-fade-in-up motion-reduce:animate-none motion-reduce:opacity-100">
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ff8a95] mb-4">Private cross-border transportation</p>
                        <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold leading-[1.06] tracking-tight mb-5">Al Khobar to Bahrain Taxi – Private Door-to-Door Transfers</h1>
                        <p className="text-base sm:text-lg text-white/85 leading-relaxed mb-6 max-w-xl">
                            Book a private car from Al Khobar to Manama and other destinations across Bahrain. Enjoy convenient pickup from your home, hotel, office or selected location, with a professional driver and direct transportation through the King Fahd Causeway, subject to border approval.
                        </p>
                        <ul className="grid grid-cols-2 gap-x-4 gap-y-2 mb-7 max-w-lg text-sm font-semibold">
                            {FEATURES.map((f) => (
                                <li key={f} className="flex items-center gap-2"><Check className="w-4 h-4 text-[#ff8a95] shrink-0" aria-hidden="true" />{f}</li>
                            ))}
                        </ul>
                        <div className="flex flex-col sm:flex-row gap-3">
                            <Button asChild size="lg" className="group h-auto py-4 px-7 rounded-xl font-bold text-base bg-white text-[#0a1a3a] hover:bg-slate-100">
                                <a href={QUOTE_HREF}>Get Your Taxi Quote <ArrowRight className="ml-2 w-5 h-5 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" /></a>
                            </Button>
                            <Button asChild size="lg" variant="outline" className="h-auto py-4 px-7 rounded-xl font-bold text-base bg-white/10 text-white border-white/40 hover:bg-white/20 hover:text-white">
                                <a href={WHATSAPP_HREF} target="_blank" rel="nofollow noopener noreferrer"><WhatsAppIcon className="w-5 h-5 mr-2 fill-current" /> Book via WhatsApp</a>
                            </Button>
                        </div>
                    </div>
                    <div id="quote" className="scroll-mt-32">
                        <RouteQuoteCard
                            title="Al Khobar → Bahrain"
                            cta="Get Your Taxi Quote"
                            fromPlaceholder="Al Khobar address, hotel or compound"
                            toPlaceholder="Bahrain hotel, airport or address"
                            fromChips={['Al Khobar City', 'Al Khobar hotel', 'Dhahran', 'Dammam', 'King Fahd International Airport (DMM)']}
                            toChips={['Manama, Bahrain', 'Seef District, Bahrain', 'Juffair, Bahrain', 'Muharraq, Bahrain', 'Bahrain International Airport (BAH)']}
                            showFlight="auto"
                            returnNote="Return trip Bahrain to Al Khobar also needed - date and time to confirm."
                            buttonClass="bg-[#0a1a3a] hover:bg-black focus-visible:ring-[#ce1126]"
                        />
                    </div>
                </div>
            </section>

            {/* ================= ROUTE SNAPSHOT ================= */}
            <section aria-label="Route information" className="bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto py-6">
                    <dl className="grid grid-cols-2 lg:grid-cols-6 gap-3">
                        {[
                            ['Route', 'Al Khobar → Bahrain', 'Saudi Arabia to Bahrain'],
                            ['Main crossing', 'King Fahd Causeway', 'The road link between both countries'],
                            ['Distance', DISTANCE, 'Depends on pickup and destination'],
                            ['Journey', TOTAL, 'Normal conditions, including the border'],
                            ['Service', 'Private', 'Door-to-door, your group only'],
                            ['Availability', 'Advance booking', 'Subject to vehicle and driver availability'],
                        ].map(([k, v, d]) => (
                            <div key={k} className="rounded-xl bg-[#f5f6f9] px-4 py-3">
                                <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{k}</dt>
                                <dd className="text-base font-bold text-[#0a1a3a] leading-snug">{v}</dd>
                                <dd className="text-xs text-slate-500 mt-0.5">{d}</dd>
                            </div>
                        ))}
                    </dl>
                    <p className="text-sm text-[#0a1a3a] mt-4 flex gap-2"><Clock className="w-4 h-4 mt-0.5 shrink-0 text-[#ce1126]" aria-hidden="true" />Journey times are estimates, not guarantees. Border queues change with the day, the time and public holidays.</p>
                </div>
            </section>

            {/* ================= PRICES ================= */}
            <section aria-labelledby="prices" className="py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    <h2 id="prices" className="text-3xl md:text-4xl font-bold text-[#0a1a3a] mb-4">Al Khobar to Bahrain Taxi Prices</h2>
                    <p className="text-slate-700 max-w-3xl mb-8">
                        Your transfer price depends on the pickup location, destination, vehicle category, passenger count and travel requirements. Contact our team for a confirmed fixed quote before booking. Prices are per vehicle, not per passenger.
                    </p>
                    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                        <table className="w-full min-w-[620px] text-left text-sm">
                            <caption className="sr-only">Vehicle options for Al Khobar to Bahrain transfers</caption>
                            <thead className="bg-[#0a1a3a] text-white">
                                <tr>
                                    <th scope="col" className="px-5 py-3.5 font-semibold">Vehicle</th>
                                    <th scope="col" className="px-5 py-3.5 font-semibold">Passengers</th>
                                    <th scope="col" className="px-5 py-3.5 font-semibold">Large bags</th>
                                    <th scope="col" className="px-5 py-3.5 font-semibold">Best for</th>
                                    <th scope="col" className="px-5 py-3.5 font-semibold">Price</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {VEHICLES.map((v) => (
                                    <tr key={v.name}>
                                        <th scope="row" className="px-5 py-4 font-semibold text-[#0a1a3a]">{v.name}<span className="block text-xs font-normal text-slate-500">{v.type}</span></th>
                                        <td className="px-5 py-4 text-slate-700">Up to {v.pax}</td>
                                        <td className="px-5 py-4 text-slate-700">About {v.bags}</td>
                                        <td className="px-5 py-4 text-slate-600">{v.best}</td>
                                        <td className="px-5 py-4"><a href={QUOTE_HREF} className={link}>Get custom quote</a></td>
                                    </tr>
                                ))}
                                <tr>
                                    <th scope="row" className="px-5 py-4 font-semibold text-[#0a1a3a]">Hyundai Staria, Mercedes Sprinter or luxury cars<span className="block text-xs font-normal text-slate-500">On request</span></th>
                                    <td className="px-5 py-4 text-slate-700" colSpan={3}>Ask for these when you request your quote. We confirm whether one can be arranged for your date.</td>
                                    <td className="px-5 py-4"><a href={QUOTE_HREF} className={link}>Ask availability</a></td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
                        <div className="rounded-2xl bg-white border border-slate-200 p-6">
                            <h3 className="mb-3 text-[#0a1a3a]">Always included</h3>
                            <ul className="space-y-2 text-slate-700 text-sm">
                                {['The whole vehicle for your group', 'A professional driver', 'Pickup at your Al Khobar address', 'Drop-off at your confirmed Bahrain address'].map((i) => (
                                    <li key={i} className="flex gap-3"><Check className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />{i}</li>
                                ))}
                            </ul>
                        </div>
                        <div className="rounded-2xl bg-white border border-slate-200 p-6">
                            <h3 className="mb-3 text-[#0a1a3a]">Stated clearly in your quote</h3>
                            <ul className="space-y-2 text-slate-700 text-sm">
                                <li className="flex gap-3"><Info className="w-5 h-5 text-slate-500 shrink-0" aria-hidden="true" />Causeway vehicle charges, VAT (where it applies) and waiting time</li>
                                <li className="flex gap-3"><Info className="w-5 h-5 text-slate-500 shrink-0" aria-hidden="true" />Extra stops, extra luggage or changes after booking</li>
                                <li className="flex gap-3"><X className="w-5 h-5 text-[#ce1126] shrink-0" aria-hidden="true" />Not included: passenger visas and personal immigration fees</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>

            {/* ================= CAUSEWAY GUIDE ================= */}
            <section aria-labelledby="causeway" className="bg-white py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    <h2 id="causeway" className="text-3xl md:text-4xl font-bold text-[#0a1a3a] mb-4 max-w-3xl">Travel from Al Khobar to Bahrain via King Fahd Causeway</h2>
                    <ol className="grid grid-cols-1 sm:grid-cols-5 gap-3 my-8" aria-label="Route from Al Khobar to Bahrain">
                        {ROUTE_STEPS.map((s, i) => (
                            <li key={s.t} className="relative rounded-xl bg-[#f5f6f9] p-4">
                                <span className="text-xs font-black text-[#ce1126]">{String(i + 1).padStart(2, '0')}</span>
                                <p className="font-bold text-[#0a1a3a] mt-1">{s.t}</p>
                                <p className="text-xs text-slate-600 mt-1">{s.d}</p>
                            </li>
                        ))}
                    </ol>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-6 text-slate-700 leading-relaxed">
                        <div className="space-y-4">
                            <h3 className="text-[#0a1a3a]">The only road between Saudi Arabia and Bahrain</h3>
                            <p>
                                The King Fahd Causeway is a chain of bridges and embankments, about 25 km long, that links the Saudi coast near Al Khobar with the island of Bahrain. It opened in 1986 and is the only road connection between the two countries, so every car journey from the Eastern Province to Bahrain uses it.
                            </p>
                            <p>
                                Al Khobar is the closest large Saudi city to the causeway. From most neighbourhoods the approach road is only a short drive away, which is why the trip from Al Khobar is shorter than the same journey from <Link href="/routes/dammam-bahrain/" className={link}>Dammam to Bahrain</Link>.
                            </p>
                            <h3 className="text-[#0a1a3a] pt-2">How a private transfer works</h3>
                            <p>
                                Your driver collects you at the agreed time and address, drives to the causeway and stays with you and your luggage through both border points. After Bahrain entry, the journey continues to your destination, whether that is a Manama hotel, an office in Seef or Bahrain International Airport. You do not change cars or arrange anything on the Bahrain side.
                            </p>
                        </div>
                        <div className="space-y-4">
                            <h3 className="text-[#0a1a3a]">What to expect at the border</h3>
                            <p>
                                The border facilities sit on an artificial island in the middle of the causeway. Cars pass the Saudi exit point first and then Bahrain immigration and customs. Passengers usually stay in the vehicle while officers check passports, visas or ID cards, and some travellers may be asked to step out for additional checks.
                            </p>
                            <p>
                                The driver handles the vehicle side of the crossing. Each passenger is responsible for their own entry documents, and the immigration authorities decide who may enter.
                            </p>
                            <h3 className="text-[#0a1a3a] pt-2">Why journey times vary</h3>
                            <p>
                                The drive itself is {DRIVING.toLowerCase()}. What changes is the border. Thursday evenings, weekends and public holidays are usually the busiest, while weekday mornings tend to be quieter. Your exact pickup and drop-off also matter: Amwaj Islands or Riffa add more time than central Manama.
                            </p>
                            <p>
                                For a flight from Bahrain Airport, tell us your departure time and we will suggest a pickup time with a comfortable buffer. More detail is on our <Link href="/border-crossings/taxi-king-fahd-causeway-border-crossing/" className={link}>King Fahd Causeway crossing guide</Link>.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* ================= BOOKING STEPS ================= */}
            <section aria-labelledby="process" className="py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    <h2 id="process" className="text-3xl md:text-4xl font-bold text-[#0a1a3a] mb-8">How to Book Your Private Khobar to Bahrain Transfer</h2>
                    <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {[
                            ['Share your journey', 'Send your pickup address, destination, date, time, passengers and luggage.'],
                            ['Receive your quote', 'Our team checks availability and confirms the vehicle and total fare.'],
                            ['Confirm your booking', 'Approve the details and receive your booking confirmation.'],
                            ['Receive driver information', 'Driver and vehicle details can be shared before pickup, subject to operational arrangements.'],
                            ['Travel through the causeway', 'Your driver takes you towards Bahrain through the crossing, subject to immigration approval.'],
                            ['Arrive at your destination', 'Get dropped at your confirmed Bahrain address.'],
                        ].map(([t, d], i) => (
                            <li key={t} className="rounded-2xl bg-white border border-slate-200 p-6">
                                <span className="text-3xl font-black text-[#ce1126]/30" aria-hidden="true">0{i + 1}</span>
                                <h3 className="mt-2 mb-2 text-[#0a1a3a]">{t}</h3>
                                <p className="text-sm text-slate-600">{d}</p>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>

            {/* ================= DOCUMENTS ================= */}
            <section aria-labelledby="docs" className="bg-white py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-8 items-start">
                    <div>
                        <h2 id="docs" className="text-3xl md:text-4xl font-bold text-[#0a1a3a] mb-6">Documents and Travel Requirements for Bahrain</h2>
                        <div className="rounded-3xl border border-slate-200 bg-[#f5f6f9] p-6 md:p-7 text-slate-700 leading-relaxed space-y-4">
                            <p className="flex gap-3 font-semibold text-[#0a1a3a]"><FileText className="w-5 h-5 text-[#ce1126] shrink-0 mt-0.5" aria-hidden="true" />Every passenger must carry valid travel documents.</p>
                            <ul className="space-y-3">
                                {[
                                    'Whether a passport or a national ID card is accepted depends on your nationality and current immigration rules.',
                                    'Non-GCC citizens living in Saudi Arabia may need an appropriate Bahrain visa before travelling.',
                                    'Visa-on-arrival and eVisa eligibility differ by nationality and residency, so check your own case.',
                                    'Carry your Saudi residency documents (Iqama) if they apply to you.',
                                ].map((i) => (
                                    <li key={i} className="flex gap-3"><span className="mt-1.5 w-2 h-2 rounded-full bg-[#0a1a3a]/40 shrink-0" aria-hidden="true" />{i}</li>
                                ))}
                            </ul>
                            <p className="text-sm">
                                Check the official sources before you travel:{' '}
                                <a href="https://www.evisa.gov.bh/" target="_blank" rel="noopener noreferrer" className={ext}>Bahrain eVisa <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" /></a>{' '}and{' '}
                                <a href="https://www.bahrain.bh/" target="_blank" rel="noopener noreferrer" className={ext}>Bahrain National Portal <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" /></a>.
                            </p>
                        </div>
                    </div>
                    <aside className="rounded-3xl border-2 border-[#ce1126] bg-[#fff5f6] p-7 lg:mt-16">
                        <h3 className="mb-3 text-[#0a1a3a] flex items-center gap-2"><ShieldAlert className="w-5 h-5 text-[#ce1126]" aria-hidden="true" /> Entry is decided at the border</h3>
                        <p className="text-sm text-[#0a1a3a]/85 leading-relaxed">Booking a car does not guarantee entry to Bahrain. Immigration authorities make the final decision, so please confirm your eligibility before the day of travel.</p>
                    </aside>
                </div>
            </section>

            {/* ================= VEHICLES ================= */}
            <section aria-labelledby="fleet" className="py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    <h2 id="fleet" className="text-3xl md:text-4xl font-bold text-[#0a1a3a] mb-3">Choose the Right Vehicle for Your Bahrain Trip</h2>
                    <p className="text-slate-700 max-w-3xl mb-8">
                        Pick your group size and luggage to see a suitable vehicle. Every option is a private car with a driver; the exact vehicle is confirmed with your booking. See the <Link href="/fleet/" className={link}>full fleet</Link> for more models.
                    </p>
                    <BahrainFleet from="Al Khobar" />
                </div>
            </section>

            {/* ================= PICKUP LOCATIONS ================= */}
            <section aria-labelledby="pickups" className="bg-white py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    <h2 id="pickups" className="text-3xl md:text-4xl font-bold text-[#0a1a3a] mb-8">Pickup Locations Across the Eastern Province</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                        <div className="rounded-2xl border border-slate-200 p-6">
                            <MapPin className="w-6 h-6 text-[#ce1126] mb-3" aria-hidden="true" />
                            <h3 className="mb-2 text-[#0a1a3a]">Al Khobar</h3>
                            <p className="text-sm text-slate-600 leading-relaxed">Pickup from homes, hotels, offices, residential compounds and agreed meeting points, including the Corniche, Al Rakah and Al Thuqbah areas. Compound pickups need the gate name and any visitor-pass details. <Link href="/locations/al-khobar/" className={link}>Al Khobar transport</Link></p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 p-6">
                            <MapPin className="w-6 h-6 text-[#ce1126] mb-3" aria-hidden="true" />
                            <h3 className="mb-2 text-[#0a1a3a]">Dhahran</h3>
                            <p className="text-sm text-slate-600 leading-relaxed">Private pickups from selected residential, business and hotel locations. Some areas have restricted access, so tell us the exact gate and building when you request your quote. <Link href="/locations/dhahran/" className={link}>Dhahran transport</Link></p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 p-6">
                            <MapPin className="w-6 h-6 text-[#ce1126] mb-3" aria-hidden="true" />
                            <h3 className="mb-2 text-[#0a1a3a]">Dammam</h3>
                            <p className="text-sm text-slate-600 leading-relaxed">City pickups and transfers from <Link href="/dammam-airport-taxi/" className={link}>King Fahd International Airport (DMM)</Link>, subject to availability. Airport pickups need your flight number. For Dammam-based trips see <Link href="/routes/dammam-bahrain/" className={link}>Dammam to Bahrain</Link>.</p>
                        </div>
                    </div>
                    <p className="text-sm text-slate-600 mt-5 flex gap-2"><Info className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />Always give the full pickup address or a map pin so we can confirm the pickup point and timing.</p>
                </div>
            </section>

            {/* ================= DESTINATIONS ================= */}
            <section aria-labelledby="destinations" className="py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    <h2 id="destinations" className="text-3xl md:text-4xl font-bold text-[#0a1a3a] mb-3">Private Taxi Transfers to Popular Bahrain Destinations</h2>
                    <p className="text-slate-700 max-w-3xl mb-8">Choose a destination to add it to your quote, or type any other Bahrain address in the form.</p>
                    <BahrainDestinationGrid items={DESTINATIONS} />
                </div>
            </section>

            {/* ================= WHY US ================= */}
            <section aria-labelledby="why" className="bg-white py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] gap-10 items-start">
                    <div>
                        <h2 id="why" className="text-3xl md:text-4xl font-bold text-[#0a1a3a] mb-4">Why Book Your Al Khobar to Bahrain Taxi with Taxi Service KSA?</h2>
                        <p className="text-slate-700 leading-relaxed">
                            We arrange private cross-border transfers from the Eastern Province with a clear, confirmed fare before you travel. You deal with one team on WhatsApp from the first question to drop-off.
                        </p>
                    </div>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {[
                            [Car, 'Private transportation only', 'No shared taxis and no other passengers.'],
                            [MapPin, 'Door-to-door', 'Pickup at your address, drop-off at your destination.'],
                            [CalendarCheck, 'Advance booking', 'Plan ahead for flights, meetings and family trips.'],
                            [Users, 'Options for every group', 'From a sedan for two to a van for eleven.'],
                            [ShieldAlert, 'Clear fare before travel', 'What the price includes is stated in your quote.'],
                            [RouteIcon, 'Cross-border coordination', 'Timing planned around the causeway and your plans.'],
                        ].map(([Icon, t, d]) => {
                            const I = Icon as typeof Car;
                            return (
                                <li key={t as string} className="flex gap-3 rounded-xl bg-[#f5f6f9] p-4">
                                    <I className="w-5 h-5 text-[#ce1126] shrink-0 mt-0.5" aria-hidden="true" />
                                    <span><span className="block font-bold text-[#0a1a3a]">{t as string}</span><span className="text-sm text-slate-600">{d as string}</span></span>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            </section>

            {/* ================= FAQ ================= */}
            <section aria-labelledby="faq" className="py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-3xl mx-auto">
                    <h2 id="faq" className="text-3xl md:text-4xl font-bold text-[#0a1a3a] mb-8">Frequently Asked Questions – Al Khobar to Bahrain Taxi</h2>
                    <Accordion type="single" collapsible className="w-full rounded-2xl border border-slate-200 bg-white px-5">
                        {faqs.map((f, i) => (
                            <AccordionItem key={f.q} value={`faq-${i}`} className="last:border-0">
                                <AccordionTrigger className="text-left text-base font-semibold text-[#0a1a3a] hover:no-underline">{f.q}</AccordionTrigger>
                                <AccordionContent className="text-slate-600 leading-relaxed">{f.a}</AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                </div>
            </section>

            {/* ================= RELATED ROUTES ================= */}
            <section aria-labelledby="related" className="bg-white py-16 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] gap-6">
                    <Link href="/routes/bahrain-dammam/" className="group rounded-3xl bg-[#0a1a3a] text-white p-8 flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce1126]">
                        <span className="text-sm font-semibold text-[#ff8a95] mb-2">Coming back from Bahrain?</span>
                        <span className="text-2xl font-bold flex items-center gap-3">Bahrain to the Eastern Province <Arrow /></span>
                    </Link>
                    <div>
                        <h2 id="related" className="text-xl font-bold text-[#0a1a3a] mb-4">Related routes</h2>
                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {[
                                ['Dammam to Bahrain transfer', '/routes/dammam-bahrain/'],
                                ['Riyadh to Bahrain by car', '/routes/riyadh-bahrain/'],
                                ['DMM Airport to Bahrain Airport', '/routes/dammam-airport-to-bahrain-airport-taxi/'],
                                ['DMM Airport to Manama', '/routes/dammam-airport-to-manama-taxi/'],
                                ['Al Khobar to Dammam Airport', '/routes/khobar-to-dammam-airport/'],
                                ['All intercity routes', '/routes/'],
                            ].map(([l, h]) => (
                                <li key={h}><Link href={h} className="group flex items-center justify-between gap-2 rounded-xl bg-[#f5f6f9] border border-slate-200 px-4 py-3.5 text-sm font-semibold text-[#0a1a3a] hover:border-[#0a1a3a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ce1126]">{l} <Arrow /></Link></li>
                            ))}
                        </ul>
                        <p className="text-sm text-slate-600 mt-4">
                            Questions first? <Link href="/contact/" className={link}>Contact our team</Link> or message us on WhatsApp.
                        </p>
                    </div>
                </div>
            </section>

            {/* ================= FINAL CTA ================= */}
            <section className="relative isolate overflow-hidden py-24 px-4 sm:px-6 lg:px-8 bg-[#0a1a3a]">
                <svg className="absolute inset-0 -z-10 w-full h-full" viewBox="0 0 1440 500" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M0 360 L 1440 250" stroke="#ffffff" strokeOpacity="0.15" strokeWidth="10" />
                    <path d="M0 360 L 1440 250" stroke="#ce1126" strokeOpacity="0.5" strokeWidth="2" strokeDasharray="6 12" />
                </svg>
                <div className="max-w-3xl mx-auto text-center text-white">
                    <h2 className="text-3xl md:text-5xl font-extrabold mb-5">Ready to Travel from Al Khobar to Bahrain?</h2>
                    <p className="text-lg text-white/80 mb-3">Arrange a private transfer to Manama, Bahrain Airport, or another destination across Bahrain.</p>
                    <p className="text-base text-white/70 mb-10">Share your pickup location, travel date, passengers and preferred vehicle to receive a confirmed quote.</p>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                        <Button asChild size="lg" className="h-auto py-4 px-7 rounded-xl font-bold bg-white text-[#0a1a3a] hover:bg-slate-100">
                            <a href={QUOTE_HREF}>Get Your Taxi Quote</a>
                        </Button>
                        <Button asChild size="lg" variant="outline" className="h-auto py-4 px-7 rounded-xl font-bold bg-white/10 text-white border-white/40 hover:bg-white/20 hover:text-white">
                            <a href={WHATSAPP_HREF} target="_blank" rel="nofollow noopener noreferrer"><WhatsAppIcon className="w-5 h-5 mr-2 fill-current" /> Book via WhatsApp</a>
                        </Button>
                    </div>
                </div>
            </section>
        </div>
    );
}
