import { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { MapPin, Clock, Shield, CheckCircle2, ArrowRight, Car, DollarSign } from 'lucide-react';
import Hero from '@/components/Hero';
import RelatedLocations from '@/components/seo/RelatedLocations';
import MicroSemanticFAQ from '@/components/seo/MicroSemanticFAQ';
import JsonLdLocation from '@/components/JsonLdLocation';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import ApprovedDriversForLocation from '@/components/ApprovedDriversForLocation';

export const metadata: Metadata = {
    // Regional page. City-specific "Hofuf taxi" searches belong to /locations/hofuf/;
    // this page covers the wider Al Ahsa governorate (Al-Mubarraz, oasis towns).
    title: { absolute: 'Al Ahsa Private Transfers | Mubarraz & Oasis Towns' },
    description: 'Pre-booked private transfers across the Al Ahsa region: Al-Mubarraz, the oasis towns and villages, Al Ahsa Airport and intercity trips to Dammam and Riyadh.',
    keywords: ['Al Ahsa private transfer', 'Al Ahsa taxi', 'Al-Mubarraz transfer', 'Al Ahsa region transport', 'Al Ahsa to Dammam taxi'],
    alternates: {
        canonical: 'https://taxiserviceksa.com/locations/al-ahsa/',
    },
    openGraph: {
        images: [{ url: 'https://taxiserviceksa.com/og-image.jpg', width: 1200, height: 630, alt: 'Private transfers across the Al Ahsa region' }],
        siteName: 'Taxi Service KSA',
        title: 'Al Ahsa Private Transfers | Mubarraz & Oasis Towns',
        description: 'Pre-booked private transfers across the Al Ahsa region, from Al-Mubarraz and the oasis towns to airports and other Saudi cities.',
        url: 'https://taxiserviceksa.com/locations/al-ahsa/',
        type: 'website',
    },
};

export default function AlAhsaLocationPage() {
    const images = [
        '/hero-slide-1.webp',
        '/hero-slide-3.webp',
        '/hero-slide-2.webp',
    ];

    return (
        <div className="bg-gray-50 min-h-screen">
            <JsonLdLocation
                cityName="Al-Ahsa"
                description="Pre-booked private transfers across the Al Ahsa region, including Al-Mubarraz and the oasis towns, for airport and intercity travel."
                services={[
                    { name: 'Al-Ahsa Airport Pickup', description: 'Pre-booked pickups and drop-offs at Al-Ahsa International Airport, planned around your flight details.' },
                    { name: 'Intercity Transfers', description: 'Safe, direct transport to Dammam, Khobar, and Riyadh.' },
                    { name: 'Corporate Travel', description: 'Executive chauffeur services for business meetings.' }
                ]}
                image="https://taxiserviceksa.com/hero-slide-1.webp"
            />

            <Hero
                images={images}
                h1Text="Private Transfers Across the Al Ahsa Region"
                bookingFormTitle="WhatsApp Booking for Premium Transfer in Al-Ahsa"
                title={
                    <span className="bg-white/20 backdrop-blur-md border border-white/20 text-white font-semibold tracking-wider uppercase px-4 py-2 rounded-lg inline-block decoration-clone leading-snug">
                        Chauffeur Service Al-Ahsa
                    </span>
                }
                subtitle="Al-Mubarraz, the oasis towns and villages | Airport and intercity transfers"
                location="Al Ahsa region | Pre-booked private transport"
            >
                <div className="flex flex-col sm:flex-row gap-4 justify-center mt-8">
                    <Link href="/booking?pickup=Al-Ahsa&dropoff=Selected%20Hotel">
                        <Button size="lg" className="bg-white text-black hover:bg-gray-200 font-bold text-lg px-10 py-7 rounded-2xl shadow-xl hover:shadow-2xl transition-all transform hover:scale-105 group w-full sm:w-auto">
                            Book Your Al-Ahsa Transfer
                            <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                        </Button>
                    </Link>
                </div>
            </Hero>

            <div className="bg-amber-50 border-y border-amber-200 py-3 relative z-20">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <p className="text-center text-amber-800 text-sm font-bold flex items-center justify-center gap-2">
                        <Shield className="w-4 h-4" />
                        OFFICIAL NOTE: We specialize in pre-booked long-distance and Airport transfers. We do NOT provide local short-distance hailing.
                    </p>
                </div>
            </div>

            <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white">
                <div className="max-w-7xl mx-auto">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                        <div>
                            <span className="text-emerald-800 font-bold uppercase tracking-wider text-sm">Professional Transport</span>
                            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mt-2 mb-6">
                                Transfer Services in Al-Ahsa
                            </h2>
                            <p className="text-lg text-gray-600 mb-6 leading-relaxed">
                                Al-Ahsa (also known as Al-Hasa or the Hofuf region) is the largest oasis in the world and a UNESCO World Heritage Site. This page covers the wider region: Al-Mubarraz, the towns and villages around the oasis, and travel between them and the rest of the Kingdom. For transfers starting in the city of Hofuf itself, including Al-Ahsa Airport and Dammam Airport runs, see <Link href="/locations/hofuf/" className="font-semibold text-emerald-800 underline">Hofuf taxi and private transfers</Link>.
                            </p>
                            <p className="text-lg text-gray-600 mb-8 leading-relaxed">
                                We prioritize safety, punctuality, and discretion. Avoid the hassle of public transport or standard ride-hailing apps by pre-booking a dedicated chauffeur from Al-Ahsa to Dammam, Riyadh, or any other destination across Saudi Arabia.
                            </p>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="flex items-center gap-3 bg-gray-50 p-4 rounded-xl">
                                    <MapPin className="w-6 h-6 text-primary" />
                                    <span className="font-semibold text-gray-800">Door-to-Door</span>
                                </div>
                                <div className="flex items-center gap-3 bg-gray-50 p-4 rounded-xl">
                                    <Clock className="w-6 h-6 text-primary" />
                                    <span className="font-semibold text-gray-800">24/7 Service</span>
                                </div>
                                <div className="flex items-center gap-3 bg-gray-50 p-4 rounded-xl">
                                    <Car className="w-6 h-6 text-primary" />
                                    <span className="font-semibold text-gray-800">Premium Fleet</span>
                                </div>
                                <div className="flex items-center gap-3 bg-gray-50 p-4 rounded-xl">
                                    <DollarSign className="w-6 h-6 text-primary" />
                                    <span className="font-semibold text-gray-800"><WhatsAppIcon className="w-4 h-4 mr-2 fill-current inline-block" /> WhatsApp Booking</span>
                                </div>
                            </div>
                        </div>

                        <div className="bg-gray-100 rounded-3xl p-8 border border-gray-200">
                            <h3 className="text-2xl font-bold text-gray-900 mb-6">Why Choose Us in Al-Ahsa?</h3>
                            <ul className="space-y-6">
                                <li className="flex gap-4">
                                    <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shrink-0 shadow-sm text-primary font-bold"><CheckCircle2 className="w-5 h-5" /></div>
                                    <div>
                                        <h4 className="font-bold text-gray-900">Fixed Pricing</h4>
                                        <p className="text-sm text-gray-500">No meters, no surge prices. Know your exact fare before you travel.</p>
                                    </div>
                                </li>
                                <li className="flex gap-4">
                                    <div className="w-10 h-10 bg-primary/20 rounded-full flex items-center justify-center shrink-0 text-primary font-bold"><Shield className="w-5 h-5" /></div>
                                    <div>
                                        <h4 className="font-bold text-gray-900">Verified Chauffeurs</h4>
                                        <p className="text-sm text-gray-500">Experienced, professional drivers with excellent knowledge of Saudi highways.</p>
                                    </div>
                                </li>
                                <li className="flex gap-4">
                                    <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shrink-0 shadow-sm text-primary font-bold"><Car className="w-5 h-5" /></div>
                                    <div>
                                        <h4 className="font-bold text-gray-900">Spacious SUVs</h4>
                                        <p className="text-sm text-gray-500">Perfect for families or lots of luggage. Comfort is guaranteed.</p>
                                    </div>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 mb-16">
                <ApprovedDriversForLocation location="al-ahsa" />

                <RelatedLocations currentCity="Al-Ahsa" />
            </div>

            <MicroSemanticFAQ
                faqs={[
                    {
                        question: "How do I book a transfer from Al-Ahsa?",
                        shortAnswer: "Via WhatsApp",
                        detailedAnswer: "You can book easily by sending us a message on WhatsApp. We will provide a fixed quote instantly for your Al-Ahsa transfer.",
                        perspectives: []
                    },
                    {
                        question: "Do you go from Al-Ahsa to Dammam?",
                        shortAnswer: "Yes, 1.5 Hours",
                        detailedAnswer: "Yes, we provide frequent private transfers between Al-Ahsa (Hofuf) and Dammam. The journey takes approximately 1.5 hours on the highway.",
                        perspectives: []
                    },
                    {
                        question: "Can I book a ride from Al-Ahsa to Riyadh?",
                        shortAnswer: "Yes, 4 Hours",
                        detailedAnswer: "Absolutely. We offer direct private transfers from Al-Ahsa to Riyadh. The journey is approximately 4 hours. Fixed rates apply.",
                        perspectives: []
                    }
                ]}
            />
        </div>
    );
}
