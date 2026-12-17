import { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Check, Info, Clock, Plane, PlaneTakeoff, MapPin, Briefcase, Users, Baby, Coffee, Car, Train, Receipt, MessageCircle, CalendarCheck, Route as RouteIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import RouteQuoteCard from '@/components/routes/RouteQuoteCard';
import QuotePrefillButton from '@/components/routes/QuotePrefillButton';

const PAGE_URL = 'https://taxiserviceksa.com/routes/dammam-riyadh/';
const QUOTE_HREF = '#quote';
const wa = (text: string) => `https://wa.me/966575806733?text=${encodeURIComponent(text)}`;
const WHATSAPP_HREF = wa('Hello, I would like a quote for a private car from Dammam to Riyadh. Pickup address, Riyadh destination, date, time, passengers and bags: ');
const CORPORATE_WA = wa('Hello, I would like a corporate quote for Dammam to Riyadh transfers. Company, travel dates, number of travellers and pickup/drop-off addresses: ');

const TITLE = 'Dammam to Riyadh Taxi | Private Car Transfer';
const DESCRIPTION = 'Book a private Dammam to Riyadh taxi with a professional driver. Door-to-door transfers, sedan and SUV options, and confirmed fares. Get your quote.';

export const metadata: Metadata = {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    alternates: { canonical: PAGE_URL },
    robots: { index: true, follow: true },
    openGraph: {
        title: 'Dammam to Riyadh Taxi – Private Door-to-Door Transfers',
        description: 'Private car from Dammam, Al Khobar or Dhahran to any address in Riyadh or RUH airport. Sedan SAR 1,000, SUV SAR 1,500 per vehicle.',
        url: PAGE_URL,
        siteName: 'Taxi Service KSA',
        type: 'website',
        images: [{ url: 'https://taxiserviceksa.com/og-image.jpg', width: 1200, height: 630, alt: 'Private taxi from Dammam to Riyadh' }],
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Dammam to Riyadh Taxi | Private Car Transfer',
        description: 'Door-to-door private transfers from Dammam to Riyadh. Sedan and SUV options.',
        images: ['https://taxiserviceksa.com/og-image.jpg'],
    },
};

// One set of figures for the whole page. Road distance by OpenStreetMap
// routing (Dammam centre 411 km, Al Khobar 424 km, Dhahran 417 km, DMM 398 km
// to central Riyadh); /distance/dammam-to-riyadh/ says 400–423 km.
const DISTANCE = 'About 400–425 km';
const DRIVING = 'About 4–4.5 hours';
// Owner-confirmed fares (2026-10-09): per vehicle, one way; return priced the same.
const SEDAN = 1000;
const SUV = 1500;

const VEHICLES = [
    { name: 'Toyota Camry', type: 'Sedan', img: '/toyota-camry.webp', pax: 4, bags: 2, price: `SAR ${SEDAN.toLocaleString('en-US')}`, use: 'Individuals, couples and small groups with light luggage. Comfortable for a four-hour highway drive.' },
    { name: 'GMC Yukon XL / Denali', type: 'Large SUV', img: '/fleet/gmc-yukon-xl-premium-chauffeur-saudi.webp', pax: 7, bags: 5, price: `SAR ${SUV.toLocaleString('en-US')}`, use: 'Families, business teams and passengers with more suitcases. Three rows and a large boot.' },
    { name: 'Cadillac Escalade', type: 'Executive SUV', img: '/fleet/cadillac-escalade-chauffeur-service-ksa.webp', pax: 7, bags: 4, price: 'Quote', use: 'Executive travel where a premium SUV is preferred, subject to availability.' },
    { name: 'Mercedes S-Class', type: 'Luxury sedan', img: '/fleet/mercedes-s-class-vip-chauffeur-service-saudi.webp', pax: 3, bags: 2, price: 'Quote', use: 'Senior executives and VIP guests travelling light, subject to availability.' },
    { name: 'Hyundai Staria VIP', type: 'Family van', img: '/hyundai-staria.webp', pax: 7, bags: 4, price: 'Quote', use: 'Families and small groups who want more room to move on a long journey.' },
    { name: 'Mercedes Sprinter', type: 'Minibus', img: '/fleet/mercedes-sprinter-luxury-van-transfer-saudi.webp', pax: 11, bags: 12, price: 'Quote', use: 'Larger groups, project teams and corporate travel, subject to availability.' },
];

const DROPOFFS = [
    ['Olaya', 'The main commercial strip, with hotels, offices and malls along Olaya Street and King Fahd Road.'],
    ['King Abdullah Financial District (KAFD)', 'Office towers in the north of the city. Share the tower name and entrance for a smooth drop-off.'],
    ['Kingdom Centre', 'Landmark tower with a hotel, offices and a mall, a common meeting point in Olaya.'],
    ['Diplomatic Quarter', 'Embassies and residential compounds with controlled access. Visitor arrangements are made by your host.'],
    ['Riyadh city centre', 'Government offices, Al Batha and the historic areas around Al Masmak and Deira.'],
    ['Hotels across Riyadh', 'Drop-off at the hotel entrance. Give the hotel name and the name the room is booked under.'],
    ['King Khalid International Airport (RUH)', 'About 35 km north of the city centre. Tell us your terminal and flight time.'],
    ['Homes and business addresses', 'Any confirmed residential or commercial address in Riyadh, by map pin or full address.'],
];

const faqs = [
    { q: 'How much does a taxi from Dammam to Riyadh cost?', a: `SAR ${SEDAN.toLocaleString('en-US')} for a sedan such as a Toyota Camry and SAR ${SUV.toLocaleString('en-US')} for an SUV such as a GMC Yukon XL, one way. Executive and group vehicles are quoted on request. Your fare is confirmed before you book.` },
    { q: 'How far is Dammam from Riyadh by road?', a: `${DISTANCE}. Central Dammam to central Riyadh is about 410 km on Highway 40; pickups in Al Khobar add roughly 15 km.` },
    { q: 'How long does a private car take from Dammam to Riyadh?', a: `${DRIVING} of driving in normal traffic. Rest stops, rush hour in Riyadh and your exact drop-off can add to that.` },
    { q: 'Can I book a private taxi from Al Khobar to Riyadh?', a: 'Yes. Al Khobar pickups are arranged the same way as Dammam ones; the journey is about 425 km to central Riyadh.' },
    { q: 'Do you provide pickup from Dhahran?', a: 'Yes, from residential, business and hotel addresses, subject to confirmation. Some areas have controlled access, so share the gate details.' },
    { q: 'Can you drop me at King Khalid International Airport?', a: 'Yes. RUH is about 405 km from central Dammam. Give us your flight time and terminal, and we suggest a pickup time that leaves enough margin for check-in.' },
    { q: 'Are the fares per passenger or per vehicle?', a: 'Per vehicle. The whole car is booked for your group, whether one person or a full SUV.' },
    { q: 'Can I book a return transfer?', a: 'Yes. A return from Riyadh to Dammam is priced the same as the outbound trip. Tick the return option in the form or see the Riyadh to Dammam page.' },
    { q: 'Which vehicles are available for this journey?', a: 'Sedans and GMC Yukon XL SUVs are the usual choices. A Cadillac Escalade, Mercedes S-Class, Hyundai Staria VIP or Mercedes Sprinter can be requested and are confirmed when available.' },
    { q: 'Can families travel with luggage?', a: 'Yes. Tell us the passengers and the number and size of suitcases. A full SUV with seven people has less space for bags, so a larger family may need a van.' },
    { q: 'Can I request rest stops?', a: 'Yes. A short break for fuel, refreshments or prayer can be planned. Longer stops or extra waiting are agreed before booking.' },
    { q: 'Do you offer corporate transportation?', a: 'Yes. We arrange one-off and recurring transfers for companies, with quotes for regular travel between the two cities.' },
    { q: 'Can I book an early-morning or late-night transfer?', a: 'Yes, on request. For pickups between midnight and 5 am, please book 24–48 hours ahead so a driver can be confirmed.' },
    { q: 'Do you provide shared taxis?', a: 'No. Every transfer is private, for your group only.' },
    { q: 'How do I confirm my booking?', a: 'Request a quote through the form or WhatsApp, accept the fare, and we confirm the booking. Driver and vehicle details are shared before pickup.' },
    { q: 'Can I arrange a transfer from Dammam Airport to Riyadh?', a: 'Yes. Pickup at King Fahd International Airport (DMM) is planned around your flight; the drive to central Riyadh is about 400 km.' },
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
                { '@type': 'ListItem', position: 3, name: 'Dammam to Riyadh Taxi', item: PAGE_URL },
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
            name: 'Dammam to Riyadh private taxi',
            url: PAGE_URL,
            serviceType: 'Pre-booked intercity private transfer',
            description: 'Private door-to-door transfer from Dammam, Al Khobar, Dhahran or King Fahd International Airport to Riyadh and King Khalid International Airport.',
            provider: { '@id': 'https://taxiserviceksa.com/#organization' },
            areaServed: [
                { '@type': 'City', name: 'Dammam' },
                { '@type': 'City', name: 'Al Khobar' },
                { '@type': 'City', name: 'Dhahran' },
                { '@type': 'City', name: 'Riyadh' },
            ],
            offers: [
                { '@type': 'Offer', name: 'Sedan, one way per vehicle', price: SEDAN, priceCurrency: 'SAR' },
                { '@type': 'Offer', name: 'SUV, one way per vehicle', price: SUV, priceCurrency: 'SAR' },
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
const H2 = 'text-3xl md:text-4xl font-bold text-[#0a1a3a]';

export default function DammamRiyadhRoutePage() {
    return (
        <div className="bahrain-page bg-[#f7f6f2]">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

            {/* ================= HERO + QUOTE FORM ================= */}
            <section className="relative isolate overflow-hidden bg-[#0a1a3a]">
                <svg className="absolute inset-0 -z-10 w-full h-full" viewBox="0 0 1440 860" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                    {/* Highway 40 drawn coast (right) to capital (left) */}
                    <path d="M1380 230 C 1150 300, 980 470, 720 640" fill="none" stroke="#ffffff" strokeOpacity="0.08" strokeWidth="22" strokeLinecap="round" />
                    <path d="M1380 230 C 1150 300, 980 470, 720 640" fill="none" stroke="#b8892e" strokeOpacity="0.6" strokeWidth="2" strokeDasharray="10 10" />
                    <circle cx="1380" cy="230" r="7" fill="#b8892e" />
                    <circle cx="720" cy="640" r="7" fill="#b8892e" />
                </svg>
                <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0a1a3a] via-[#0a1a3a]/92 to-[#0a1a3a]/45" aria-hidden="true" />

                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-20 grid grid-cols-1 lg:grid-cols-[1fr_0.95fr] gap-6 lg:gap-10 items-center">
                    <div className="text-white">
                        <p className={`text-xs font-bold uppercase tracking-[0.18em] ${GOLD} mb-4`}>Private intercity transportation</p>
                        <h1 className="text-4xl sm:text-5xl lg:text-[3.3rem] font-extrabold leading-[1.07] tracking-tight mb-5">Dammam to Riyadh Taxi – Private Door-to-Door Transfers</h1>
                        <p className="text-base sm:text-lg text-white/85 leading-relaxed mb-6 max-w-xl">
                            Travel from Dammam to Riyadh in a pre-booked private car with a professional driver. Whether you&apos;re heading to a business meeting, hotel, residence or King Khalid International Airport, arrange a suitable vehicle and receive your confirmed fare before travelling.
                        </p>
                        <ul className="grid grid-cols-2 gap-x-4 gap-y-2 mb-5 max-w-lg text-sm font-semibold">
                            {['100% private transfers', 'Door-to-door pickup', 'Sedan and SUV options', 'Advance booking'].map((f) => (
                                <li key={f} className="flex items-center gap-2"><Check className={`w-4 h-4 ${GOLD} shrink-0`} aria-hidden="true" />{f}</li>
                            ))}
                        </ul>
                        <p className="text-sm text-white/75 mb-7">Sedan from <span className="font-bold text-white">SAR {SEDAN.toLocaleString('en-US')}</span> · SUV <span className="font-bold text-white">SAR {SUV.toLocaleString('en-US')}</span> · per vehicle, one way</p>
                        <div className="flex flex-col sm:flex-row gap-3">
                            <Button asChild size="lg" className="group h-auto py-4 px-7 rounded-lg font-bold text-base bg-[#b8892e] text-[#0a1a3a] hover:bg-[#cfa148]">
                                <a href={QUOTE_HREF}>Get Your Taxi Quote <ArrowRight className="ml-2 w-5 h-5 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" /></a>
                            </Button>
                            <Button asChild size="lg" variant="outline" className="h-auto py-4 px-7 rounded-lg font-bold text-base bg-white/5 text-white border-white/40 hover:bg-white/15 hover:text-white">
                                <a href={WHATSAPP_HREF} target="_blank" rel="nofollow noopener noreferrer"><WhatsAppIcon className="w-5 h-5 mr-2 fill-current" /> Book via WhatsApp</a>
                            </Button>
                        </div>
                    </div>
                    <div id="quote" className="scroll-mt-32">
                        <RouteQuoteCard
                            title="Dammam → Riyadh"
                            cta="Get Your Taxi Quote"
                            fromPlaceholder="Dammam, Khobar or Dhahran address"
                            toPlaceholder="Riyadh hotel, office, address or RUH"
                            fromChips={['Dammam city', 'Al Khobar', 'Dhahran', 'King Fahd International Airport (DMM)', 'Dammam hotel']}
                            toChips={['Olaya, Riyadh', 'KAFD, Riyadh', 'Kingdom Centre, Riyadh', 'Diplomatic Quarter, Riyadh', 'King Khalid International Airport (RUH)']}
                            showFlight="auto"
                            stop={{ label: 'Add a rest stop on the way', note: 'Rest stop requested on the highway.' }}
                            returnNote="Return trip Riyadh to Dammam also needed - date and time to confirm."
                            buttonClass="bg-[#0a1a3a] hover:bg-black focus-visible:ring-[#b8892e]"
                        />
                    </div>
                </div>
            </section>

            {/* ================= ROUTE INFORMATION ================= */}
            <section aria-labelledby="route-info" className="bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto py-8">
                    <h2 id="route-info" className="text-xl font-bold text-[#0a1a3a] mb-4">Dammam to Riyadh Route Information</h2>
                    <dl className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-4">
                        {[
                            ['Origin', 'Dammam, Saudi Arabia'],
                            ['Destination', 'Riyadh, Saudi Arabia'],
                            ['Road distance', `${DISTANCE}`],
                            ['Driving time', `${DRIVING}, normal conditions`],
                            ['Main road', 'Dammam–Riyadh Highway (Highway 40)'],
                            ['Transport type', 'Pre-booked private transfer'],
                            ['Border crossing', 'None – a domestic journey'],
                            ['Service', 'Door-to-door'],
                        ].map(([k, v]) => (
                            <div key={k} className="border-l-2 border-[#b8892e] pl-3">
                                <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{k}</dt>
                                <dd className="text-sm font-bold text-[#0a1a3a] leading-snug mt-0.5">{v}</dd>
                            </div>
                        ))}
                    </dl>
                    <p className="text-sm text-slate-600 mt-5 flex gap-2"><Clock className={`w-4 h-4 mt-0.5 shrink-0 ${GOLD}`} aria-hidden="true" />Actual distance and time depend on your exact addresses, traffic, road conditions and any stops. Road figures: <Link href="/distance/dammam-to-riyadh/" className={link}>Dammam to Riyadh road distance</Link>.</p>
                </div>
            </section>

            {/* ================= ROUTE GUIDE ================= */}
            <section aria-labelledby="guide" className="py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    <h2 id="guide" className={`${H2} mb-8 max-w-3xl`}>Travel from Dammam to Riyadh by Private Car</h2>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-5 text-slate-700 leading-relaxed">
                        <div className="space-y-4">
                            <p>
                                Dammam sits on the Gulf coast in the Eastern Province; Riyadh is in the centre of the country, roughly 400 km inland to the south-west. The two are joined by Highway 40, a wide divided expressway across open desert that carries most of the road traffic between the coast and the capital.
                            </p>
                            <p>
                                From central Dammam to central Riyadh the drive is about 410 km and usually takes four to four and a half hours. Pickups in Al Khobar or Dhahran add a few kilometres, and the last stretch depends on where you are going in Riyadh: a hotel on Olaya Street is quicker to reach than an address on the far side of the city at rush hour.
                            </p>
                            <p>
                                A private car takes you from the door where you start to the door where you finish. There is no airport check-in, no station to get to, and no second taxi at the other end, which is the main reason people choose the road for this trip.
                            </p>
                        </div>
                        <div className="space-y-4">
                            <p>
                                Four hours is a long time in a car, so the vehicle matters. A sedan is comfortable for two or three people with normal bags; families and anyone carrying several suitcases are better off in an SUV or van. Tell us your passengers and luggage and we suggest the right size.
                            </p>
                            <p>
                                Most travellers like one short break on the way. Business passengers often prefer to work through the drive and arrive in time for a meeting, while families may want a meal stop. Either way, it is planned with you before the trip.
                            </p>
                            <p>
                                Traffic is usually light on the open highway but heavier leaving Dammam and entering Riyadh at peak hours, and weather such as dust storms can slow driving. Your driver adjusts the timing as needed; estimates are given in good faith, not guaranteed.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* ================= WHAT TO EXPECT ================= */}
            <section aria-labelledby="expect" className="bg-white py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    <h2 id="expect" className={`${H2} mb-10`}>What to Expect on Your Dammam to Riyadh Journey</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-0 md:divide-x divide-slate-200 border-y border-slate-200">
                        {[
                            [MapPin, 'Door-to-door pickup', 'Pickup from your address in Dammam, Al Khobar or Dhahran, or at King Fahd International Airport. Send the exact address and we confirm the final quote for it.'],
                            [Car, 'Comfortable road travel', `The journey covers ${DISTANCE.toLowerCase()} on a modern highway. You can ask for suitable rest breaks; extra stops and waiting are agreed before you book.`],
                            [CalendarCheck, 'Flexible departure planning', 'Request the departure time that suits your meeting, check-in or family plans. We confirm whether a car is available for that date and time.'],
                        ].map(([Icon, t, d]) => {
                            const I = Icon as typeof Car;
                            return (
                                <div key={t as string} className="py-8 md:px-8 first:md:pl-0 last:md:pr-0 border-b md:border-b-0 border-slate-200 last:border-0">
                                    <I className={`w-7 h-7 ${GOLD} mb-4`} aria-hidden="true" />
                                    <h3 className="text-[#0a1a3a] mb-2">{t as string}</h3>
                                    <p className="text-sm text-slate-600 leading-relaxed">{d as string}</p>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* ================= PRICE ================= */}
            <section aria-labelledby="price" className="py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    <h2 id="price" className={`${H2} mb-4`}>Dammam to Riyadh Taxi Price</h2>
                    <p className="text-slate-700 max-w-3xl mb-8">Fares are per vehicle, not per passenger, for a one-way trip from Dammam to Riyadh. A return from Riyadh is priced the same.</p>
                    <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-6 items-start">
                        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                            <table className="w-full min-w-[480px] text-left text-sm">
                                <caption className="sr-only">Dammam to Riyadh fares by vehicle</caption>
                                <thead className="bg-[#0a1a3a] text-white">
                                    <tr>
                                        <th scope="col" className="px-5 py-3.5 font-semibold">Vehicle</th>
                                        <th scope="col" className="px-5 py-3.5 font-semibold">Seats / bags</th>
                                        <th scope="col" className="px-5 py-3.5 font-semibold text-right">One way</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {[
                                        ['Standard sedan', 'Toyota Camry or similar', '4 / 2', `SAR ${SEDAN.toLocaleString('en-US')}`],
                                        ['Premium SUV', 'GMC Yukon XL or similar', '7 / 5', `SAR ${SUV.toLocaleString('en-US')}`],
                                        ['Executive SUV', 'Cadillac Escalade', '7 / 4', 'Custom quote'],
                                        ['Luxury sedan', 'Mercedes S-Class', '3 / 2', 'Custom quote'],
                                        ['Larger group vehicle', 'Staria VIP or Sprinter', '7–11 / 4–12', 'Custom quote'],
                                    ].map(([c, m, s, p]) => (
                                        <tr key={c}>
                                            <th scope="row" className="px-5 py-4 font-semibold text-[#0a1a3a]">{c}<span className="block text-xs font-normal text-slate-500">{m}</span></th>
                                            <td className="px-5 py-4 text-slate-700">{s}</td>
                                            <td className={`px-5 py-4 text-right font-bold ${p.startsWith('SAR') ? 'text-[#0a1a3a] text-base' : 'text-slate-500'}`}>{p}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            <p className="px-5 py-3 text-xs text-slate-500 border-t border-slate-100">Prices are confirmed for your exact trip before booking and may change for special requests.</p>
                        </div>
                        <div className="rounded-xl bg-white border border-slate-200 p-6 space-y-4 text-sm text-slate-700">
                            <h3 className="text-[#0a1a3a]">What decides your final fare</h3>
                            <p>Pickup and destination addresses, the vehicle, passengers and luggage, extra stops and any special requirements.</p>
                            <h3 className="text-[#0a1a3a] pt-1">What the quote tells you</h3>
                            <ul className="space-y-2">
                                <li className="flex gap-2"><Check className={`w-4 h-4 ${GOLD} shrink-0 mt-0.5`} aria-hidden="true" />The vehicle and driver for your group, pickup to drop-off</li>
                                <li className="flex gap-2"><Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />Whether VAT and any waiting time are included</li>
                                <li className="flex gap-2"><Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />The cost of any extra stop or detour you ask for</li>
                            </ul>
                            <a href={QUOTE_HREF} className="group inline-flex items-center gap-2 font-bold text-[#0a1a3a] hover:underline">Get Your Dammam to Riyadh Quote <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></a>
                        </div>
                    </div>
                </div>
            </section>

            {/* ================= AIRPORTS ================= */}
            <section aria-labelledby="airports" className="bg-white py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    <h2 id="airports" className={`${H2} mb-10`}>Dammam to Riyadh Airport Transfers</h2>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div>
                            <PlaneTakeoff className={`w-7 h-7 ${GOLD} mb-3`} aria-hidden="true" />
                            <h3 className="text-[#0a1a3a] mb-2">Dammam to King Khalid International Airport (RUH)</h3>
                            <p className="text-sm text-slate-600 leading-relaxed">For domestic and international departures from Riyadh, business trips and families with luggage. RUH is about 405 km from central Dammam, north of Riyadh, so you avoid the city centre. Give us your flight time and terminal and we plan a pickup with enough margin for check-in.</p>
                            <QuotePrefillButton to="King Khalid International Airport (RUH)" label="Quote to RUH" className="mt-4 text-sm text-[#8a6620]" />
                        </div>
                        <div>
                            <Plane className={`w-7 h-7 ${GOLD} mb-3`} aria-hidden="true" />
                            <h3 className="text-[#0a1a3a] mb-2">Riyadh to Dammam and King Fahd International Airport (DMM)</h3>
                            <p className="text-sm text-slate-600 leading-relaxed">Travelling the other way? We arrange <Link href="/routes/riyadh-dammam/" className={link}>Riyadh to Dammam return journeys</Link> and transfers to <Link href="/routes/riyadh-to-dammam-airport/" className={link}>Dammam Airport (DMM)</Link> for flights out of the Eastern Province, at the same fares.</p>
                            <QuotePrefillButton from="King Fahd International Airport (DMM)" to="Riyadh" label="Quote DMM to Riyadh" className="mt-4 text-sm text-[#8a6620]" />
                        </div>
                        <div className="rounded-xl bg-[#f7f6f2] p-6">
                            <h3 className="text-[#0a1a3a] mb-3">Airport pickups: how it works</h3>
                            <ul className="space-y-2.5 text-sm text-slate-700">
                                {[
                                    'Send your flight number and scheduled arrival or departure time.',
                                    'The meeting point is agreed with you and shared with the driver.',
                                    'Waiting at no extra charge: 60 minutes for domestic and 90 minutes for international arrivals, from the actual landing time.',
                                    'Flight delays of up to 3 hours are not charged extra.',
                                    'Tell us your suitcases so the vehicle has room for them.',
                                    'Drivers speak English and Arabic; details are shared before pickup.',
                                ].map((i) => <li key={i} className="flex gap-2"><Check className={`w-4 h-4 ${GOLD} shrink-0 mt-0.5`} aria-hidden="true" />{i}</li>)}
                            </ul>
                            <p className="text-xs text-slate-500 mt-4">Every airport pickup is subject to confirmed availability. More on <Link href="/dammam-airport-taxi/" className={link}>Dammam airport pickups</Link> and <Link href="/riyadh-airport-taxi/" className={link}>Riyadh airport transfers</Link>.</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* ================= VEHICLES ================= */}
            <section aria-labelledby="vehicles" className="py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    <h2 id="vehicles" className={`${H2} mb-3`}>Choose Your Private Vehicle for the Dammam to Riyadh Journey</h2>
                    <p className="text-slate-700 max-w-3xl mb-8">Sedans and SUVs are the usual choices on this route; other models are confirmed when you book. See the <Link href="/fleet/" className={link}>full fleet</Link>.</p>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {VEHICLES.map((v) => (
                            <li key={v.name} className="flex flex-col rounded-xl overflow-hidden bg-white border border-slate-200">
                                <div className="relative aspect-[16/10] bg-slate-100">
                                    <Image src={v.img} alt={`${v.name}, ${v.type.toLowerCase()} for the Dammam to Riyadh drive`} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
                                </div>
                                <div className="p-5 flex flex-col flex-1">
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <p className="text-xs font-bold uppercase tracking-wider text-[#8a6620]">{v.type}</p>
                                            <h3 className="text-[#0a1a3a] text-lg mt-0.5">{v.name}</h3>
                                        </div>
                                        <p className="text-sm font-bold text-[#0a1a3a] whitespace-nowrap">{v.price}</p>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-1">Up to {v.pax} passengers · about {v.bags} large bags</p>
                                    <p className="text-sm text-slate-600 mt-3 flex-1">{v.use}</p>
                                    <div className="flex items-center gap-4 mt-4 pt-4 border-t border-slate-100">
                                        <a href={QUOTE_HREF} className="text-sm font-bold text-[#0a1a3a] hover:underline">Get quote</a>
                                        <a href={wa(`Hello, I would like a quote for a ${v.name} from Dammam to Riyadh. Date, passengers and bags: `)} target="_blank" rel="nofollow noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-bold text-emerald-700 hover:underline" aria-label={`WhatsApp about the ${v.name}`}><WhatsAppIcon className="w-4 h-4 fill-current" /> WhatsApp</a>
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            {/* ================= CORPORATE ================= */}
            <section aria-labelledby="corporate" className="bg-[#0a1a3a] text-white py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-10 items-start">
                    <div>
                        <Briefcase className={`w-8 h-8 ${GOLD} mb-4`} aria-hidden="true" />
                        <h2 id="corporate" className="text-3xl md:text-4xl font-bold mb-4">Private Corporate Transportation Between Dammam and Riyadh</h2>
                        <p className="text-white/80 leading-relaxed mb-4">The Eastern Province and the capital are tightly linked for business, and many trips are a day of meetings in Riyadh or a site visit in Dammam. A private car lets consultants, project teams and visiting executives travel on their own schedule, take calls in a quiet car and arrive directly at the office or hotel.</p>
                        <p className="text-white/80 leading-relaxed mb-6">We handle single bookings for individual travellers as well as recurring requirements, with a custom quote for regular weekly or monthly travel between the two cities.</p>
                        <div className="flex flex-col sm:flex-row gap-3">
                            <Button asChild size="lg" className="h-auto py-3.5 px-6 rounded-lg font-bold bg-[#b8892e] text-[#0a1a3a] hover:bg-[#cfa148]">
                                <a href={CORPORATE_WA} target="_blank" rel="nofollow noopener noreferrer">Request a corporate quote</a>
                            </Button>
                            <Link href="/services/corporate-travel/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#e0b867] underline underline-offset-2 self-center">Corporate travel services</Link>
                        </div>
                    </div>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
                        {[
                            ['Direct pickup', 'From home, hotel, office or DMM, straight to your Riyadh address.'],
                            ['Confirmed departures', 'Pickup time agreed in advance for meetings and flights.'],
                            ['Private travel', 'A quiet car for work, calls or rest on the way.'],
                            ['Right vehicle', 'Sedan for one executive, SUV or van for a team.'],
                            ['Airport-to-office', 'RUH or DMM connections planned around flights.'],
                            ['Regular travel', 'Custom quotes for recurring trips.'],
                        ].map(([t, d]) => (
                            <li key={t} className="border-t border-white/15 pt-3">
                                <p className="font-bold">{t}</p>
                                <p className="text-sm text-white/70 mt-1">{d}</p>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            {/* ================= FAMILIES ================= */}
            <section aria-labelledby="families" className="py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] gap-10 items-start">
                    <div>
                        <h2 id="families" className={`${H2} mb-4`}>Dammam to Riyadh Transfers for Families and Groups</h2>
                        <p className="text-slate-700 leading-relaxed">The right vehicle depends on two numbers: passengers and suitcases. Share both before you book and we match them to a car with room for everyone.</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm text-slate-700">
                        <div className="flex gap-3"><Users className={`w-5 h-5 ${GOLD} shrink-0`} aria-hidden="true" /><p><span className="font-bold text-[#0a1a3a] block">Seats vs luggage</span>A seven-seat SUV full of passengers has limited boot space. Seven people with large suitcases usually need a van.</p></div>
                        <div className="flex gap-3"><Baby className={`w-5 h-5 ${GOLD} shrink-0`} aria-hidden="true" /><p><span className="font-bold text-[#0a1a3a] block">Child seats</span>Can be requested in advance; availability and any charge are confirmed with your quote.</p></div>
                        <div className="flex gap-3"><Coffee className={`w-5 h-5 ${GOLD} shrink-0`} aria-hidden="true" /><p><span className="font-bold text-[#0a1a3a] block">Breaks for children</span>A rest stop on the way is easy to plan for younger passengers.</p></div>
                        <div className="flex gap-3"><RouteIcon className={`w-5 h-5 ${GOLD} shrink-0`} aria-hidden="true" /><p><span className="font-bold text-[#0a1a3a] block">Round trips and groups</span>Book the return together, or two vehicles for a larger family travelling at once.</p></div>
                    </div>
                </div>
            </section>

            {/* ================= CAR VS FLIGHT VS TRAIN ================= */}
            <section aria-labelledby="compare" className="bg-white py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    <h2 id="compare" className={`${H2} mb-3`}>Dammam to Riyadh: Private Car, Flight or Train?</h2>
                    <p className="text-slate-700 max-w-3xl mb-8">Each option suits a different traveller. For a fuller breakdown, see our <Link href="/blog/dammam-to-riyadh-transport-guide/" className={link}>Dammam to Riyadh transport guide</Link>.</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                        {[
                            [Car, 'Private car', ['Direct, door-to-door', 'Pickup wherever you are', 'Suits families and groups', 'Private, with your own schedule', 'No separate station or airport transfers']],
                            [Plane, 'Flight', ['Short time in the air', 'Airport arrival and check-in needed', 'Transfers needed at both ends', 'Best when you plan around flight times']],
                            [Train, 'Train', ['Runs between Dammam and Riyadh stations', 'Travel to and from the stations', 'Depends on timetables and seats', 'Best when both ends are near a station']],
                        ].map(([Icon, t, items]) => {
                            const I = Icon as typeof Car;
                            return (
                                <div key={t as string} className={`rounded-xl p-6 border ${t === 'Private car' ? 'border-[#b8892e] bg-[#fbf8f1]' : 'border-slate-200'}`}>
                                    <I className={`w-7 h-7 ${GOLD} mb-3`} aria-hidden="true" />
                                    <h3 className="text-[#0a1a3a] mb-3">{t as string}</h3>
                                    <ul className="space-y-2 text-sm text-slate-700">
                                        {(items as string[]).map((i) => <li key={i} className="flex gap-2"><span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#b8892e] shrink-0" aria-hidden="true" />{i}</li>)}
                                    </ul>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* ================= REST STOPS ================= */}
            <section aria-labelledby="stops" className="py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-4xl mx-auto">
                    <h2 id="stops" className={`${H2} mb-5`}>Rest Stops on the Dammam to Riyadh Highway</h2>
                    <div className="space-y-4 text-slate-700 leading-relaxed">
                        <p>You can ask for a reasonable break during the journey. Service stations along Highway 40 typically have fuel, restrooms, a prayer area and a shop or café for snacks and drinks, and drivers usually stop at one of these.</p>
                        <p>A short stop for refreshments or prayer is normally part of the trip; tell us when you book if you want one. A longer meal break, a detour into a town or extra waiting is agreed before booking so the fare reflects it.</p>
                    </div>
                    <p className="text-sm text-slate-600 mt-5 flex gap-2"><Info className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />Facilities differ between stations, and a specific stop cannot be guaranteed.</p>
                </div>
            </section>

            {/* ================= PICKUPS + DROP-OFFS ================= */}
            <section aria-labelledby="pickups" className="bg-white py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[0.8fr_1.2fr] gap-12">
                    <div>
                        <h2 id="pickups" className="text-2xl md:text-3xl font-bold text-[#0a1a3a] mb-6">Pickup Locations for Riyadh Transfers</h2>
                        <dl className="space-y-5 text-sm text-slate-700">
                            <div><dt className="font-bold text-[#0a1a3a]">Dammam</dt><dd className="mt-1">Homes, hotels, offices and agreed meeting points across the city. See <Link href="/locations/dammam/" className={link}>Dammam intercity transportation</Link>.</dd></div>
                            <div><dt className="font-bold text-[#0a1a3a]">Al Khobar</dt><dd className="mt-1">Residential areas, the business district, hotels and selected compounds. More on <Link href="/locations/al-khobar/" className={link}>private transfers from Al Khobar</Link>.</dd></div>
                            <div><dt className="font-bold text-[#0a1a3a]">Dhahran</dt><dd className="mt-1">Business and residential pickups, subject to confirmation and access arrangements. <Link href="/locations/dhahran/" className={link}>Dhahran</Link>.</dd></div>
                            <div><dt className="font-bold text-[#0a1a3a]">King Fahd International Airport</dt><dd className="mt-1">Pickup on arrival or a drop-off there, planned around your flight.</dd></div>
                            <div><dt className="font-bold text-[#0a1a3a]">Further inland</dt><dd className="mt-1">Travelling from Al Ahsa instead? See <Link href="/locations/hofuf/" className={link}>Hofuf transfers</Link>.</dd></div>
                        </dl>
                        <p className="text-sm text-slate-600 mt-6 flex gap-2"><Info className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />The exact pickup address is needed for your final quote.</p>
                    </div>
                    <div>
                        <h2 className="text-2xl md:text-3xl font-bold text-[#0a1a3a] mb-6">Private Drop-Off Locations Across Riyadh</h2>
                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
                            {DROPOFFS.map(([t, d]) => (
                                <li key={t} className="border-t-2 border-[#b8892e]/50 pt-3">
                                    <h3 className="text-[#0a1a3a] text-base">{t === 'King Abdullah Financial District (KAFD)' ? <Link href="/locations/riyadh/kafd/" className="hover:underline">{t}</Link> : t}</h3>
                                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">{d}</p>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </section>

            {/* ================= WHY ================= */}
            <section aria-labelledby="why" className="py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-6xl mx-auto">
                    <h2 id="why" className={`${H2} mb-8`}>Why Book a Private Dammam to Riyadh Taxi?</h2>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-6">
                        {[
                            [Car, 'Private only', 'Your group only, never a shared ride.'],
                            [MapPin, 'Door-to-door', 'From your exact pickup to your exact drop-off.'],
                            [CalendarCheck, 'Booked ahead', 'Departure time agreed before the day.'],
                            [Users, 'Vehicle that fits', 'Chosen for your passengers and bags.'],
                            [Receipt, 'Fare confirmed first', `Sedan SAR ${SEDAN.toLocaleString('en-US')}, SUV SAR ${SUV.toLocaleString('en-US')}, confirmed before you book.`],
                            [Briefcase, 'Business and family', 'Planned around meetings, flights or family plans.'],
                            [MessageCircle, 'WhatsApp help', 'Questions, changes and confirmation in one chat.'],
                            [Coffee, 'Rest stops', 'A break on the highway when you want one.'],
                            [RouteIcon, 'Both directions', <>Return trips via <Link key="r" href="/routes/riyadh-dammam/" className={link}>Riyadh to Dammam</Link>.</>],
                        ].map(([Icon, t, d]) => {
                            const I = Icon as typeof Car;
                            return (
                                <div key={t as string} className="flex gap-3">
                                    <I className={`w-5 h-5 ${GOLD} shrink-0 mt-0.5`} aria-hidden="true" />
                                    <div><dt className="font-bold text-[#0a1a3a]">{t as string}</dt><dd className="text-sm text-slate-600 mt-0.5">{d as React.ReactNode}</dd></div>
                                </div>
                            );
                        })}
                    </dl>
                </div>
            </section>

            {/* ================= FAQ ================= */}
            <section aria-labelledby="faq" className="bg-white py-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-3xl mx-auto">
                    <h2 id="faq" className={`${H2} mb-8`}>Frequently Asked Questions About Dammam to Riyadh Taxi</h2>
                    <Accordion type="single" collapsible className="w-full rounded-xl border border-slate-200 bg-white px-5">
                        {faqs.map((f, i) => (
                            <AccordionItem key={f.q} value={`faq-${i}`} className="last:border-0">
                                <AccordionTrigger className="text-left text-base font-semibold text-[#0a1a3a] hover:no-underline">{f.q}</AccordionTrigger>
                                <AccordionContent className="text-slate-600 leading-relaxed">{f.a}</AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                    <p className="text-sm text-slate-600 mt-6">More routes: <Link href="/routes/" className={link}>all intercity routes</Link>. Questions first? <Link href="/contact/" className={link}>Contact us</Link>.</p>
                </div>
            </section>

            {/* ================= FINAL CTA ================= */}
            <section className="py-24 px-4 sm:px-6 lg:px-8 bg-[#0a1a3a]">
                <div className="max-w-3xl mx-auto text-center text-white">
                    <h2 className="text-3xl md:text-5xl font-extrabold mb-5">Ready to Travel from Dammam to Riyadh?</h2>
                    <p className="text-lg text-white/80 mb-10">Arrange a private journey from Dammam, Al Khobar or Dhahran to your preferred destination in Riyadh. Share your pickup address, travel date, passenger count and luggage details to receive a confirmed quotation.</p>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                        <Button asChild size="lg" className="h-auto py-4 px-7 rounded-lg font-bold bg-[#b8892e] text-[#0a1a3a] hover:bg-[#cfa148]">
                            <a href={QUOTE_HREF}>Get Your Taxi Quote</a>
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
