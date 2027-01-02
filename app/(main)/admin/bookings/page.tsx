'use client';

import { useEffect, useState } from 'react';
import { supabase, vehicleClasses } from '@/lib/supabase';
import { fetchAll } from '@/lib/fetch-all';
import { TEAM_DRIVERS } from '@/lib/team-drivers';
import { ksaToday, ksaNowTime, shiftIsoDate } from '@/lib/ksa-time';
import ManualEmailBox from '@/components/admin/ManualEmailBox';
import LocationText from '@/components/admin/LocationText';
import { profitSplit } from '@/lib/profit-split';
import { parseBookingPaste, CHATGPT_BOOKING_PROMPT, PASTE_PLACEHOLDER } from '@/lib/booking-paste';
import { adminFetch } from '@/lib/admin-fetch';
import { useRouter } from 'next/navigation';
import {
    Calendar,
    Search,
    Filter,
    Download,
    Trash2,
    Eye,
    X,
    CheckCircle,
    Clock,
    Car,
    Copy,
    Share2,
    MessageSquare,
    Edit2,
    Save,
    Plus,
    Printer,
    FileText,
    ExternalLink,
    Calculator,
    CreditCard,
    ArrowUpDown,
    Bell,
    Volume2,
    Map,
    AlertTriangle,
    MapPin,
    UserCircle,
    Handshake,
    Wallet,
    TrendingUp,
    CheckSquare,
    Crown,
    Activity,
    Users,
    Mail,
    Truck,
    Package,
    Repeat
} from 'lucide-react';
import { getPrice } from '@/lib/pricing';
import { validateRoundTrip, hasStructuredReturnLeg, getReturnRoute, isSameDate, DELIVERY_ITEM_TYPES } from '@/lib/booking-validation';
import ItineraryLegsEditor, { type ItineraryLeg } from '@/components/admin/ItineraryLegsEditor';
import { VehicleOptionsEditor, VehicleOptionsView } from '@/components/admin/VehicleQuoteOptions';
import SuggestVehicleDialog, { type SuggestChannel } from '@/components/admin/SuggestVehicleDialog';
import TripItinerary from '@/components/TripItinerary';
import { formatTime12h as time12h } from '@/lib/format-time';
import { itineraryText, tripDates, tripList } from '@/lib/trip-legs';
import HourlyJobPanel from '@/components/admin/HourlyJobPanel';
import PaymentsEditor from '@/components/admin/PaymentsEditor';
import { type VehicleOption, readVehicleOptions, cleanVehicleOptions, applySelectedOption, vehicleOptionsText, newOptionId, isSuggestionOpen, suggestionText } from '@/lib/vehicle-options';
import AdditionalStopsEditor, { type AdditionalStop } from '@/components/admin/AdditionalStopsEditor';
import DriverMessageDialog from '@/components/admin/DriverMessageDialog';
import { waNumber } from '@/lib/driver-message';
import { CounterControl } from '@/components/PassengerLuggageSelector';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetDescription,
} from '@/components/ui/sheet';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogFooter,
    DialogTitle,
    DialogDescription,
} from '@/components/ui/dialog';

// Generic classes, for when the customer is quoted "a sedan" or "an SUV"
// rather than a specific model. Shown first in the vehicle dropdown.
// 15% VAT charged on top of the price (booking.vat_added).
const vatOf = (price: number) => Math.round(price * 15) / 100;
const withVat = (price: number) => Math.round((price + vatOf(price)) * 100) / 100;

const VEHICLE_CATEGORIES = vehicleClasses.map(v => v.name);

// Specific models, including the cars commonly driven in Saudi Arabia.
const VEHICLE_OPTIONS = [
    'Toyota Camry',
    'Toyota Corolla',
    'Toyota Yaris',
    'Hyundai Sonata',
    'Hyundai Elantra',
    'Hyundai Accent',
    'Kia K5',
    'Kia Pegas',
    'Nissan Sunny',
    'Nissan Altima',
    'Chevrolet Malibu',
    'Ford Taurus 2025',
    'Genesis G80 VIP',
    'Lexus ES',
    'Mercedes E-Class',
    'Toyota Land Cruiser',
    'Toyota Prado',
    'Toyota Fortuner',
    'Nissan Patrol',
    'Chevrolet Tahoe',
    'Chevrolet Suburban',
    'GMC Yukon',
    'Cadillac Escalade',
    'Hyundai Palisade',
    'Hyundai Santa Fe',
    'Kia Sorento',
    'Lexus LX',
    'Kia Carnival',
    'Toyota Innova',
    'Toyota Veloz 2024',
    'Mercedes Vito',
    'Mercedes V-Class',
    'GMC Yukon XL / Denali',
    'Hyundai Staria VIP',
    'Hyundai Starex',
    'Toyota Hiace',
    'Toyota Coaster',
    'Mercedes S-Class',
    'BMW 7 Series',
    'Mercedes Sprinter',
    'Luxurious Bus',
    'Toyota RAV4 Hybrid 2025',
];

// Empty Create Booking form. A function so the date is today in KSA each time.
const blankNewBooking = (): Partial<Booking> => ({
    customer_name: '',
    customer_email: '',
    customer_phone: '',
    pickup_location: '',
    destination: '',
    pickup_date: ksaToday(),
    pickup_time: '',
    trip_end_date: '',
    vehicle_type: 'Sedan',
    passengers: 1,
    luggage: 0,
    total_price: 0,
    deposit_amount: null,
    special_requests: '',
    internal_notes: '',
    tags: '',
    actual_vehicle: '',
    payment_status: 'unpaid',
    driver_name: '',
    driver_phone: '',
    driver_plate: '',
    flight_number: '',
    currency: 'SAR',
    payment_method: 'Cash to Driver',
    has_return_trip: false,
    return_date: '',
    return_time: '',
    return_pickup_location: '',
    return_destination: '',
    trip_type: 'point_to_point',
    itinerary_legs: [],
    additional_stops: [],
    booking_type: 'passenger',
    recipient_name: '',
    recipient_phone: '',
    item_type: '',
    item_description: '',
    item_count: 1,
    item_size_weight: '',
});

// Same customer even when one booking has 05xxxxxxxx and another +966 5x xxx xxxx.
const phoneKey = (phone?: string | null) => waNumber(phone).slice(-9);
const samePhone = (a?: string | null, b?: string | null) => {
    const ka = phoneKey(a);
    return ka.length >= 7 && ka === phoneKey(b);
};

// What a repeat customer's new booking can take from an old one: who they are
// and the trip itself. Date, time, flight, driver, notes and payment status
// always start fresh. reverse = the trip back (pickup and drop-off swapped).
const rebookFields = (b: Booking, reverse = false): Partial<Booking> => ({
    customer_name: b.customer_name || '',
    customer_email: b.customer_email || '',
    customer_phone: b.customer_phone || '',
    pickup_location: (reverse ? b.destination : b.pickup_location) || '',
    destination: (reverse ? b.pickup_location : b.destination) || '',
    vehicle_type: b.vehicle_type || 'Sedan',
    passengers: b.passengers || 1,
    luggage: b.luggage || 0,
    child_seats: b.child_seats,
    total_price: b.total_price || 0,
    currency: b.currency || 'SAR',
    payment_method: b.payment_method || 'Cash to Driver',
    trip_type: b.trip_type === 'hourly' ? 'hourly' : 'point_to_point',
    duration_hours: b.trip_type === 'hourly' ? b.duration_hours : undefined,
    booking_type: b.booking_type === 'delivery' ? 'delivery' : 'passenger',
    recipient_name: b.recipient_name || '',
    recipient_phone: b.recipient_phone || '',
    item_type: b.item_type || '',
    item_description: b.item_description || '',
    item_count: b.item_count || 1,
    item_size_weight: b.item_size_weight || '',
    tags: b.tags || '',
    // Same alternatives again, none chosen yet for the new trip.
    vehicle_options: readVehicleOptions(b.vehicle_options).map(o => ({ ...o, id: newOptionId(), selected: false, suggested: false })),
});

interface Booking {
    id: string;
    created_at: string;
    pickup_location: string;
    destination: string;
    pickup_date: string;
    pickup_time: string;
    trip_end_date?: string; // for multi-day package/tour bookings
    vehicle_type: string;
    passengers: number;
    luggage: number;
    customer_name: string;
    customer_phone: string;
    customer_email: string;
    status: 'pending' | 'quote_sent' | 'confirmed' | 'in_progress' | 'cancelled' | 'completed';
    special_requests?: string;
    total_price?: number;
    deposit_amount?: number | null;
    payment_status?: string;
    driver_name?: string;
    driver_phone?: string;
    driver_plate?: string;
    flight_number?: string;
    actual_vehicle?: string;
    tags?: string; // Comma separated tags e.g. "VIP, Priority"
    internal_notes?: string;
    has_return_trip?: boolean;
    return_date?: string | null;
    return_time?: string | null;
    return_pickup_location?: string | null;
    return_destination?: string | null;
    child_seats?: number;
    currency?: string;
    payment_method?: string;
    trip_type?: 'point_to_point' | 'hourly';
    duration_hours?: number;
    contract_id?: string | null;
    driver_arrived_at?: string;
    trip_started_at?: string;
    distance_km?: number;
    duration_estimate?: string;
    commission_rate?: number;
    driver_cost?: number | null;
    vat_added?: boolean | null;
    passenger_nationality?: string | null;
    itinerary_legs?: ItineraryLeg[] | null;
    additional_stops?: AdditionalStop[] | null;
    // Delivery / Item Transfer — see lib/booking-validation.ts. Sender is
    // customer_name/customer_email/customer_phone; pickup/drop-off reuse
    // pickup_location/destination; special_requests doubles as delivery
    // instructions.
    booking_type?: 'passenger' | 'delivery';
    recipient_name?: string | null;
    recipient_phone?: string | null;
    item_type?: string | null;
    item_description?: string | null;
    item_count?: number | null;
    item_size_weight?: string | null;
    // Alternative vehicle quotes for the same trip (lib/vehicle-options.ts).
    // undefined when the column does not exist yet in the database.
    vehicle_options?: VehicleOption[] | null;
    // Extra charge lines (lib/extra-charges.ts), e.g. border fee, extra hours.
    extra_charges?: unknown;
    // Payments received in parts (lib/payments.ts), e.g. cash + bank transfer.
    payments?: unknown;
}

// Shown under a list row's price when a booking carries several vehicle quotes.
const optionsSummary = (b: Booking) => {
    const opts = readVehicleOptions(b.vehicle_options);
    if (isSuggestionOpen(opts)) return `Suggested: ${opts.filter(o => o.suggested).map(o => o.vehicle).join(', ')}`;
    if (opts.length < 2) return null;
    return opts.some(o => o.selected) ? `${opts.length} options · 1 selected` : `${opts.length} vehicle options`;
};

// Shown under a list row's route when the booking has later trips.
const moreTrips = (b: Booking) => tripList(b).slice(1).map(t => (
    <p key={t.no} className="text-[11px] font-semibold text-indigo-700">Trip {t.no}: {t.pickup || '?'} → {t.dropoff || '?'}{t.date ? ` · ${t.date}` : ''}{t.time ? ` ${time12h(t.time)}` : ''}</p>
));

// After a save: the database silently drops vehicle_options until
// add_booking_vehicle_options.sql has been run once.
const warnIfOptionsNotSaved = (sent: VehicleOption[] | null | undefined, saved: Booking) => {
    if (sent && sent.length && saved && !('vehicle_options' in saved)) {
        alert('Booking saved, but the vehicle options were NOT stored: run add_booking_vehicle_options.sql once in the Supabase SQL Editor, then add them again.');
    }
};

export default function BookingsPage() {
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [paymentFilter, setPaymentFilter] = useState('all');
    const [tripTypeFilter, setTripTypeFilter] = useState('all');
    const [bookingTypeFilter, setBookingTypeFilter] = useState('all');
    const [dbPrices, setDbPrices] = useState<Record<string, Record<string, number>>>({});
    const [approvedDrivers, setApprovedDrivers] = useState<{ id: string; full_name: string; phone_number: string; commission_rate?: number }[]>([]);
    const [rateCards, setRateCards] = useState<{ id: string; company_name: string; pickup_location: string; destination: string; vehicle_type: string; rate: number; currency: string }[]>([]);
    const [hourlyRates, setHourlyRates] = useState<Record<string, number>>({});
    const [b2bCompany, setB2bCompany] = useState('');
    const [showPaymentConfirm, setShowPaymentConfirm] = useState(false);
    const [checkingFlight, setCheckingFlight] = useState(false);
    const [flightStatusResult, setFlightStatusResult] = useState<any>(null);

    // Sheet State
    const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
    const [driverMsgBooking, setDriverMsgBooking] = useState<Booking | null>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [editedBooking, setEditedBooking] = useState<Booking | null>(null);
    const [isCreating, setIsCreating] = useState(false);
    const [showReturnPrompt, setShowReturnPrompt] = useState(false);
    const [returnTripDraft, setReturnTripDraft] = useState({
        pickup_date: '',
        pickup_time: '',
        passengers: 1,
        luggage: 0,
        vehicle_type: 'Toyota Camry',
    });
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [sortConfig, setSortConfig] = useState<{ key: keyof Booking; direction: 'asc' | 'desc' } | null>(null);
    const [newBookingAlert, setNewBookingAlert] = useState<Booking | null>(null);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    
    // Quick Date filter helper
    const setQuickDate = (preset: 'today' | 'tomorrow' | 'week' | 'month' | 'all') => {
        const todayStr = ksaToday();
        
        switch (preset) {
            case 'today':
                setStartDate(todayStr);
                setEndDate(todayStr);
                break;
            case 'tomorrow':
                setStartDate(ksaToday(1));
                setEndDate(ksaToday(1));
                break;
            case 'week':
                setStartDate(todayStr);
                setEndDate(shiftIsoDate(todayStr, { days: 7 }));
                break;
            case 'month':
                setStartDate(todayStr);
                setEndDate(shiftIsoDate(todayStr, { months: 1 }));
                break;
            case 'all':
                setStartDate('');
                setEndDate('');
                break;
        }
    };
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    // Reset to page 1 whenever any filter changes
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter, paymentFilter, tripTypeFilter, bookingTypeFilter, startDate, endDate]);
    
    const [sendingQuote, setSendingQuote] = useState(false);
    const [quoteSent, setQuoteSent] = useState(false);
    const [sendingReceipt, setSendingReceipt] = useState(false);
    const [receiptSent, setReceiptSent] = useState(false);
    const [ccEmails, setCcEmails] = useState('');

    // Auto-fill & Duplicate State
    const [duplicateFound, setDuplicateFound] = useState<Booking | null>(null);
    const [nameSuggestions, setNameSuggestions] = useState<Booking[]>([]);
    const [loyaltyCount, setLoyaltyCount] = useState(0);
    const [freeWaitMinutes, setFreeWaitMinutes] = useState(15);
    const [waitRatePer15, setWaitRatePer15] = useState(20);
    // Opt-in only — admin ticks this before Save if they want the client
    // emailed about the change. Never sent automatically.

    const [newBooking, setNewBooking] = useState<Partial<Booking>>(blankNewBooking);
    const [bookingFieldErrors, setBookingFieldErrors] = useState<Record<string, string>>({});
    const [pasteText, setPasteText] = useState('');
    const [pasteResult, setPasteResult] = useState<{ filled: string[]; unread: string[] } | null>(null);
    const [promptCopied, setPromptCopied] = useState(false);

    const fillFromPaste = () => {
        const { updates, filled, unread } = parseBookingPaste(pasteText, approvedDrivers.map(d => d.full_name));
        setNewBooking(prev => ({ ...prev, ...updates }));
        setPasteResult({ filled, unread });
    };

    const router = useRouter();

    useEffect(() => {
        const checkSession = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                router.push('/admin/login');
            } else {
                fetchBookings();
                fetchDbPrices();
                fetchApprovedDrivers();
                fetchRateCards();
                fetchHourlyRates();
                // Request browser notification permission
                if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
                    Notification.requestPermission();
                }
            }
        };
        checkSession();

        // Real-time Subscription for New and Updated Bookings
        const subscription = supabase
            .channel('public:bookings')
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'bookings' }, (payload) => {
                const newB = payload.new as Booking;
                setBookings(prev => [newB, ...prev]);
                setNewBookingAlert(newB);

                // Play notification sound
                const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
                audio.play().catch(e => console.log("Audio play blocked by browser", e));

                // Browser push notification
                if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                    new Notification('🚖 New Booking!', {
                        body: `${newB.customer_name} — ${newB.pickup_location} → ${newB.destination}`,
                        icon: '/favicon.ico'
                    });
                }

                // Clear notification after 10 seconds
                setTimeout(() => setNewBookingAlert(null), 10000);
            })
            .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'bookings' }, (payload) => {
                const updatedB = payload.new as Booking;
                setBookings(prev => prev.map(b => b.id === updatedB.id ? updatedB : b));
            })
            .subscribe();

        return () => {
            supabase.removeChannel(subscription);
        };
    }, [router]);

    const fetchApprovedDrivers = async () => {
        try {
            // The owner's own team first (they aren't in the drivers table), so the
            // name written to the booking matches their private trip-sheet link.
            const team = TEAM_DRIVERS.map(d => ({ id: `team-${d.slug}`, full_name: d.name, phone_number: '' }));
            setApprovedDrivers(team);
            const { data, error } = await supabase.from('drivers').select('id,full_name,phone_number,commission_rate').eq('status', 'approved').order('full_name');
            if (!error && data) setApprovedDrivers([...team, ...data]);
        } catch (err) {
            console.error('Failed to load drivers:', err);
        }
    };

    const fetchRateCards = async () => {
        try {
            const { data, error } = await supabase.from('b2b_rate_cards').select('id,company_name,pickup_location,destination,vehicle_type,rate,currency');
            if (!error && data) setRateCards(data);
        } catch (err) {
            console.error('Failed to load B2B rate cards:', err);
        }
    };

    const fetchHourlyRates = async () => {
        try {
            const { data, error } = await supabase.from('hourly_rates').select('vehicle,rate');
            if (!error && data) setHourlyRates(Object.fromEntries(data.map((r: any) => [r.vehicle, r.rate])));
        } catch (err) {
            console.error('Failed to load hourly rates:', err);
        }
    };

    // Another booking (not this one) with the same driver on the same
    // pickup date — a heads-up, not a hard block, since drivers sometimes
    // do split shifts or the clash is intentional.
    const getDriverConflict = (driverName: string, pickupDate: string, excludeId?: string): Booking | undefined => {
        if (!driverName || !pickupDate) return undefined;
        return bookings.find(b =>
            b.id !== excludeId &&
            b.driver_name === driverName &&
            tripDates(b).includes(pickupDate) &&
            b.status !== 'cancelled'
        );
    };

    const fetchDbPrices = async () => {
        try {
            const { data, error } = await supabase.from('pricing_rules').select('route,vehicle,price');
            if (!error && data) {
                const priceMap: Record<string, Record<string, number>> = {};
                data.forEach(row => {
                    if (!priceMap[row.route]) priceMap[row.route] = {};
                    priceMap[row.route][row.vehicle] = row.price;
                });
                setDbPrices(priceMap);
            }
        } catch (err) {
            console.error('Failed to load DB pricing rules:', err);
        }
    };

    const formatTime12h = (timeStr?: string) => {
        if (!timeStr) return 'Time TBD';
        try {
            const parts = timeStr.split(':');
            if (parts.length < 2) return timeStr;
            let hours = parseInt(parts[0], 10);
            const minutes = parts[1];
            if (isNaN(hours)) return timeStr;
            const ampm = hours >= 12 ? 'PM' : 'AM';
            hours = hours % 12;
            hours = hours ? hours : 12;
            return `${hours}:${minutes} ${ampm}`;
        } catch (e) {
            return timeStr;
        }
    };

    // Minutes the driver waited beyond free time, based on "Driver Arrived"
    // vs "Trip Started" (both same-day HH:MM). Returns null if either is
    // missing so callers can distinguish "not logged yet" from "zero wait".
    const getMatchingRateCard = (company: string, pickup: string, destination: string, vehicle: string) => {
        if (!company.trim() || !pickup.trim() || !destination.trim()) return undefined;
        const norm = (s: string) => s.trim().toLowerCase();
        return rateCards.find(r =>
            norm(r.company_name) === norm(company) &&
            norm(r.pickup_location) === norm(pickup) &&
            norm(r.destination) === norm(destination) &&
            norm(r.vehicle_type) === norm(vehicle)
        );
    };

    const getWaitMinutes = (arrivedAt?: string, startedAt?: string): number | null => {
        if (!arrivedAt || !startedAt) return null;
        const toMinutes = (t: string) => {
            const [h, m] = t.split(':').map(Number);
            return isNaN(h) || isNaN(m) ? null : h * 60 + m;
        };
        const arrived = toMinutes(arrivedAt);
        const started = toMinutes(startedAt);
        if (arrived === null || started === null) return null;
        return Math.max(0, started - arrived);
    };

    const getTripDayCount = (startDateStr?: string, endDateStr?: string) => {
        if (!startDateStr || !endDateStr) return 1;
        const start = new Date(startDateStr);
        const end = new Date(endDateStr);
        const diffDays = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
        return diffDays > 0 ? diffDays : 1;
    };

    const getTimeSince = (dateStr: string) => {
        const created = new Date(dateStr);
        const now = new Date();
        const diffMs = now.getTime() - created.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMins / 60);
        
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        return `${Math.floor(diffHours / 24)}d ago`;
    };

    const getCurrencyTooltip = (sar: number) => {
        if (!sar) return "Price not set";
        const usd = (sar / 3.75).toFixed(2);
        const eur = (sar / 4.1).toFixed(2);
        return `≈ $${usd} USD | ≈ €${eur} EUR`;
    };

    const fetchBookings = async () => {
        try {
            const { data, error } = await fetchAll((from, to) => supabase.from('bookings').select('*').order('created_at', { ascending: false }).order('id').range(from, to));

            if (error) throw error;
            setBookings(data || []);
        } catch (error) {
            console.error('Error fetching bookings:', error);
        } finally {
            setLoading(false);
        }
    };

    // Auto-fill & Duplicate Logic
    useEffect(() => {
        if (!isCreating) {
            setDuplicateFound(null);
            setNameSuggestions([]);
            setLoyaltyCount(0);
            return;
        }

        // 1. Auto-fill by phone (exact match — phone is a reliable unique id)
        const phone = newBooking.customer_phone?.trim() || '';
        if (phone.length >= 5) {
            const existingByPhone = bookings.find(b => samePhone(b.customer_phone, phone));
            if (existingByPhone && !newBooking.customer_name) {
                setNewBooking(prev => ({
                    ...prev,
                    customer_name: existingByPhone.customer_name,
                    customer_email: existingByPhone.customer_email
                }));
            }

            // Duplicate detection (Phone + Date + Time)
            const duplicate = bookings.find(b =>
                samePhone(b.customer_phone, phone) &&
                b.pickup_date === newBooking.pickup_date &&
                b.pickup_time === newBooking.pickup_time
            );
            setDuplicateFound(duplicate || null);

            // Loyalty check — how many prior (non-cancelled) bookings this
            // phone already has, so admin can proactively offer a discount.
            setLoyaltyCount(bookings.filter(b => samePhone(b.customer_phone, phone) && b.status !== 'cancelled').length);
        } else {
            setDuplicateFound(null);
            setLoyaltyCount(0);
        }

        // 2. Auto-fill by email (exact match, only if phone hasn't already matched)
        const email = newBooking.customer_email?.trim().toLowerCase() || '';
        if (!phone && email.length >= 5 && email.includes('@')) {
            const existingByEmail = bookings.find(b => b.customer_email?.toLowerCase() === email);
            if (existingByEmail && !newBooking.customer_name) {
                setNewBooking(prev => ({
                    ...prev,
                    customer_name: existingByEmail.customer_name,
                    customer_phone: existingByEmail.customer_phone
                }));
            }
        }

        // 3. Name suggestions — names aren't unique, so only suggest (don't
        // silently auto-fill someone else's phone/email off a name match).
        const name = newBooking.customer_name?.trim() || '';
        if (!phone && !email && name.length >= 3) {
            const seenPhones = new Set<string>();
            const matches = bookings.filter(b => {
                if (!b.customer_name?.toLowerCase().includes(name.toLowerCase())) return false;
                if (seenPhones.has(b.customer_phone)) return false;
                seenPhones.add(b.customer_phone);
                return true;
            }).slice(0, 3);
            setNameSuggestions(matches);
        } else {
            setNameSuggestions([]);
        }

    }, [newBooking.customer_phone, newBooking.customer_email, newBooking.customer_name, newBooking.pickup_date, newBooking.pickup_time, isCreating, bookings]);

    // Opens a quick prompt for the details that usually differ on the return
    // leg (date, passengers, luggage, vehicle) instead of silently guessing
    // +7 days and copying the outbound vehicle/passenger count.
    const openReturnTripPrompt = () => {
        if (!selectedBooking) return;
        // No date yet on the outbound trip: suggest a week from today.
        const originalDate = new Date(selectedBooking.pickup_date || ksaToday());
        const suggestedDate = new Date(originalDate);
        suggestedDate.setDate(originalDate.getDate() + 7);

        setReturnTripDraft({
            pickup_date: suggestedDate.toISOString().split('T')[0],
            pickup_time: selectedBooking.pickup_time || '12:00',
            passengers: selectedBooking.passengers || 1,
            luggage: selectedBooking.luggage || 0,
            vehicle_type: selectedBooking.vehicle_type || 'Toyota Camry',
        });
        setShowReturnPrompt(true);
    };

    const generateReturnTrip = () => {
        if (!selectedBooking) return;
        try {
            const newB: Partial<Booking> = {
                customer_name: selectedBooking.customer_name,
                customer_email: selectedBooking.customer_email || '',
                customer_phone: selectedBooking.customer_phone || '',
                pickup_location: selectedBooking.destination,
                destination: selectedBooking.pickup_location,
                pickup_date: returnTripDraft.pickup_date,
                pickup_time: returnTripDraft.pickup_time,
                vehicle_type: returnTripDraft.vehicle_type,
                passengers: returnTripDraft.passengers,
                luggage: returnTripDraft.luggage,
                total_price: selectedBooking.total_price || 0,
                special_requests: `Return trip for booking #${selectedBooking.id.slice(0, 8)}`,
                payment_status: 'unpaid',
                currency: selectedBooking.currency || 'SAR',
                payment_method: selectedBooking.payment_method || 'Cash to Driver',
                status: 'pending',
                has_return_trip: false
            };

            setNewBooking(newB);
            setIsCreating(true);
            setShowReturnPrompt(false);
            setSelectedBooking(null);
        } catch (err) {
            console.error(err);
        }
    };

    // Book Again: open Create Booking already filled from an old booking.
    const bookAgain = (b: Booking, reverse = false) => {
        setNewBooking({ ...blankNewBooking(), ...rebookFields(b, reverse) });
        setSelectedBooking(null);
        setIsEditing(false);
        setIsCreating(true);
    };

    // Earlier trips of the number typed in Create Booking, newest first,
    // one per route, so a repeat booking is one click.
    const pastTrips = (() => {
        if (!isCreating) return [] as Booking[];
        const phone = newBooking.customer_phone?.trim() || '';
        if (phoneKey(phone).length < 7) return [] as Booking[];
        const seen: string[] = [];
        return bookings
            .filter(b => samePhone(b.customer_phone, phone))
            .sort((a, b) => (b.pickup_date || '').localeCompare(a.pickup_date || ''))
            .filter(b => {
                const k = `${b.pickup_location}|${b.destination}|${b.vehicle_type}`.toLowerCase();
                if (seen.indexOf(k) >= 0) return false;
                seen.push(k);
                return true;
            })
            .slice(0, 4);
    })();

    const updateStatus = async (id: string, newStatus: string) => {
        try {
            const { error } = await supabase
                .from('bookings')
                .update({ status: newStatus })
                .eq('id', id);

            if (error) throw error;

            // Update local state
            setBookings(bookings.map(b =>
                b.id === id ? { ...b, status: newStatus as any } : b
            ));

            // Allow updating status from the detail view too
            if (selectedBooking && selectedBooking.id === id) {
                setSelectedBooking({ ...selectedBooking, status: newStatus as any });
                setEditedBooking({ ...(editedBooking as Booking), status: newStatus as any });
            }

            // Send Email Notification
            const booking = bookings.find(b => b.id === id);
            if (booking && ['quote_sent', 'confirmed', 'in_progress', 'cancelled', 'completed'].includes(newStatus)) {
                adminFetch('/api/send-status-email', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        bookingId: booking.id,
                        status: newStatus,
                        customerEmail: booking.customer_email,
                        customerName: booking.customer_name,
                        totalPrice: booking.total_price,
                        currency: booking.currency || 'SAR'
                    })
                }).catch(err => console.error('Failed to send status email:', err));
            }

        } catch (error) {
            console.error('Error updating status:', error);
        }
    };

    const deleteBooking = async (id: string) => {
        if (!confirm('Are you sure you want to delete this booking? This action cannot be undone.')) return;

        try {
            const response = await adminFetch(`/api/admin/bookings/${id}`, {
                method: 'DELETE',
            });

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.error || 'Failed to delete');
            }

            setBookings(bookings.filter(b => b.id !== id));
            if (selectedBooking?.id === id) {
                setSelectedBooking(null);
                setIsEditing(false);
            }
        } catch (error) {
            console.error('Error deleting booking:', error);
            alert('Failed to delete booking. Ensure you have the right permissions.');
        }
    };

    // Auto-suggest Price as user fills trip details
    useEffect(() => {
        if (!isCreating) return;
        if (newBooking.pickup_location && newBooking.destination && newBooking.vehicle_type) {
            const price = getResolvedPrice(
                newBooking.pickup_location, 
                newBooking.destination, 
                newBooking.vehicle_type,
                !!newBooking.has_return_trip
            );
            if (price && price !== newBooking.total_price) {
                setNewBooking(prev => ({ ...prev, total_price: price }));
            }
        }
    }, [newBooking.pickup_location, newBooking.destination, newBooking.vehicle_type, newBooking.has_return_trip, isCreating, dbPrices]);

    // Trip fields the client actually sees — used to decide whether an edit
    // is worth emailing them about. Internal-only fields (notes, tags, driver
    // details which have their own dedicated email) are excluded on purpose.
    const CLIENT_FACING_FIELDS: { key: keyof Booking; label: string }[] = [
        { key: 'pickup_location', label: 'Pickup Location' },
        { key: 'destination', label: 'Destination' },
        { key: 'pickup_date', label: 'Pickup Date' },
        { key: 'pickup_time', label: 'Pickup Time' },
        { key: 'trip_end_date', label: 'Trip End Date' },
        { key: 'duration_hours', label: 'Duration (hours)' },
        { key: 'vehicle_type', label: 'Vehicle' },
        { key: 'flight_number', label: 'Flight Number' },
        { key: 'total_price', label: 'Price' },
        { key: 'return_date', label: 'Return Date' },
        { key: 'return_time', label: 'Return Time' },
        { key: 'return_pickup_location', label: 'Return Pickup Location' },
        { key: 'return_destination', label: 'Return Drop-off Location' },
        { key: 'passengers', label: 'Passengers' },
    ];

    // '10:00' and '10:00:00' are the same time; '' and null are both empty.
    const sameClientValue = (key: keyof Booking, a: unknown, b: unknown) => {
        const norm = (v: unknown) => (v === null || v === undefined ? '' : String(v));
        if (key === 'pickup_time' || key === 'return_time') return norm(a).slice(0, 5) === norm(b).slice(0, 5);
        if (key === 'total_price' || key === 'passengers' || key === 'duration_hours') return Number(a || 0) === Number(b || 0);
        return norm(a).trim() === norm(b).trim();
    };

    // "Save & Email Client": after an edit, send the client the right email
    // for where the booking is - an updated quote while it is still a quote,
    // otherwise a "booking updated" email - with what changed on top.
    const emailClientAfterSave = async (before: Booking, after: Booking) => {
        if (!after.customer_email) {
            alert('Saved ✓\n\nNo email address on this booking, so nothing was sent.');
            return;
        }
        const changes = CLIENT_FACING_FIELDS
            .filter(f => !sameClientValue(f.key, before[f.key], after[f.key]))
            .map(f => ({ field: f.label, oldValue: before[f.key] ?? null, newValue: after[f.key] ?? null }));
        const isQuoteStage = after.status === 'pending' || after.status === 'quote_sent';
        const hasPrice = !!after.total_price || readVehicleOptions(after.vehicle_options).some(o => o.price > 0);

        try {
            let res: Response;
            let what: string;
            if (isQuoteStage) {
                if (!hasPrice) {
                    alert('Saved ✓\n\nNo price on this booking yet, so the quote was not emailed. Add a price (or vehicle options) and use Send Quote Email.');
                    return;
                }
                what = changes.length ? 'Updated quote' : 'Quote';
                res = await adminFetch('/api/send-quote-email', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ booking: after, currency: after.currency || 'SAR', changes }),
                });
            } else if (changes.length) {
                what = 'Booking update';
                res = await adminFetch('/api/send-update-email', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ bookingId: after.id, customerEmail: after.customer_email, customerName: after.customer_name, currency: after.currency || 'SAR', changes }),
                });
            } else {
                alert('Saved ✓\n\nNothing the client sees was changed (pickup, date/time, vehicle, price, passengers...), so no email was sent.');
                return;
            }
            if (res.status === 401) throw new Error('Your admin login has expired. Please log in again.');
            if (!res.ok) {
                const body = await res.json().catch(() => ({}));
                throw new Error(body.error || `HTTP ${res.status}`);
            }
            alert(`Saved ✓\n\n${what} emailed to ${after.customer_email}${changes.length ? `\nChanged: ${changes.map(c => c.field).join(', ')}` : ''}`);
        } catch (e) {
            alert(`Saved ✓, but the email was NOT sent:\n${e instanceof Error ? e.message : e}\n\nThe reason is also in Email Activity.`);
        } finally {
            await refreshSelectedBooking(after.id).catch(() => {});
        }
    };

    // Customer chose one of the quoted vehicles: mark it Selected (others stay
    // for reference) and make it the booking's vehicle and price.
    const [savingOption, setSavingOption] = useState(false);
    const saveVehicleOptions = async (next: Booking): Promise<Booking> => {
        const { id, created_at, status, ...b } = next;
            const response = await adminFetch(`/api/admin/bookings/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...b,
                    trip_end_date: b.trip_end_date || null,
                    return_date: b.has_return_trip ? (b.return_date || null) : null,
                    return_time: b.has_return_trip ? (b.return_time || null) : null,
                    return_pickup_location: b.has_return_trip ? (b.return_pickup_location || null) : null,
                    return_destination: b.has_return_trip ? (b.return_destination || null) : null,
                    itinerary_legs: b.itinerary_legs && b.itinerary_legs.length > 0 ? b.itinerary_legs : null,
                    additional_stops: b.additional_stops && b.additional_stops.length > 0 ? b.additional_stops : null,
                    vehicle_options: cleanVehicleOptions(b.vehicle_options),
                }),
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(result.fieldErrors ? Object.values(result.fieldErrors).join(' ') : (result.error || 'Failed to save'));
            }
            const updated: Booking = result.booking;
            warnIfOptionsNotSaved(b.vehicle_options, updated);
            setBookings(prev => prev.map(x => x.id === id ? updated : x));
            setSelectedBooking(updated);
            setEditedBooking(updated);
            return updated;
    };

    const selectVehicleOption = async (optionId: string | null) => {
        if (!selectedBooking) return;
        setSavingOption(true);
        try {
            await saveVehicleOptions(applySelectedOption(selectedBooking, readVehicleOptions(selectedBooking.vehicle_options), optionId));
        } catch (error) {
            alert(error instanceof Error ? error.message : 'Failed to save the selected option.');
        } finally {
            setSavingOption(false);
        }
    };

    // Client asked for one car, we offer another: save the offer on the
    // booking, then email it or open WhatsApp. The client accepts it on the
    // normal quote link, which makes it the booking's vehicle and price.
    const [suggestFor, setSuggestFor] = useState<Booking | null>(null);
    const [sendingSuggestion, setSendingSuggestion] = useState(false);
    const sendSuggestion = async (options: VehicleOption[], note: string, channel: SuggestChannel) => {
        if (!suggestFor) return;
        // Opened before any waiting, otherwise the browser blocks the popup.
        const waTab = channel === 'whatsapp' ? window.open('', '_blank') : null;
        setSendingSuggestion(true);
        let saved = false;
        try {
            const updated = await saveVehicleOptions({ ...suggestFor, vehicle_options: options });
            if (!('vehicle_options' in updated)) throw new Error('The suggested car could not be stored.');
            saved = true;
            if (channel === 'email') {
                const res = await adminFetch('/api/send-quote-email', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ booking: updated, currency: updated.currency || 'SAR', suggestionNote: note }),
                });
                if (res.status === 401) throw new Error('Your admin login has expired. Please log in again.');
                if (!res.ok) {
                    const body = await res.json().catch(() => ({}));
                    throw new Error(body.error || `HTTP ${res.status}`);
                }
            } else {
                const url = `https://wa.me/${waNumber(updated.customer_phone)}?text=${encodeURIComponent(suggestionText(updated, options, note))}`;
                if (waTab) { waTab.opener = null; waTab.location.href = url; }
                else window.location.href = url;
            }
            // Status only, without updateStatus(): that would email a second
            // quote showing the old car's price.
            if (updated.status === 'pending') {
                const { error } = await supabase.from('bookings').update({ status: 'quote_sent' }).eq('id', updated.id);
                if (error) console.error('Suggestion sent, status not updated:', error);
                else setEditedBooking(prev => prev && prev.id === updated.id ? { ...prev, status: 'quote_sent' } : prev);
            }
            await refreshSelectedBooking(updated.id);
            setSuggestFor(null);
            if (channel === 'email') alert(`Suggestion emailed to ${updated.customer_email} ✓`);
        } catch (e) {
            if (waTab) waTab.close();
            alert(`${saved ? 'The suggestion was saved, but NOT sent' : 'The suggestion was not saved'}:\n${e instanceof Error ? e.message : e}`);
        } finally {
            setSendingSuggestion(false);
        }
    };

    const saveDetails = async (emailClient = false) => {
        if (!editedBooking) return;
        const before = selectedBooking;
        const { valid, fieldErrors } = validateRoundTrip(editedBooking, { lenient: true });
        if (!valid) {
            setBookingFieldErrors(fieldErrors);
            return;
        }
        try {
            const { id, created_at, status, ...updateData } = editedBooking;
            const response = await adminFetch(`/api/admin/bookings/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...updateData,
                    trip_end_date: updateData.trip_end_date || null,
                    return_date: updateData.has_return_trip ? (updateData.return_date || null) : null,
                    return_time: updateData.has_return_trip ? (updateData.return_time || null) : null,
                    return_pickup_location: updateData.has_return_trip ? (updateData.return_pickup_location || null) : null,
                    return_destination: updateData.has_return_trip ? (updateData.return_destination || null) : null,
                    itinerary_legs: (updateData.itinerary_legs && updateData.itinerary_legs.length > 0) ? updateData.itinerary_legs : null,
                    additional_stops: (updateData.additional_stops && updateData.additional_stops.length > 0) ? updateData.additional_stops : null,
                    ...('vehicle_options' in updateData ? { vehicle_options: cleanVehicleOptions(updateData.vehicle_options) } : {}),
                }),
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) {
                if (result.fieldErrors) {
                    setBookingFieldErrors(result.fieldErrors);
                    // Inline red text under a field can be scrolled off-screen
                    // in this long panel — an alert guarantees the admin
                    // actually sees why Save didn't go through.
                    alert('Please fix the following before saving: ' + Object.values(result.fieldErrors).join(' '));
                    return;
                }
                throw new Error(result.error || 'Failed to update booking details.');
            }
            const updated: Booking = result.booking;
            warnIfOptionsNotSaved(cleanVehicleOptions(updateData.vehicle_options), updated);
            setBookingFieldErrors({});

            // Update local state
            setBookings(bookings.map(b => b.id === id ? updated : b));
            setSelectedBooking(updated);
            setIsEditing(false);

            // Email the client ONLY when the admin pressed "Save & Email
            // Client". Plain "Save" never emails anyone.
            if (emailClient && before) {
                await emailClientAfterSave(before, updated);
            }
        } catch (error) {
            console.error('Error updating booking details:', error);
            alert("Failed to update booking details.");
        }
    };

    const saveNewBooking = async () => {
        const { valid, fieldErrors } = validateRoundTrip(newBooking, { lenient: true });
        if (!valid) {
            setBookingFieldErrors(fieldErrors);
            return;
        }
        try {
            const response = await adminFetch('/api/booking/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...newBooking,
                    trip_end_date: newBooking.trip_end_date || null,
                    destination: newBooking.destination?.trim() || (newBooking.trip_type === 'hourly' ? 'As Directed (Hourly Hire)' : newBooking.destination),
                    return_date: newBooking.has_return_trip ? (newBooking.return_date || null) : null,
                    return_time: newBooking.has_return_trip ? (newBooking.return_time || null) : null,
                    return_pickup_location: newBooking.has_return_trip ? (newBooking.return_pickup_location || null) : null,
                    return_destination: newBooking.has_return_trip ? (newBooking.return_destination || null) : null,
                    itinerary_legs: (newBooking.itinerary_legs && newBooking.itinerary_legs.length > 0) ? newBooking.itinerary_legs : null,
                    additional_stops: (newBooking.additional_stops && newBooking.additional_stops.length > 0) ? newBooking.additional_stops : null,
                    vehicle_options: cleanVehicleOptions(newBooking.vehicle_options),
                    // Admin-created bookings don't auto-email the customer today.
                    sendCustomerEmail: false,
                }),
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) {
                if (result.fieldErrors) {
                    setBookingFieldErrors(result.fieldErrors);
                    // Inline red text under a field can be scrolled off-screen
                    // in this long panel — an alert guarantees the admin
                    // actually sees why Create Booking didn't go through
                    // (e.g. missing Recipient Name/Phone/Item Type on a
                    // Delivery booking).
                    alert('Please fix the following before creating: ' + Object.values(result.fieldErrors).join(' '));
                    return;
                }
                throw new Error(result.error || 'Failed to create booking.');
            }
            setBookingFieldErrors({});

            if (result.booking) {
                warnIfOptionsNotSaved(cleanVehicleOptions(newBooking.vehicle_options), result.booking);
                setBookings([result.booking, ...bookings]);
                setIsCreating(false);
                // Reset new booking state
                setNewBooking(blankNewBooking());
                alert('Booking created successfully!');
            }
        } catch (error) {
            console.error('Error creating booking:', error);
            alert(error instanceof Error && error.message ? error.message : 'Failed to create booking.');
        }
    };

    const openBookingDetails = (booking: Booking) => {
        setSelectedBooking(booking);
        setEditedBooking(booking);
        setIsEditing(false);
        setFlightStatusResult(null);
    };

    // /admin/bookings/?open=<id> (e.g. from Hourly Jobs) opens that booking once loaded.
    useEffect(() => {
        if (!bookings.length || typeof window === 'undefined') return;
        const id = new URLSearchParams(window.location.search).get('open');
        if (!id) return;
        const b = bookings.find(x => x.id === id);
        if (b) openBookingDetails(b);
        window.history.replaceState(null, '', window.location.pathname);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [bookings.length]);

    // Clicking anywhere on a booking row/card opens it, so the details are
    // never hidden behind the Actions column on smaller screens. Clicks on
    // the row's own controls (buttons, links, checkbox, status dropdown,
    // including its portalled options) keep doing their own thing.
    const openFromRow = (e: React.MouseEvent, booking: Booking) => {
        const target = e.target as HTMLElement;
        if (!e.currentTarget.contains(target)) return; // event bubbled from a portal (e.g. status dropdown)
        if (target.closest('button, a, input, select, textarea, label, [role="option"], [role="listbox"], [role="combobox"], .cursor-copy')) return;
        if (window.getSelection()?.toString()) return; // user is selecting text to copy
        openBookingDetails(booking);
    };

    const checkFlightStatus = async (flightNumber: string) => {
        setCheckingFlight(true);
        setFlightStatusResult(null);
        try {
            const res = await adminFetch(`/api/check-flight-status?flight=${encodeURIComponent(flightNumber)}`);
            const data = await res.json();
            setFlightStatusResult(data);
        } catch (err) {
            setFlightStatusResult({ error: 'lookup_failed', message: 'Failed to check flight status.' });
        } finally {
            setCheckingFlight(false);
        }
    };

    // Deep-link support: /admin/bookings?openId=<id> (used by the Dashboard's
    // Today/Tomorrow schedule so clicking a trip opens its detail directly).
    useEffect(() => {
        if (bookings.length === 0) return;
        const openId = new URLSearchParams(window.location.search).get('openId');
        if (!openId) return;
        const target = bookings.find(b => b.id === openId);
        if (target) openBookingDetails(target);
        // Clear ?openId without a Next navigation: a router.replace here re-renders
        // the page and closes the panel that was just opened.
        window.history.replaceState(window.history.state, '', '/admin/bookings/');
    }, [bookings]);

    // Vehicle dropdown source — the hardcoded list plus any car type added
    // from the Pricing page (hourly_rates / pricing_rules), so a new car
    // type is immediately bookable without a code change.
    const dynamicVehicleOptions = [
        ...VEHICLE_CATEGORIES,
        ...Array.from(new Set([
            ...VEHICLE_OPTIONS,
            ...Object.keys(hourlyRates),
            ...Object.values(dbPrices).flatMap(routeVehicles => Object.keys(routeVehicles)),
        ])).filter(v => !VEHICLE_CATEGORIES.includes(v)).sort(),
    ];

    // Filter Logic
    const filteredBookings = bookings.filter(booking => {
        const matchesSearch =
            booking.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            booking.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
            booking.customer_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            booking.tags?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            booking.customer_phone?.toLowerCase().includes(searchTerm.toLowerCase());

        // Status Filter
        let matchesStatus = true;
        const today = ksaToday();
        if (statusFilter === 'today') {
            matchesStatus = tripDates(booking).includes(today);
        } else if (statusFilter === 'upcoming') {
            matchesStatus = tripDates(booking).some(d => d > today);
        } else if (statusFilter !== 'all') {
            matchesStatus = booking.status === statusFilter;
        }

        // Payment Filter
        let matchesPayment = true;
        if (paymentFilter !== 'all') {
            matchesPayment = booking.payment_status === paymentFilter;
        }

        // Trip Type Filter
        let matchesTripType = true;
        if (tripTypeFilter === 'hourly') {
            matchesTripType = booking.trip_type === 'hourly';
        } else if (tripTypeFilter === 'contract') {
            matchesTripType = !!booking.contract_id;
        } else if (tripTypeFilter === 'point_to_point') {
            matchesTripType = booking.trip_type !== 'hourly';
        }

        // Booking Type Filter — Passenger vs Delivery
        let matchesBookingType = true;
        if (bookingTypeFilter === 'delivery') {
            matchesBookingType = booking.booking_type === 'delivery';
        } else if (bookingTypeFilter === 'passenger') {
            matchesBookingType = booking.booking_type !== 'delivery';
        }

        // Any trip of a multi-trip booking inside the range counts.
        const dateInRange = (!startDate && !endDate) ||
                          tripDates(booking).some(d => (!startDate || d >= startDate) && (!endDate || d <= endDate));

        return matchesSearch && matchesStatus && matchesPayment && matchesTripType && matchesBookingType && dateInRange;
    }).sort((a, b) => {
        if (!sortConfig) return 0;
        const { key, direction } = sortConfig;
        const aVal = a[key] ?? '';
        const bVal = b[key] ?? '';
        if (aVal < bVal) return direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return direction === 'asc' ? 1 : -1;
        return 0;
    });

    const totalPages = Math.ceil(filteredBookings.length / itemsPerPage);
    const paginatedBookings = filteredBookings.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    const requestSort = (key: keyof Booking) => {
        let direction: 'asc' | 'desc' = 'asc';
        if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });
    };

    const bulkUpdateStatus = async (newStatus: string) => {
        if (!selectedIds.length) return;
        if (!confirm(`Are you sure you want to update ${selectedIds.length} bookings to ${newStatus}?`)) return;

        try {
            const { error } = await supabase
                .from('bookings')
                .update({ status: newStatus })
                .in('id', selectedIds);

            if (error) throw error;

            setBookings(bookings.map(b => 
                selectedIds.includes(b.id) ? { ...b, status: newStatus as any } : b
            ));
            setSelectedIds([]);
            alert('Bulk update successful!');
        } catch (error) {
            console.error('Error in bulk update:', error);
            alert('Failed to update bookings.');
        }
    };

    const bulkDelete = async () => {
        if (!selectedIds.length) return;
        if (!confirm(`CAUTION: Are you sure you want to DELETE ${selectedIds.length} bookings? This cannot be undone.`)) return;

        try {
            const { error } = await supabase
                .from('bookings')
                .delete()
                .in('id', selectedIds);

            if (error) throw error;

            setBookings(bookings.filter(b => !selectedIds.includes(b.id)));
            setSelectedIds([]);
            alert('Bulk delete successful!');
        } catch (error) {
            console.error('Error in bulk delete:', error);
            alert('Failed to delete bookings.');
        }
    };


    const getStatusColor = (status: string) => {
        switch (status) {
            case 'pending':     return 'bg-amber-100 text-amber-800 border-amber-200';
            case 'quote_sent':  return 'bg-blue-100 text-blue-800 border-blue-200';
            case 'confirmed':   return 'bg-emerald-100 text-emerald-800 border-emerald-200';
            case 'in_progress': return 'bg-purple-100 text-purple-800 border-purple-200';
            case 'completed':   return 'bg-sky-100 text-sky-800 border-sky-200';
            case 'cancelled':   return 'bg-rose-100 text-rose-800 border-rose-200';
            default:            return 'bg-gray-100 text-gray-800 border-gray-200';
        }
    };

    const getPaymentStatusColor = (status: string) => {
        switch (status) {
            case 'paid': return 'bg-green-100 text-green-800 border-green-200';
            case 'unpaid': return 'bg-red-100 text-red-800 border-red-200';
            case 'partial': return 'bg-blue-100 text-blue-800 border-blue-200';
            case 'refunded': return 'bg-gray-100 text-gray-800 border-gray-200';
            default: return 'bg-gray-100 text-gray-800 border-gray-200';
        }
    };

    const itemTypeLabel = (booking: Booking) => DELIVERY_ITEM_TYPES.find(it => it.value === booking.item_type)?.label || booking.item_type || 'Item';

    const shareB2BOptions = (booking: Booking) => {
        const isDelivery = booking.booking_type === 'delivery';
        const loadLine = isDelivery ? `*Item:* ${itemTypeLabel(booking)} × ${booking.item_count || 1}` : `*Pax:* ${booking.passengers} | *Bags:* ${booking.luggage}`;
        const text = `${isDelivery ? '*B2B DELIVERY Request*' : '*B2B Booking Request*'} \n\n*Ref:* #${booking.id.slice(0, 8).toUpperCase()}\n*From:* ${booking.pickup_location}\n*To:* ${booking.destination}\n*Date:* ${booking.pickup_date} at ${booking.pickup_time}\n*Vehicle:* ${booking.vehicle_type}\n${loadLine}\n\n*Notes:* ${booking.special_requests || 'N/A'}\n\nPlease confirm if you can cover this.`;

        navigator.clipboard.writeText(text).then(() => {
            alert('B2B details copied to clipboard!');
        });
    };

    // All trips of a multi-trip booking, as its own paragraph; empty otherwise.
    const tripsBlock = (booking: Booking) => {
        const t = itineraryText(booking);
        return t ? `\n\n${t}\n` : '';
    };

    const shareClientDetails = (booking: Booking) => {
        const isDelivery = booking.booking_type === 'delivery';
        const hourlyLine = !isDelivery && booking.trip_type === 'hourly' ? `\n*Duration:* ${booking.duration_hours || '?'} hours (Hourly Hire)` : '';
        const contractLine = booking.contract_id ? `\n*Contract:* Recurring Monthly Client` : '';
        const loadLine = isDelivery
            ? `*Recipient:* ${booking.recipient_name || '—'} (${booking.recipient_phone || '—'})\n*Item:* ${itemTypeLabel(booking)} × ${booking.item_count || 1}`
            : `*Pax:* ${booking.passengers} | *Bags:* ${booking.luggage}`;
        const text = `${isDelivery ? '*DELIVERY Details (Sender)*' : '*Booking Details (Client)*'} \n\n*Ref:* #${booking.id.slice(0, 8).toUpperCase()}\n*${isDelivery ? 'Sender' : 'Client'}:* ${booking.customer_name}\n*Phone:* ${booking.customer_phone}\n*Pickup:* ${booking.pickup_location}\n*Dropoff:* ${booking.destination}\n*Date:* ${booking.pickup_date} at ${booking.pickup_time}${hourlyLine}${contractLine}${tripsBlock(booking)}\n*Vehicle:* ${booking.vehicle_type}\n${loadLine}\n\n*Fare:* ${booking.currency || 'SAR'} ${booking.total_price || 'Confirming'}\n\n*Notes:* ${booking.special_requests || 'N/A'}\n\nThank you for choosing Taxi Service KSA.`;

        navigator.clipboard.writeText(text).then(() => {
            alert('Client details copied to clipboard!');
        });
    };

    const sendWhatsAppHello = (booking: Booking) => {
        const isDelivery = booking.booking_type === 'delivery';
        const returnText = !isDelivery && hasStructuredReturnLeg(booking)
            ? ` (Round Trip 🔄 — returning ${booking.return_date}${booking.return_time ? ` at ${formatTime12h(booking.return_time)}` : ''})`
            : !isDelivery && booking.has_return_trip ? " (Including Round Trip 🔄)" : "";
        const childSeatText = !isDelivery && booking.child_seats ? ` (With ${booking.child_seats} Child Seat(s) 👶)` : "";
        const contractText = booking.contract_id ? " — as part of your Monthly Contract 📋" : "";
        const tripDescription = !isDelivery && booking.trip_type === 'hourly'
            ? `from *${booking.pickup_location}* for *${booking.duration_hours || '?'} hours* (Hourly Hire ⏱)`
            : `from *${booking.pickup_location}* to *${booking.destination}*`;

        const text = isDelivery ? `Hello ${booking.customer_name}! 📦 *Taxi Service KSA* here.

We have received your DELIVERY request (${itemTypeLabel(booking)}) ${tripDescription} on *${booking.pickup_date}*, for recipient *${booking.recipient_name || '—'}*${contractText}.

Our team is reviewing the availability and will send you the quotation shortly. Thank you!` : `Hello ${booking.customer_name}! 🚕 *Taxi Service KSA* here.

We have received your booking request ${tripDescription} on *${booking.pickup_date}*${returnText}${childSeatText}${contractText}.${tripsBlock(booking)}

Our team is reviewing the availability and will send you the quotation shortly. Thank you!`;
        openWhatsApp(booking.customer_phone, text);
    };

    const sendWhatsAppDriver = (booking: Booking) => {
        const isDelivery = booking.booking_type === 'delivery';
        const driverName = booking.driver_name || "[Assign Driver]";
        const vehicle = booking.actual_vehicle || booking.vehicle_type;
        const text = isDelivery ? `Hi ${booking.customer_name}! Your DELIVERY for *${booking.pickup_date} at ${booking.pickup_time}* is confirmed. ✅

🚗 *Vehicle:* ${vehicle}
👤 *Driver:* ${driverName}
📍 *Pickup:* ${booking.pickup_location}
📦 *Item:* ${itemTypeLabel(booking)} × ${booking.item_count || 1}
👤 *Recipient:* ${booking.recipient_name || '—'} (${booking.recipient_phone || '—'})

Your professional driver will contact you shortly via WhatsApp/Call. Thank you for choosing *Taxi Service KSA*!` : `Hi ${booking.customer_name}! Your trip for *${booking.pickup_date} at ${booking.pickup_time}* is confirmed. ✅

🚗 *Vehicle:* ${vehicle}
👤 *Driver:* ${driverName}
📍 *Pickup:* ${booking.pickup_location}
📦 *Luggage:* ${booking.luggage} Bags

Your professional chauffeur will contact you shortly via WhatsApp/Call. Have a safe journey with *Taxi Service KSA*!`;
        openWhatsApp(booking.customer_phone, text);
    };

    const sendWhatsAppPrice = (booking: Booking) => {
        const isDelivery = booking.booking_type === 'delivery';
        const hasReturn = !isDelivery && (booking.has_return_trip || booking.special_requests?.includes('RETURN TRIP'));
        const tripNote = !isDelivery && booking.trip_type === 'hourly'
            ? `(Hourly Hire — ${booking.duration_hours || '?'} hours)`
            : hasReturn ? '(Round Trip Included)' : '';
        const contractNote = booking.contract_id ? '\n\n📋 This trip is part of your active Monthly Contract.' : '';

        const opts = readVehicleOptions(booking.vehicle_options);
        if (isSuggestionOpen(opts)) {
            openWhatsApp(booking.customer_phone, suggestionText(booking, opts));
            return;
        }
        if (opts.length > 1 && !opts.some(o => o.selected)) {
            openWhatsApp(booking.customer_phone, `Hi ${booking.customer_name}! Here are the vehicle options for your trip *${booking.pickup_location} → ${booking.destination}* on ${booking.pickup_date}. These are alternatives for the *same trip*, please choose one:${tripsBlock(booking)}

${vehicleOptionsText(opts)}

Reply with the option number to confirm. *Taxi Service KSA*`);
            return;
        }

        const text = `Hi ${booking.customer_name}! The total fare for your ${isDelivery ? 'delivery' : 'trip'} is *${booking.currency || 'SAR'} ${booking.total_price || 0}* ${tripNote}.${contractNote}${tripsBlock(booking)}

💳 *Payment Status:* ${(booking.payment_status || 'unpaid').toUpperCase()}

Please let us know if you would like to proceed with the booking. *Taxi Service KSA*`;
        openWhatsApp(booking.customer_phone, text);
    };

    const openInGoogleMaps = (pickup: string, destination: string) => {
        const url = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(pickup)}&destination=${encodeURIComponent(destination)}`;
        window.open(url, '_blank');
    };

    const openWhatsApp = (phone: string, text: string = "") => {
        if (!phone) return;
        // Basic phone normalization
        let cleanPhone = phone.replace(/[^\d]/g, "");
        if (!cleanPhone.startsWith("966") && cleanPhone.length === 9) {
            cleanPhone = "966" + cleanPhone;
        } else if (!cleanPhone.startsWith("966") && cleanPhone.length === 10 && cleanPhone.startsWith("0")) {
            cleanPhone = "966" + cleanPhone.substring(1);
        }
        
        const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
        window.open(url, '_blank');
    };

    const getResolvedPrice = (from: string, to: string, vehicle: string, isRoundTrip: boolean = false) => {
        const normalizeLocationLocal = (loc: string) => {
            const locations = ['Jeddah', 'Makkah', 'Madinah', 'Taif', 'Riyadh', 'Yanbu'];
            const lower = loc.toLowerCase();
            for (const city of locations) {
                if (lower.includes(city.toLowerCase())) return city.toLowerCase();
            }
            return null;
        };
        const loc1 = normalizeLocationLocal(from);
        const loc2 = normalizeLocationLocal(to);
        if (loc1 && loc2 && vehicle) {
            const routeKey = [loc1, loc2].sort().join('-');
            const routeKeyDirect = `${loc1}-${loc2}`;
            
            const dbRouteRules = dbPrices[routeKey] || dbPrices[routeKeyDirect];
            if (dbRouteRules) {
                const matchingVehicle = Object.keys(dbRouteRules).find(key => 
                    key.toLowerCase().includes(vehicle.toLowerCase()) || 
                    vehicle.toLowerCase().includes(key.toLowerCase())
                );
                if (matchingVehicle && dbRouteRules[matchingVehicle]) {
                    const basePrice = dbRouteRules[matchingVehicle];
                    return isRoundTrip ? basePrice * 2 : basePrice;
                }
            }
        }
        return getPrice(from, to, vehicle, isRoundTrip);
    };

    const suggestPrice = (from: string, to: string, vehicle: any, target: 'new' | 'edit') => {
        const isRoundTrip = target === 'new' ? !!newBooking.has_return_trip : !!editedBooking?.has_return_trip;
        const price = getResolvedPrice(from, to, vehicle, isRoundTrip);
        if (price) {
            if (target === 'new') {
                setNewBooking({ ...newBooking, total_price: price });
            } else if (editedBooking) {
                setEditedBooking({ ...editedBooking, total_price: price });
            }
        } else {
            alert("No standard pricing found for this route and vehicle. Please set price manually.");
        }
    };

    const resendEmail = async (booking: Booking) => {
        try {
            const response = await adminFetch('/api/send-status-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    bookingId: booking.id,
                    status: booking.status,
                    customerEmail: booking.customer_email,
                    customerName: booking.customer_name
                })
            });

            if (response.ok) {
                alert('Email notification resent successfully!');
                await refreshSelectedBooking(booking.id);
            } else {
                throw new Error('Failed to send');
            }
        } catch (error) {
            console.error('Error resending email:', error);
            alert('Failed to resend email. Please check server logs.');
        }
    };

    const refreshSelectedBooking = async (id: string) => {
        const { data } = await supabase.from('bookings').select('*').eq('id', id).single();
        if (data) {
            setSelectedBooking(data);
            setBookings(prev => prev.map(b => b.id === id ? data : b));
        }
    };

    const sendQuoteEmail = async (booking: Booking) => {
        if (!booking.total_price && !readVehicleOptions(booking.vehicle_options).some(o => o.price > 0)) {
            alert('Please set a price (or add vehicle options with prices) before sending the quote.');
            return;
        }
        setSendingQuote(true);
        setQuoteSent(false);
        try {
            const res = await adminFetch('/api/send-quote-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    booking,
                    currency: booking.currency || 'SAR',
                    additionalEmails: ccEmails.split(',').map(e => e.trim()).filter(e => e.includes('@')),
                }),
            });
            if (res.status === 401) throw new Error('Your admin login has expired. Please log out and log in again, then send the quote.');
            if (!res.ok) {
                const body = await res.json().catch(() => ({}));
                throw new Error(`Failed to send quote email${body.error ? `: ${body.error}` : ''}. The reason is also shown in Email Activity.`);
            }
            setQuoteSent(true);
            await refreshSelectedBooking(booking.id);
            setTimeout(() => setQuoteSent(false), 4000);
        } catch (e) {
            alert(e instanceof Error ? e.message : 'Failed to send quote email. Please try again.');
            await refreshSelectedBooking(booking.id).catch(() => {});
        } finally {
            setSendingQuote(false);
        }
    };

    // markPaid is explicit and admin-confirmed (see the Confirm Payment
    // dialog) — this used to always flip payment_status to 'paid' as a
    // silent side effect of sending the receipt, whether or not the
    // customer had actually paid.
    const sendReceiptEmail = async (booking: Booking, markPaid: boolean) => {
        if (!booking.customer_email) {
            alert('No customer email on this booking.');
            return;
        }
        if (!booking.total_price) {
            alert('Please set a price before sending the receipt.');
            return;
        }
        setSendingReceipt(true);
        setReceiptSent(false);
        try {
            const curr = booking.currency || 'SAR';
            const amount = booking.total_price.toFixed(2);
            const refId = `RCP-${booking.id.slice(0, 8).toUpperCase()}`;
            const res = await adminFetch('/api/send-receipt-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    booking,
                    pdfBase64: null,
                    filename: `Receipt-${refId}.pdf`,
                    currency: curr,
                    paymentMethod: booking.payment_method || 'Cash to Driver',
                    amountPaid: amount,
                    textOnly: true,
                }),
            });
            if (!res.ok) throw new Error('Failed');
            if (markPaid) {
                await supabase.from('bookings').update({ payment_status: 'paid' }).eq('id', booking.id);
            }
            setReceiptSent(true);
            await refreshSelectedBooking(booking.id);
            setTimeout(() => setReceiptSent(false), 4000);
        } catch {
            alert('Failed to send receipt. Please try again.');
        } finally {
            setSendingReceipt(false);
        }
    };

    const toggleSelect = (id: string) => {
        setSelectedIds(prev =>
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        );
    };

    const toggleSelectAll = () => {
        if (selectedIds.length === filteredBookings.length) {
            setSelectedIds([]);
        } else {
            setSelectedIds(filteredBookings.map(b => b.id));
        }
    };


    const handleExport = () => {
        const dataToExport = selectedIds.length > 0 
            ? bookings.filter(b => selectedIds.includes(b.id)) 
            : filteredBookings;

        if (dataToExport.length === 0) return;
        
        const headers = ["ID", "Booking Type", "Customer", "Phone", "From", "To", "Date", "Time", "Vehicle", "Price", "Status", "Payment", "Trip Type", "Duration (Hrs)", "Contract", "Recipient", "Recipient Phone", "Item Type", "Item Count"];
        const rows = dataToExport.map(b => [
            b.id,
            b.booking_type === 'delivery' ? 'Delivery' : 'Passenger',
            b.customer_name,
            b.customer_phone,
            b.pickup_location,
            b.destination,
            b.pickup_date,
            b.pickup_time,
            b.vehicle_type,
            b.total_price || 0,
            b.status,
            b.payment_status,
            b.trip_type === 'hourly' ? 'Hourly' : 'Point to Point',
            b.trip_type === 'hourly' ? (b.duration_hours || '') : '',
            b.contract_id ? 'Yes' : 'No',
            b.booking_type === 'delivery' ? (b.recipient_name || '') : '',
            b.booking_type === 'delivery' ? (b.recipient_phone || '') : '',
            b.booking_type === 'delivery' ? (DELIVERY_ITEM_TYPES.find(it => it.value === b.item_type)?.label || b.item_type || '') : '',
            b.booking_type === 'delivery' ? (b.item_count || '') : ''
        ]);
        
        const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `bookings_export_${new Date().toLocaleDateString('en-CA')}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const todayStr = ksaToday();
    // Group by currency instead of summing everything as SAR — a KWD or AED
    // booking's total_price is not directly comparable to a SAR one.
    const todayRevenueByCurrency = bookings
        .filter(b => b.pickup_date === todayStr && !['cancelled', 'pending'].includes(b.status))
        .reduce((acc, b) => {
            const curr = b.currency || 'SAR';
            acc[curr] = (acc[curr] || 0) + (b.total_price || 0);
            return acc;
        }, {} as Record<string, number>);

    const todayActive = bookings.filter(b => b.pickup_date === todayStr && b.status === 'confirmed').length;
    
    const urgentCount = bookings.filter(b => {
        const isToday = b.pickup_date === todayStr;
        const currentTime = ksaNowTime();
        const isOverdue = (b.pickup_date < todayStr || (isToday && b.pickup_time < currentTime)) && b.status === 'pending';
        return isOverdue || (isToday && b.status === 'pending');
    }).length;

    const customerStats = bookings.reduce((acc, b) => {
        if (b.customer_phone) {
            acc[b.customer_phone] = (acc[b.customer_phone] || 0) + 1;
        }
        return acc;
    }, {} as Record<string, number>);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="text-gray-900 p-4 md:p-6 max-w-full xl:max-w-7xl mx-auto w-full">
            <DriverMessageDialog booking={driverMsgBooking} onClose={() => setDriverMsgBooking(null)} />
            <SuggestVehicleDialog booking={suggestFor} vehicles={dynamicVehicleOptions} busy={sendingSuggestion} onClose={() => setSuggestFor(null)} onSend={sendSuggestion} />
            {/* Real-time New Booking Alert */}
            {newBookingAlert && (
                <div className="fixed top-20 right-4 z-50 animate-in fade-in slide-in-from-right-4">
                    <div className="bg-slate-900 text-white p-4 rounded-xl shadow-2xl border border-primary/30 flex items-center gap-4 max-w-sm">
                        <div className="bg-primary/20 p-2 rounded-full">
                            <Bell className="w-5 h-5 text-primary animate-bounce" />
                        </div>
                        <div className="flex-1">
                            <p className="text-sm font-bold">New Booking Received!</p>
                            <p className="text-xs text-slate-400 truncate">{newBookingAlert.customer_name} - {newBookingAlert.pickup_location}</p>
                        </div>
                        <Button size="sm" onClick={() => setNewBookingAlert(null)} variant="ghost" className="h-7 text-slate-400 hover:text-white">
                            Dismiss
                        </Button>
                        <Volume2 className="w-3 h-3 text-slate-600" />
                    </div>
                </div>
            )}

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight text-gray-900 mb-2">
                        Booking Management
                    </h1>
                    <p className="text-gray-500 text-sm">Monitor and process your transport reservations easily.</p>
                </div>
                <div className="flex flex-wrap gap-3">
                    <Button onClick={() => setIsCreating(true)} className="bg-primary text-black hover:bg-black hover:text-white font-bold shadow-sm">
                        <Plus className="mr-2 h-4 w-4" /> New Booking
                    </Button>
                    <Button variant="outline" onClick={handleExport} className="bg-white hover:bg-gray-50 border-gray-200 text-gray-700 shadow-sm">
                        <Download className="mr-2 h-4 w-4" /> Export
                    </Button>
                </div>
            </div>

            {/* Stats Overview */}
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 md:gap-4 mb-8">
                <div className="bg-white border border-gray-200 shadow-sm p-3 md:p-4 rounded-2xl flex items-center gap-3 md:gap-4 min-w-0">
                    <div className="bg-blue-100 p-2 md:p-3 rounded-xl shrink-0"><Users className="w-5 h-5 text-blue-600" /></div>
                    <div className="min-w-0">
                        <p className="text-gray-500 text-[10px] font-bold uppercase tracking-wider">Total Bookings</p>
                        <p className="text-lg xl:text-2xl font-bold whitespace-nowrap text-gray-900">{bookings.length}</p>
                    </div>
                </div>
                <div className="bg-white border border-gray-200 shadow-sm p-3 md:p-4 rounded-2xl flex items-center gap-3 md:gap-4 min-w-0">
                    <div className="bg-emerald-100 p-2 md:p-3 rounded-xl shrink-0"><TrendingUp className="w-5 h-5 text-emerald-600" /></div>
                    <div className="min-w-0">
                        <p className="text-emerald-600 text-[10px] font-bold uppercase tracking-wider">Today's Revenue</p>
                        {Object.keys(todayRevenueByCurrency).length === 0 ? (
                            <p className="text-lg xl:text-2xl font-bold whitespace-nowrap text-emerald-700">SAR 0</p>
                        ) : (
                            Object.entries(todayRevenueByCurrency).map(([curr, amount]) => (
                                <p key={curr} className="text-lg xl:text-2xl font-bold whitespace-nowrap text-emerald-700">{curr} {amount.toLocaleString()}</p>
                            ))
                        )}
                    </div>
                </div>
                <div className="bg-white border border-gray-200 shadow-sm p-3 md:p-4 rounded-2xl flex items-center gap-3 md:gap-4 min-w-0">
                    <div className="bg-indigo-100 p-2 md:p-3 rounded-xl shrink-0"><Activity className="w-5 h-5 text-indigo-600" /></div>
                    <div className="min-w-0">
                        <p className="text-indigo-600 text-[10px] font-bold uppercase tracking-wider">Active Jobs Today</p>
                        <p className="text-lg xl:text-2xl font-bold whitespace-nowrap text-indigo-700">{todayActive}</p>
                    </div>
                </div>
                <div className={`border p-3 md:p-4 rounded-2xl flex items-center gap-3 md:gap-4 min-w-0 shadow-sm transition-all ${urgentCount > 0 ? 'bg-red-50 border-red-200 animate-pulse' : 'bg-white border-gray-200'}`}>
                    <div className={`${urgentCount > 0 ? 'bg-red-200' : 'bg-gray-100'} p-2 md:p-3 rounded-xl shrink-0`}><AlertTriangle className={`w-5 h-5 ${urgentCount > 0 ? 'text-red-700' : 'text-gray-400'}`} /></div>
                    <div className="min-w-0">
                        <p className={`${urgentCount > 0 ? 'text-red-700' : 'text-gray-500'} text-[10px] font-bold uppercase tracking-wider`}>Urgent/Pending</p>
                        <p className={`text-lg xl:text-2xl font-bold whitespace-nowrap ${urgentCount > 0 ? 'text-red-700' : 'text-gray-900'}`}>{urgentCount}</p>
                    </div>
                </div>
            </div>

            {/* Status Tabs for Quick Filtering */}
            <div className="flex gap-2 border-b border-gray-200 pb-px mb-6 overflow-x-auto whitespace-nowrap scrollbar-none bg-white p-2 rounded-xl shadow-sm border">
                {[
                    { value: 'all', label: 'All Bookings', count: bookings.length },
                    { value: 'pending', label: 'Pending', count: bookings.filter(b => b.status === 'pending').length },
                    { value: 'confirmed', label: 'Confirmed', count: bookings.filter(b => b.status === 'confirmed').length },
                    { value: 'quote_sent', label: 'Quote Sent', count: bookings.filter(b => b.status === 'quote_sent').length },
                    { value: 'in_progress', label: 'In Progress', count: bookings.filter(b => b.status === 'in_progress').length },
                    { value: 'completed', label: 'Completed', count: bookings.filter(b => b.status === 'completed').length },
                    { value: 'cancelled', label: 'Cancelled', count: bookings.filter(b => b.status === 'cancelled').length },
                ].map(tab => (
                    <button
                        key={tab.value}
                        onClick={() => setStatusFilter(tab.value)}
                        className={`pb-2.5 pt-1 px-4 text-xs font-bold transition-all relative border-b-2 rounded-t-lg ${
                            statusFilter === tab.value
                                ? 'border-primary text-black bg-primary/5'
                                : 'border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                        }`}
                    >
                        <span className="flex items-center gap-1.5">
                            {tab.label}
                            <span className={`px-2 py-0.5 rounded-full text-[10px] ${
                                statusFilter === tab.value
                                    ? 'bg-primary text-black font-extrabold'
                                    : 'bg-gray-100 text-gray-600'
                            }`}>
                                {tab.count}
                            </span>
                        </span>
                    </button>
                ))}
            </div>

            {/* Filters */}
            <div className="flex flex-col gap-3 mb-6">
                <div className="flex flex-col lg:flex-row gap-3">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                        <Input
                            placeholder="Search by Name, Phone, Email, or ID..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10 bg-white border-gray-200 text-gray-900 placeholder:text-gray-400 focus:border-primary shadow-sm h-11"
                        />
                    </div>
                    <div className="flex flex-wrap gap-2 items-center bg-white border border-gray-200 rounded-lg px-3 py-2 shadow-sm">
                        <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mr-1">Quick</span>
                        <div className="flex gap-1">
                            <Button variant="ghost" size="sm" onClick={() => setQuickDate('today')} className="h-7 px-1.5 text-[10px] font-bold">Today</Button>
                            <Button variant="ghost" size="sm" onClick={() => setQuickDate('tomorrow')} className="h-7 px-1.5 text-[10px] font-bold">Tom</Button>
                            <Button variant="ghost" size="sm" onClick={() => setQuickDate('week')} className="h-7 px-1.5 text-[10px] font-bold">Week</Button>
                        </div>
                        <div className="h-6 w-px bg-gray-200 mx-1 hidden sm:block"></div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">From</span>
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="text-xs bg-transparent border border-gray-200 rounded-md px-2 py-1 focus:ring-0 cursor-pointer w-[130px]"
                            />
                            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">To</span>
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="text-xs bg-transparent border border-gray-200 rounded-md px-2 py-1 focus:ring-0 cursor-pointer w-[130px]"
                            />
                        </div>
                    </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                <div className="min-w-0">
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="bg-white border-gray-200 text-gray-900 shadow-sm">
                            <div className="flex items-center gap-2">
                                <Filter className="w-4 h-4" />
                                <SelectValue placeholder="All Bookings" />
                            </div>
                        </SelectTrigger>
                        <SelectContent className="bg-white border-gray-200 text-gray-900 shadow-sm">
                            <SelectItem value="all">All Bookings</SelectItem>
                            <SelectItem value="today">Today's Pickups</SelectItem>
                            <SelectItem value="upcoming">Upcoming (Tomorrow+)</SelectItem>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="quote_sent">Quote Sent</SelectItem>
                            <SelectItem value="confirmed">Confirmed</SelectItem>
                            <SelectItem value="in_progress">In Progress</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="min-w-0">
                    <Select value={paymentFilter} onValueChange={setPaymentFilter}>
                        <SelectTrigger className="bg-white border-gray-200 text-gray-900 shadow-sm">
                            <div className="flex items-center gap-2">
                                <CreditCard className="w-4 h-4" />
                                <SelectValue placeholder="Payment" />
                            </div>
                        </SelectTrigger>
                        <SelectContent className="bg-white border-gray-200 text-gray-900 shadow-lg">
                            <SelectItem value="all">All Payments</SelectItem>
                            <SelectItem value="unpaid">Unpaid</SelectItem>
                            <SelectItem value="paid">Paid</SelectItem>
                            <SelectItem value="partial">Partial</SelectItem>
                            <SelectItem value="refunded">Refunded</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="min-w-0">
                    <Select value={tripTypeFilter} onValueChange={setTripTypeFilter}>
                        <SelectTrigger className="bg-white border-gray-200 text-gray-900 shadow-sm">
                            <div className="flex items-center gap-2">
                                <Clock className="w-4 h-4" />
                                <SelectValue placeholder="Trip Type" />
                            </div>
                        </SelectTrigger>
                        <SelectContent className="bg-white border-gray-200 text-gray-900 shadow-lg">
                            <SelectItem value="all">All Trip Types</SelectItem>
                            <SelectItem value="point_to_point">Point to Point</SelectItem>
                            <SelectItem value="hourly">Hourly Hire</SelectItem>
                            <SelectItem value="contract">Recurring Contract</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="min-w-0">
                    <Select value={bookingTypeFilter} onValueChange={setBookingTypeFilter}>
                        <SelectTrigger className="bg-white border-gray-200 text-gray-900 shadow-sm">
                            <div className="flex items-center gap-2">
                                <Package className="w-4 h-4" />
                                <SelectValue placeholder="Booking Type" />
                            </div>
                        </SelectTrigger>
                        <SelectContent className="bg-white border-gray-200 text-gray-900 shadow-lg">
                            <SelectItem value="all">All Bookings</SelectItem>
                            <SelectItem value="passenger">Passenger</SelectItem>
                            <SelectItem value="delivery">Delivery</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                </div>
                {(searchTerm || statusFilter !== 'all' || paymentFilter !== 'all' || tripTypeFilter !== 'all' || bookingTypeFilter !== 'all' || startDate || endDate) && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                            setSearchTerm('');
                            setStatusFilter('all');
                            setPaymentFilter('all');
                            setTripTypeFilter('all');
                            setBookingTypeFilter('all');
                            setStartDate('');
                            setEndDate('');
                            setCurrentPage(1);
                        }}
                        className="h-11 px-4 text-rose-600 hover:text-rose-700 hover:bg-rose-50 font-bold"
                    >
                        Clear All
                    </Button>
                )}
            </div>

            {/* Bulk Actions Power Toolbar */}
            {selectedIds.length > 0 && (
                <div className="bg-slate-900 text-white p-3 rounded-xl mb-6 flex flex-wrap items-center justify-between gap-2 animate-in slide-in-from-top-4 shadow-2xl border border-primary/30 sticky top-4 z-40 mx-2">
                    <div className="flex items-center gap-4">
                        <div className="bg-primary/20 p-2 rounded-lg">
                            <CheckSquare className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                            <p className="text-xs font-bold text-white leading-none">{selectedIds.length} Bookings Selected</p>
                            <p className="text-[10px] text-slate-400">Choose an action to apply to all selected</p>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="h-8 w-px bg-slate-700 mx-2 hidden md:block"></div>
                        <Button size="sm" onClick={() => bulkUpdateStatus('confirmed')} className="bg-emerald-600 hover:bg-emerald-700 text-white h-9 px-4 text-[11px] font-bold rounded-lg border-b-2 border-emerald-800 transition-all active:translate-y-0.5">
                            <CheckCircle className="w-3.5 h-3.5 mr-1.5" /> Confirm All
                        </Button>
                        <Button size="sm" onClick={() => bulkUpdateStatus('completed')} className="bg-blue-600 hover:bg-blue-700 text-white h-9 px-4 text-[11px] font-bold rounded-lg border-b-2 border-blue-800 transition-all active:translate-y-0.5">
                            <CheckCircle className="w-3.5 h-3.5 mr-1.5" /> Complete All
                        </Button>
                        <Button size="sm" onClick={() => bulkUpdateStatus('cancelled')} className="bg-slate-700 hover:bg-slate-800 text-white h-9 px-4 text-[11px] font-bold rounded-lg border-b-2 border-slate-900 transition-all active:translate-y-0.5">
                            <X className="w-3.5 h-3.5 mr-1.5" /> Cancel All
                        </Button>
                        <Button 
                            variant="destructive" 
                            size="sm" 
                            onClick={bulkDelete}
                            className="bg-red-600 hover:bg-red-700 text-white h-9 px-4 text-[11px] font-bold rounded-lg border-b-2 border-red-800 transition-all active:translate-y-0.5"
                        >
                            <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Delete
                        </Button>
                        <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => setSelectedIds([])}
                            className="text-slate-400 hover:text-white h-9 hover:bg-slate-800 transition-all"
                        >
                            Deselect
                        </Button>
                    </div>
                </div>
            )}
            <div className="hidden xl:block bg-white rounded-xl border border-gray-200 overflow-x-auto shadow-sm">
                <Table className="min-w-[700px]">
                    <TableHeader className="bg-gray-50">
                        <TableRow className="border-gray-200 hover:bg-transparent">
                            <TableHead className="w-[50px]">
                                <input 
                                    type="checkbox" 
                                    className="rounded border-gray-300 text-primary focus:ring-primary h-4 w-4"
                                    checked={selectedIds.length === filteredBookings.length && filteredBookings.length > 0}
                                    onChange={toggleSelectAll}
                                />
                            </TableHead>
                            <TableHead className="text-gray-500 font-semibold hidden 2xl:table-cell">Booking ID</TableHead>
                            <TableHead className="text-gray-500 font-semibold cursor-pointer hover:text-black" onClick={() => requestSort('customer_name')}>
                                <div className="flex items-center gap-1">
                                    Customer <ArrowUpDown className="w-3 h-3" />
                                </div>
                            </TableHead>
                            <TableHead className="text-gray-500 font-semibold">Trip Details</TableHead>
                            <TableHead className="text-gray-500 font-semibold hidden 2xl:table-cell">Vehicle</TableHead>
                            <TableHead className="text-gray-500 font-semibold cursor-pointer hover:text-black" onClick={() => requestSort('pickup_date')}>
                                <div className="flex items-center gap-1">
                                    Date & Time <ArrowUpDown className="w-3 h-3" />
                                </div>
                            </TableHead>
                            <TableHead className="text-gray-500 font-semibold cursor-pointer hover:text-black" onClick={() => requestSort('total_price')}>
                                <div className="flex items-center gap-1">
                                    Price <ArrowUpDown className="w-3 h-3" />
                                </div>
                            </TableHead>
                            <TableHead className="text-gray-500 font-semibold cursor-pointer hover:text-black" onClick={() => requestSort('status')}>
                                <div className="flex items-center gap-1">
                                    Status <ArrowUpDown className="w-3 h-3" />
                                </div>
                            </TableHead>
                            <TableHead className="text-gray-500 font-semibold text-right sticky right-0 bg-gray-50 z-[1]">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {paginatedBookings.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={8} className="text-center py-20 text-gray-500">
                                    <div className="flex flex-col items-center gap-3">
                                        <Search className="w-10 h-10 text-gray-200" />
                                        <p className="text-lg font-medium text-gray-400">No bookings found</p>
                                        <Button variant="outline" size="sm" onClick={() => {setSearchTerm(''); setStatusFilter('all'); setStartDate(''); setEndDate('');}}>
                                            Clear all filters
                                        </Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : (
                            paginatedBookings.map((booking) => {
                                const isSelected = selectedIds.includes(booking.id);
                                const todayStr = ksaToday();
                                const currentTime = ksaNowTime();
                                
                                const isToday = booking.pickup_date === todayStr;
                                const isTomorrow = booking.pickup_date === ksaToday(1);
                                
                                const isOverdue = (booking.pickup_date < todayStr || (isToday && booking.pickup_time < currentTime)) && 
                                                 booking.status === 'pending';
                                
                                const actionNeeded = (isToday || isTomorrow || isOverdue) && 
                                                    booking.status !== 'completed' && booking.status !== 'cancelled';

                                return (
                                    <TableRow key={booking.id} onClick={(e) => openFromRow(e, booking)} className={`cursor-pointer border-gray-200 hover:bg-gray-50 transition-colors ${isOverdue ? 'bg-red-100/50' : actionNeeded ? 'bg-red-50/50' : ''} ${isSelected ? 'bg-primary/5' : ''}`}>
                                        <TableCell>
                                            <input 
                                                type="checkbox" 
                                                className="rounded border-gray-300 text-primary focus:ring-primary h-4 w-4"
                                                checked={isSelected}
                                                onChange={() => toggleSelect(booking.id)}
                                            />
                                        </TableCell>
                                        <TableCell className="font-mono text-xs text-gray-500 hidden 2xl:table-cell">
                                            <div className="flex items-center gap-1 group/id cursor-copy" onClick={() => {
                                                navigator.clipboard.writeText(booking.id);
                                            }}>
                                                {booking.id.slice(0, 8)}
                                                <Copy className="w-3 h-3 opacity-0 group-hover/id:opacity-100 transition-opacity" />
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-col">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-medium text-gray-900">{booking.customer_name}</span>
                                                    {booking.booking_type === 'delivery' && (
                                                        <Badge className="bg-amber-500 hover:bg-amber-600 text-white border-none text-[9px] font-black uppercase tracking-widest px-1.5 py-0 gap-1">
                                                            <Package className="w-2.5 h-2.5" /> Delivery
                                                        </Badge>
                                                    )}
                                                    {customerStats[booking.customer_phone] >= 3 && (
                                                        <span title="Platinum Client (Repeat)">
                                                            <Crown className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                                                        </span>
                                                    )}
                                                    {booking.status === 'pending' && (
                                                        <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-full font-bold flex items-center gap-1">
                                                            <Clock className="w-2.5 h-2.5" />
                                                            {getTimeSince(booking.created_at)}
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="2xl:hidden font-mono text-[10px] text-gray-400">#{booking.id.slice(0, 8)}</span>
                                                {booking.customer_phone && <a href={`tel:${booking.customer_phone}`} className="text-xs font-medium text-gray-700 hover:underline whitespace-nowrap">{booking.customer_phone}</a>}
                                                <span className="text-xs text-gray-500 break-all">{booking.customer_email}</span>
                                                {booking.tags && (
                                                    <div className="flex gap-1 mt-1 flex-wrap">
                                                        {booking.tags.split(',').map(tag => (
                                                            <span key={tag} className="text-[9px] px-1.5 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-sm font-bold uppercase tracking-tighter">
                                                                {tag.trim()}
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="min-w-[190px]">
                                            <div className="flex flex-col gap-1 text-sm">
                                                <div className="flex items-start gap-1.5 text-gray-700">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1.5 shrink-0"></span>
                                                    <LocationText value={booking.pickup_location} className="min-w-0" />
                                                </div>
                                                <div className="flex items-start gap-1.5 text-gray-700">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0"></span>
                                                    <LocationText value={booking.destination} className="min-w-0" />
                                                </div>
                                                {moreTrips(booking)}
                                                <div className="2xl:hidden text-xs text-gray-500 pl-3">
                                                    {booking.vehicle_type}
                                                    {booking.actual_vehicle && booking.actual_vehicle !== booking.vehicle_type && <span className="text-amber-600 font-bold"> · Sent: {booking.actual_vehicle}</span>}
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="hidden 2xl:table-cell">
                                            <Badge variant="outline" className={`bg-gray-100 border-gray-200 text-gray-800 font-medium whitespace-normal max-w-[130px] ${booking.actual_vehicle && booking.actual_vehicle !== booking.vehicle_type ? 'border-amber-300 ring-1 ring-amber-100' : ''}`}>
                                                {booking.vehicle_type}
                                            </Badge>
                                            {booking.actual_vehicle && booking.actual_vehicle !== booking.vehicle_type && (
                                                <div className="text-[9px] text-amber-600 font-bold uppercase mt-1">
                                                    Sent: {booking.actual_vehicle}
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-sm text-gray-700">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className={isOverdue ? 'text-red-700 font-black' : actionNeeded ? 'text-red-600 font-bold animate-pulse' : 'text-gray-700'}>{booking.pickup_date || 'Date TBD'}</span>
                                                {isOverdue && <Badge className="bg-red-700 text-white border-none animate-pulse text-[10px]">OVERDUE</Badge>}
                                                {isToday && !isOverdue && <Badge className="bg-red-500 hover:bg-red-600 animate-pulse text-[10px] uppercase border-none text-white px-1.5 py-0">Today</Badge>}
                                                {isTomorrow && <Badge className="bg-orange-500 hover:bg-orange-600 text-[10px] uppercase border-none text-white px-1.5 py-0">Tomorrow</Badge>}
                                                {booking.trip_end_date && booking.trip_end_date !== booking.pickup_date && (
                                                    <Badge className="bg-primary/10 text-primary border-primary/30 text-[10px]">{getTripDayCount(booking.pickup_date, booking.trip_end_date)}D</Badge>
                                                )}
                                                {booking.trip_type === 'hourly' && (
                                                    <Badge className="bg-amber-100 text-amber-700 border-amber-300 text-[10px]">⏱ {booking.duration_hours || '?'}H</Badge>
                                                )}
                                                {booking.contract_id && (
                                                    <Badge className="bg-purple-100 text-purple-700 border-purple-300 text-[10px]">📋 Contract</Badge>
                                                )}
                                            </div>
                                            <div className={`text-xs ${isOverdue ? 'text-red-700 font-bold' : 'text-gray-500'}`}>{formatTime12h(booking.pickup_time)}</div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="group relative w-fit">
                                                <span className="text-sm font-bold text-gray-900 border-b border-dotted border-gray-400 cursor-help whitespace-nowrap">
                                                    {booking.currency || 'SAR'} {booking.total_price ?? '—'}
                                                </span>
                                                {(!booking.currency || booking.currency === 'SAR') && booking.total_price ? (
                                                    <div className="invisible group-hover:visible absolute left-0 -top-8 bg-slate-900 text-white text-[10px] px-2 py-1 rounded-md whitespace-nowrap z-50 shadow-xl">
                                                        {getCurrencyTooltip(booking.total_price)}
                                                    </div>
                                                ) : null}
                                            </div>
                                            {optionsSummary(booking) && <div className="text-[10px] font-semibold text-blue-700 whitespace-nowrap">{optionsSummary(booking)}</div>}
                                        </TableCell>
                                        <TableCell>
                                            <Select
                                                defaultValue={booking.status}
                                                onValueChange={(val) => updateStatus(booking.id, val)}
                                            >
                                                <SelectTrigger className={`h-8 w-[112px] ${getStatusColor(booking.status)} uppercase text-[9px] font-bold tracking-widest shadow-sm border-gray-200`}>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent className="bg-white border-gray-200 text-gray-900 shadow-xl">
                                                    <SelectItem value="pending">Pending</SelectItem>
                                                    <SelectItem value="quote_sent">Quote Sent</SelectItem>
                                                    <SelectItem value="confirmed">Confirmed</SelectItem>
                                                    <SelectItem value="in_progress">In Progress</SelectItem>
                                                    <SelectItem value="completed">Completed</SelectItem>
                                                    <SelectItem value="cancelled">Cancelled</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </TableCell>
                                        <TableCell className="text-right sticky right-0 z-[1] bg-white shadow-[-6px_0_8px_-6px_rgba(0,0,0,0.12)]">
                                            <div className="grid grid-cols-3 gap-0.5 w-[104px] ml-auto">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => openInGoogleMaps(booking.pickup_location, booking.destination)}
                                                    className="h-8 w-8 text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                                                    title="View Map Route"
                                                >
                                                    <MapPin className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => openWhatsApp(booking.customer_phone)}
                                                    className="h-8 w-8 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                                                    title="Open WhatsApp"
                                                >
                                                    <MessageSquare className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => {
                                                        const url = `https://taxiksa.com/booking/${booking.id}`;
                                                        navigator.clipboard.writeText(url);
                                                        alert('Journey link copied to clipboard!');
                                                    }}
                                                    className="h-8 w-8 text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50"
                                                    title="Copy Journey Link"
                                                >
                                                    <Copy className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => setDriverMsgBooking(booking)}
                                                    className="h-8 w-8 text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                                                    title="Send to Driver"
                                                >
                                                    <Car className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => router.push(`/admin/bookings/${booking.id}/handover`)}
                                                    className="h-8 w-8 text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                                                    title="Driver Handover Sheet"
                                                >
                                                    <Printer className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => openBookingDetails(booking)}
                                                    className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                                    title="View Details"
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => deleteBooking(booking.id)}
                                                    className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50"
                                                    title="Delete"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )
                            })
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Mobile Card List (shown below md breakpoint instead of the table) */}
            <div className="xl:hidden grid grid-cols-1 md:grid-cols-2 gap-3">
                {paginatedBookings.length === 0 ? (
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm text-center py-16 px-4">
                        <Search className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                        <p className="text-base font-medium text-gray-400 mb-3">No bookings found</p>
                        <Button variant="outline" size="sm" onClick={() => { setSearchTerm(''); setStatusFilter('all'); setStartDate(''); setEndDate(''); }}>
                            Clear all filters
                        </Button>
                    </div>
                ) : (
                    paginatedBookings.map((booking) => {
                        const isSelected = selectedIds.includes(booking.id);
                        const todayStr = ksaToday();
                        const currentTime = ksaNowTime();

                        const isToday = booking.pickup_date === todayStr;
                        const isTomorrow = booking.pickup_date === ksaToday(1);

                        const isOverdue = (booking.pickup_date < todayStr || (isToday && booking.pickup_time < currentTime)) &&
                            booking.status === 'pending';

                        return (
                            <div
                                key={booking.id}
                                onClick={(e) => openFromRow(e, booking)}
                                className={`cursor-pointer bg-white rounded-xl border shadow-sm p-4 ${isOverdue ? 'border-red-300 bg-red-50/40' : isSelected ? 'border-primary/40 bg-primary/5' : 'border-gray-200'}`}
                            >
                                <div className="flex items-start justify-between gap-2 mb-3">
                                    <div className="flex items-start gap-2 min-w-0">
                                        <input
                                            type="checkbox"
                                            className="mt-1 rounded border-gray-300 text-primary focus:ring-primary h-4 w-4 shrink-0"
                                            checked={isSelected}
                                            onChange={() => toggleSelect(booking.id)}
                                        />
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                <span className="font-bold text-gray-900 truncate">{booking.customer_name}</span>
                                                {booking.booking_type === 'delivery' && (
                                                    <Badge className="bg-amber-500 hover:bg-amber-600 text-white border-none text-[9px] font-black uppercase tracking-widest px-1.5 py-0 gap-1 shrink-0">
                                                        <Package className="w-2.5 h-2.5" /> Delivery
                                                    </Badge>
                                                )}
                                                {customerStats[booking.customer_phone] >= 3 && (
                                                    <Crown className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
                                                )}
                                            </div>
                                            {booking.customer_phone && <a href={`tel:${booking.customer_phone}`} className="block text-sm font-medium text-gray-800">{booking.customer_phone}</a>}
                                            <p className="text-xs text-gray-500 truncate">{booking.customer_email}</p>
                                            <div
                                                className="flex items-center gap-1 text-[10px] font-mono text-gray-400 mt-0.5 cursor-copy"
                                                onClick={() => navigator.clipboard.writeText(booking.id)}
                                            >
                                                #{booking.id.slice(0, 8)} <Copy className="w-2.5 h-2.5" />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end gap-1 shrink-0">
                                        {isOverdue && <Badge className="bg-red-700 text-white border-none text-[9px]">OVERDUE</Badge>}
                                        {isToday && !isOverdue && <Badge className="bg-red-500 text-white border-none text-[9px] uppercase px-1.5 py-0">Today</Badge>}
                                        {isTomorrow && <Badge className="bg-orange-500 text-white border-none text-[9px] uppercase px-1.5 py-0">Tomorrow</Badge>}
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-2 text-xs mb-3">
                                    <div className="col-span-2 flex flex-col gap-1 bg-gray-50 rounded-lg p-2 border border-gray-100">
                                        <div className="flex items-start gap-1.5 text-gray-700">
                                            <span className="w-1.5 h-1.5 rounded-full bg-green-500 shrink-0 mt-1.5"></span>
                                            <LocationText value={booking.pickup_location} className="min-w-0" />
                                        </div>
                                        <div className="flex items-start gap-1.5 text-gray-700">
                                            <span className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0 mt-1.5"></span>
                                            <LocationText value={booking.destination} className="min-w-0" />
                                        </div>
                                        {moreTrips(booking)}
                                    </div>
                                    <div>
                                        <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Date & Time</p>
                                        <p className={isOverdue ? 'text-red-700 font-bold' : 'text-gray-800 font-medium'}>{booking.pickup_date || 'Date TBD'}</p>
                                        <p className="text-gray-500">{formatTime12h(booking.pickup_time)}</p>
                                        {booking.trip_end_date && booking.trip_end_date !== booking.pickup_date && (
                                            <p className="text-primary font-semibold">{getTripDayCount(booking.pickup_date, booking.trip_end_date)} day package</p>
                                        )}
                                        {booking.trip_type === 'hourly' && (
                                            <p className="text-amber-600 font-semibold">⏱ Hourly ({booking.duration_hours || '?'}h)</p>
                                        )}
                                        {booking.contract_id && (
                                            <p className="text-purple-600 font-semibold">📋 Contract</p>
                                        )}
                                    </div>
                                    <div>
                                        <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Price</p>
                                        <p className="font-bold text-gray-900">{booking.currency || 'SAR'} {booking.total_price ?? '—'}</p>
                                        <p className="text-gray-500 truncate">{booking.vehicle_type}</p>
                                        {optionsSummary(booking) && <p className="text-[10px] font-semibold text-blue-700">{optionsSummary(booking)}</p>}
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 mb-3">
                                    <Select
                                        defaultValue={booking.status}
                                        onValueChange={(val) => updateStatus(booking.id, val)}
                                    >
                                        <SelectTrigger className={`h-9 flex-1 ${getStatusColor(booking.status)} uppercase text-[10px] font-bold tracking-widest shadow-sm border-gray-200`}>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="bg-white border-gray-200 text-gray-900 shadow-xl">
                                            <SelectItem value="pending">Pending</SelectItem>
                                            <SelectItem value="quote_sent">Quote Sent</SelectItem>
                                            <SelectItem value="confirmed">Confirmed</SelectItem>
                                            <SelectItem value="in_progress">In Progress</SelectItem>
                                            <SelectItem value="completed">Completed</SelectItem>
                                            <SelectItem value="cancelled">Cancelled</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="flex items-center justify-between gap-1 border-t border-gray-100 pt-3">
                                    <Button variant="ghost" size="icon" onClick={() => openInGoogleMaps(booking.pickup_location, booking.destination)} className="h-9 w-9 text-rose-600 hover:bg-rose-50" title="View Map Route">
                                        <MapPin className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" onClick={() => openWhatsApp(booking.customer_phone)} className="h-9 w-9 text-emerald-600 hover:bg-emerald-50" title="Open WhatsApp">
                                        <MessageSquare className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" onClick={() => setDriverMsgBooking(booking)} className="h-9 w-9 text-amber-600 hover:bg-amber-50" title="Send to Driver">
                                        <Car className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" onClick={() => router.push(`/admin/bookings/${booking.id}/handover`)} className="h-9 w-9 text-orange-600 hover:bg-orange-50" title="Driver Handover Sheet">
                                        <Printer className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" onClick={() => openBookingDetails(booking)} className="h-9 w-9 text-blue-600 hover:bg-blue-50" title="View Details">
                                        <Eye className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" onClick={() => deleteBooking(booking.id)} className="h-9 w-9 text-red-500 hover:bg-red-50" title="Delete">
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {/* Pagination (shared by table and mobile card list) */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm mt-3 p-4 flex flex-col md:flex-row items-center justify-between gap-4">
                <p className="text-sm text-gray-500">
                    Showing <span className="font-semibold text-gray-900">{paginatedBookings.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}</span> to <span className="font-semibold text-gray-900">{Math.min(currentPage * itemsPerPage, filteredBookings.length)}</span> of <span className="font-semibold text-gray-900">{filteredBookings.length}</span> bookings
                </p>
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={currentPage === 1}
                        onClick={() => setCurrentPage(prev => prev - 1)}
                        className="bg-white border-gray-200"
                    >
                        Previous
                    </Button>
                    <div className="flex items-center gap-1">
                        {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                            let pageNum = i + 1;
                            // Basic logic to show pages around current if total is large
                            if (totalPages > 5 && currentPage > 3) {
                                pageNum = currentPage - 3 + i;
                                if (pageNum > totalPages) pageNum = totalPages - (4 - i);
                            }
                            if (pageNum <= 0) pageNum = i + 1;

                            return (
                                <Button
                                    key={pageNum}
                                    variant={currentPage === pageNum ? "default" : "outline"}
                                    size="sm"
                                    onClick={() => setCurrentPage(pageNum)}
                                    className={currentPage === pageNum ? "bg-primary text-black" : "bg-white"}
                                >
                                    {pageNum}
                                </Button>
                            );
                        })}
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={currentPage === totalPages || totalPages === 0}
                        onClick={() => setCurrentPage(prev => prev + 1)}
                        className="bg-white border-gray-200"
                    >
                        Next
                    </Button>
                </div>
            </div>

            {/* Booking Details Sheet */}
            <Sheet open={!!selectedBooking} onOpenChange={(open) => {
                if (!open) {
                    setSelectedBooking(null);
                    setIsEditing(false);
                    setBookingFieldErrors({});
                }
            }}>
                <SheetContent className="overflow-y-auto bg-white border-l border-gray-200 text-gray-900 w-full sm:max-w-xl lg:max-w-none lg:w-[calc(100vw-3rem)] 2xl:w-[1400px] lg:px-10">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 mb-6 pr-8">
                        <SheetHeader className="text-left min-w-0">
                            <SheetTitle className="text-2xl font-bold text-gray-900">Booking Details</SheetTitle>
                            <SheetDescription className="text-gray-500 break-all">
                                ID: #{selectedBooking?.id.toUpperCase()}
                            </SheetDescription>
                        </SheetHeader>
                        {!isEditing ? (
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <Button variant="outline" size="sm" onClick={() => selectedBooking && bookAgain(selectedBooking)} className="bg-white text-emerald-700 hover:bg-emerald-50 border-emerald-200" title="New booking for this customer with the same trip details">
                                    <Repeat className="w-4 h-4 mr-2" /> Book Again
                                </Button>
                                <Button variant="outline" size="sm" onClick={openReturnTripPrompt} className="bg-white text-blue-600 hover:bg-blue-50 border-blue-200">
                                    <ArrowUpDown className="w-4 h-4 mr-2" /> Return Trip
                                </Button>
                                <Button variant="outline" size="sm" onClick={() => { setEditedBooking(selectedBooking); setIsEditing(true); }} className="bg-white text-gray-700 hover:bg-gray-50 border-gray-200">
                                    <Edit2 className="w-4 h-4 mr-2" /> Edit Details
                                </Button>
                            </div>
                        ) : (
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <Button variant="ghost" size="sm" onClick={() => { setIsEditing(false); setEditedBooking(selectedBooking); setBookingFieldErrors({}); }} className="text-gray-500 hover:bg-gray-100">
                                    Cancel
                                </Button>
                                <Button variant="outline" size="sm" onClick={() => saveDetails(false)} className="bg-white text-gray-800 border-gray-300 hover:bg-gray-50 font-bold" title="Save only. The client is not emailed.">
                                    <Save className="w-4 h-4 mr-2" /> Save
                                </Button>
                                <Button size="sm" onClick={() => saveDetails(true)} className="bg-primary text-black hover:bg-black hover:text-white transition-all font-bold" title="Save, then email the client: an updated quote while it is still a quote, otherwise a booking-updated email, with what changed">
                                    <Mail className="w-4 h-4 mr-2" /> Save &amp; Email Client
                                </Button>
                            </div>
                        )}
                    </div>
                    {isEditing && (
                        <p className="text-[11px] text-blue-700 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2 mb-4 -mt-2">
                            <b>Save</b> = save only. <b>Save &amp; Email Client</b> = save and email the client the change: an <b>updated quote</b> if the booking is still Pending/Quote sent, otherwise a <b>booking updated</b> email with the full trip.
                        </p>
                    )}

                    {selectedBooking && editedBooking && (
                        <div className="space-y-8 lg:space-y-0 lg:columns-2 lg:gap-10 lg:[&>*]:mb-8 [&>*]:break-inside-avoid">
                            {/* Status Section */}
                            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                                <label className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2 block">Current Status</label>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <Badge className={`${getStatusColor(selectedBooking.status)} text-sm px-3 py-1`}>
                                        {selectedBooking.status.toUpperCase()}
                                    </Badge>
                                    <Select
                                        defaultValue={selectedBooking.status}
                                        onValueChange={(val) => updateStatus(selectedBooking.id, val)}
                                        disabled={isEditing}
                                    >
                                        <SelectTrigger className="h-9 w-[150px] bg-white border-gray-300 text-sm shadow-sm disabled:opacity-50">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="bg-white border-gray-200 text-gray-900">
                                            <SelectItem value="pending">Pending</SelectItem>
                                            <SelectItem value="quote_sent">Quote Sent</SelectItem>
                                            <SelectItem value="confirmed">Confirmed</SelectItem>
                                            <SelectItem value="in_progress">In Progress</SelectItem>
                                            <SelectItem value="completed">Completed</SelectItem>
                                            <SelectItem value="cancelled">Cancelled</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            {/* Booking Type — Passenger Transfer vs Delivery / Item Transfer */}
                            <div className={`p-4 rounded-lg border ${(isEditing ? editedBooking : selectedBooking).booking_type === 'delivery' ? 'bg-amber-50 border-amber-200' : 'bg-gray-50 border-gray-200'}`}>
                                <label className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2 block">Booking Type</label>
                                {isEditing ? (
                                    <div className="grid grid-cols-2 gap-1.5 p-1 bg-white rounded-lg border border-gray-200 w-fit">
                                        <button
                                            type="button"
                                            onClick={() => setEditedBooking({ ...editedBooking, booking_type: 'passenger' })}
                                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all ${editedBooking.booking_type !== 'delivery' ? 'bg-gray-900 text-white' : 'text-gray-500'}`}
                                        >
                                            <Users className="w-3.5 h-3.5" /> Passenger
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setEditedBooking({ ...editedBooking, booking_type: 'delivery', has_return_trip: false })}
                                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all ${editedBooking.booking_type === 'delivery' ? 'bg-amber-500 text-white' : 'text-gray-500'}`}
                                        >
                                            <Package className="w-3.5 h-3.5" /> Delivery
                                        </button>
                                    </div>
                                ) : selectedBooking.booking_type === 'delivery' ? (
                                    <div className="flex items-center gap-2">
                                        <Badge className="bg-amber-500 hover:bg-amber-600 text-white border-none text-sm px-3 py-1 gap-1.5">
                                            <Package className="w-3.5 h-3.5" /> DELIVERY — NO PASSENGER
                                        </Badge>
                                    </div>
                                ) : (
                                    <Badge variant="outline" className="bg-white text-gray-500 border-gray-200 text-sm px-3 py-1 gap-1.5">
                                        <Users className="w-3.5 h-3.5" /> Passenger Transfer
                                    </Badge>
                                )}
                            </div>

                            {/* Customer Info */}
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                                    {(isEditing ? editedBooking : selectedBooking).booking_type === 'delivery' ? 'Sender Information' : 'Customer Information'}
                                </h3>
                                <div className="space-y-3 bg-gray-50 p-4 rounded-lg border border-gray-100">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <span className="block text-xs text-gray-500 mb-1">Full Name</span>
                                            {isEditing ? (
                                                <Input value={editedBooking.customer_name} onChange={(e) => setEditedBooking({ ...editedBooking, customer_name: e.target.value })} className="h-8 text-sm bg-white" />
                                            ) : (
                                                <span className="text-sm font-medium text-gray-900">{selectedBooking.customer_name}</span>
                                            )}
                                        </div>
                                        <div>
                                            <span className="block text-xs text-gray-500 mb-1">Phone Number</span>
                                            <div className="flex items-center gap-2">
                                                {isEditing ? (
                                                    <Input value={editedBooking.customer_phone} onChange={(e) => setEditedBooking({ ...editedBooking, customer_phone: e.target.value })} className="h-8 text-sm bg-white" />
                                                ) : (
                                                    <>
                                                        <span className="text-sm font-medium text-gray-900">
                                                            {selectedBooking.customer_phone}
                                                        </span>
                                                        <Button 
                                                            variant="ghost" 
                                                            size="icon" 
                                                            className="h-6 w-6 text-emerald-600" 
                                                            onClick={() => openWhatsApp(selectedBooking.customer_phone)}
                                                        >
                                                            <MessageSquare className="h-4 w-4" />
                                                        </Button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                        <div className="sm:col-span-2">
                                            <span className="block text-xs text-gray-500 mb-1">Email Address</span>
                                            {isEditing ? (
                                                <Input value={editedBooking.customer_email} onChange={(e) => setEditedBooking({ ...editedBooking, customer_email: e.target.value })} className="h-8 text-sm bg-white" />
                                            ) : (
                                                <div className="flex items-center justify-between">
                                                    <a href={`mailto:${selectedBooking.customer_email}`} className="text-sm font-medium text-blue-600 hover:underline">
                                                        {selectedBooking.customer_email}
                                                    </a>
                                                    <Button variant="ghost" size="sm" onClick={() => resendEmail(selectedBooking)} className="h-7 text-[10px] text-gray-500 hover:text-gray-900 border border-gray-100">
                                                        <Share2 className="w-3 h-3 mr-1" /> Resend Notification
                                                    </Button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Recipient & Item Details — delivery bookings only */}
                            {(isEditing ? editedBooking : selectedBooking).booking_type === 'delivery' && (
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                                        <Package className="w-4 h-4 text-amber-600" /> Recipient &amp; Item Details
                                    </h3>
                                    <div className="space-y-3 bg-amber-50/50 p-4 rounded-lg border border-amber-100">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <span className="block text-xs text-gray-500 mb-1">Recipient Name</span>
                                                {isEditing ? (
                                                    <Input value={editedBooking.recipient_name || ''} onChange={(e) => setEditedBooking({ ...editedBooking, recipient_name: e.target.value })} className="h-8 text-sm bg-white" />
                                                ) : (
                                                    <span className="text-sm font-medium text-gray-900">{selectedBooking.recipient_name || '—'}</span>
                                                )}
                                                {bookingFieldErrors.recipient_name && <p className="text-red-500 text-xs mt-1">{bookingFieldErrors.recipient_name}</p>}
                                            </div>
                                            <div>
                                                <span className="block text-xs text-gray-500 mb-1">Recipient Phone</span>
                                                {isEditing ? (
                                                    <Input value={editedBooking.recipient_phone || ''} onChange={(e) => setEditedBooking({ ...editedBooking, recipient_phone: e.target.value })} className="h-8 text-sm bg-white" />
                                                ) : (
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-sm font-medium text-gray-900">{selectedBooking.recipient_phone || '—'}</span>
                                                        {selectedBooking.recipient_phone && (
                                                            <Button variant="ghost" size="icon" className="h-6 w-6 text-emerald-600" onClick={() => openWhatsApp(selectedBooking.recipient_phone!)}>
                                                                <MessageSquare className="h-4 w-4" />
                                                            </Button>
                                                        )}
                                                    </div>
                                                )}
                                                {bookingFieldErrors.recipient_phone && <p className="text-red-500 text-xs mt-1">{bookingFieldErrors.recipient_phone}</p>}
                                            </div>
                                        </div>
                                        <div>
                                            <span className="block text-xs text-gray-500 mb-1">Item Type</span>
                                            {isEditing ? (
                                                <div className="flex flex-wrap gap-1">
                                                    {DELIVERY_ITEM_TYPES.map((it) => (
                                                        <span
                                                            key={it.value}
                                                            onClick={() => setEditedBooking({ ...editedBooking, item_type: it.value })}
                                                            className={`text-[10px] px-1.5 py-0.5 rounded cursor-pointer transition-colors border ${editedBooking.item_type === it.value ? 'bg-amber-500 border-amber-600 text-white font-bold' : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-100'}`}
                                                        >
                                                            {it.label}
                                                        </span>
                                                    ))}
                                                </div>
                                            ) : (
                                                <span className="text-sm font-medium text-gray-900">{DELIVERY_ITEM_TYPES.find(it => it.value === selectedBooking.item_type)?.label || selectedBooking.item_type || '—'}</span>
                                            )}
                                            {bookingFieldErrors.item_type && <p className="text-red-500 text-xs mt-1">{bookingFieldErrors.item_type}</p>}
                                        </div>
                                        <div>
                                            <span className="block text-xs text-gray-500 mb-1">Item Description</span>
                                            {isEditing ? (
                                                <Input value={editedBooking.item_description || ''} onChange={(e) => setEditedBooking({ ...editedBooking, item_description: e.target.value })} className="h-8 text-sm bg-white" placeholder="e.g. Brown leather bag" />
                                            ) : (
                                                <span className="text-sm text-gray-700">{selectedBooking.item_description || '—'}</span>
                                            )}
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <span className="block text-xs text-gray-500 mb-1">Number of Items</span>
                                                {isEditing ? (
                                                    <CounterControl
                                                        value={editedBooking.item_count || 1}
                                                        onChange={(n) => setEditedBooking({ ...editedBooking, item_count: n })}
                                                        min={1}
                                                        size="sm"
                                                        aria-label="item count"
                                                    />
                                                ) : (
                                                    <span className="font-medium text-gray-900">{selectedBooking.item_count || 1}</span>
                                                )}
                                            </div>
                                            <div>
                                                <span className="block text-xs text-gray-500 mb-1">Size / Weight</span>
                                                {isEditing ? (
                                                    <Input value={editedBooking.item_size_weight || ''} onChange={(e) => setEditedBooking({ ...editedBooking, item_size_weight: e.target.value })} className="h-8 text-sm bg-white" placeholder="e.g. Small bag, ~2kg" />
                                                ) : (
                                                    <span className="font-medium text-gray-900">{selectedBooking.item_size_weight || '—'}</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Trip Details */}
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-3">Trip Information</h3>
                                <div className="space-y-4 bg-gray-50 p-4 rounded-lg border border-gray-100 relative overflow-hidden">
                                    <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-green-500 to-red-500"></div>

                                    <div className="pl-4 relative">
                                        <span className="block w-3 h-3 bg-green-500 rounded-full absolute left-[-21px] top-1.5 border-2 border-white shadow-[0_0_0_2px_rgba(34,197,94,0.3)]"></span>
                                        <span className="block text-xs text-gray-500 mb-1">Pickup Location</span>
                                        {isEditing ? (
                                            <Input value={editedBooking.pickup_location || ''} onChange={(e) => setEditedBooking({ ...editedBooking, pickup_location: e.target.value })} className="h-8 text-sm bg-white" />
                                        ) : (
                                            <p className="text-base font-medium text-gray-900"><LocationText value={selectedBooking.pickup_location} /></p>
                                        )}
                                    </div>

                                    <div className="pl-4 relative">
                                        <span className="block w-3 h-3 bg-red-500 rounded-full absolute left-[-21px] top-1.5 border-2 border-white shadow-[0_0_0_2px_rgba(239,68,68,0.3)]"></span>
                                        <span className="block text-xs text-gray-500 mb-1">Destination</span>
                                        {isEditing ? (
                                            <Input value={editedBooking.destination || ''} onChange={(e) => setEditedBooking({ ...editedBooking, destination: e.target.value })} className="h-8 text-sm bg-white" />
                                        ) : (
                                            <p className="text-base font-medium text-gray-900"><LocationText value={selectedBooking.destination} /></p>
                                        )}
                                    </div>

                                    {isEditing ? (
                                        <div className="pl-4 bg-white border border-gray-200 rounded-lg p-3">
                                            <ItineraryLegsEditor
                                                first={editedBooking}
                                                legs={editedBooking.itinerary_legs || []}
                                                onChange={(legs) => setEditedBooking({ ...editedBooking, itinerary_legs: legs })}
                                                minDate={editedBooking.pickup_date}
                                            />
                                        </div>
                                    ) : selectedBooking.itinerary_legs && selectedBooking.itinerary_legs.length > 0 ? (
                                        <div className="pl-4">
                                            <TripItinerary booking={selectedBooking} title="Trips in this booking" />
                                        </div>
                                    ) : null}

                                    {isEditing ? (
                                        <div className="pl-4 bg-white border border-gray-200 rounded-lg p-3">
                                            <AdditionalStopsEditor
                                                stops={editedBooking.additional_stops || []}
                                                onChange={(stops) => setEditedBooking({ ...editedBooking, additional_stops: stops })}
                                            />
                                        </div>
                                    ) : selectedBooking.additional_stops && selectedBooking.additional_stops.length > 0 ? (
                                        <div className="pl-4">
                                            <span className="block text-xs text-gray-500 mb-1.5">Additional Stops / Ziyarat Sites</span>
                                            <div className="space-y-1.5">
                                                {selectedBooking.additional_stops.map((stop, i) => (
                                                    <div key={i} className="text-sm bg-white border border-gray-200 rounded-lg px-3 py-2 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                                        {stop.time && <span className="font-mono text-xs text-gray-500">{formatTime12h(stop.time)}</span>}
                                                        <span className="font-medium text-gray-900">{stop.location}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ) : null}

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pl-4">
                                        <div>
                                            <span className="block text-xs text-gray-500 mb-1">Distance (km)</span>
                                            {isEditing ? (
                                                <Input type="number" min={0} value={editedBooking.distance_km ?? ''} onChange={(e) => setEditedBooking({ ...editedBooking, distance_km: e.target.value ? Number(e.target.value) : undefined })} className="h-8 text-sm bg-white" placeholder="e.g. 95" />
                                            ) : (
                                                <span className="font-medium text-gray-900">{selectedBooking.distance_km ? `${selectedBooking.distance_km} km` : '—'}</span>
                                            )}
                                        </div>
                                        <div>
                                            <span className="block text-xs text-gray-500 mb-1">Est. Duration</span>
                                            {isEditing ? (
                                                <Input value={editedBooking.duration_estimate || ''} onChange={(e) => setEditedBooking({ ...editedBooking, duration_estimate: e.target.value })} className="h-8 text-sm bg-white" placeholder="e.g. 1 hr 15 min" />
                                            ) : (
                                                <span className="font-medium text-gray-900">{selectedBooking.duration_estimate || '—'}</span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pl-4 pt-4 border-t border-gray-200 mt-4">
                                        <div>
                                            <span className="block text-xs text-gray-500 mb-1">Date</span>
                                            {isEditing ? (
                                                <Input type="date" value={editedBooking.pickup_date || ''} onChange={(e) => setEditedBooking({ ...editedBooking, pickup_date: e.target.value })} className="h-8 text-sm bg-white" />
                                            ) : (
                                                <span className="font-medium bg-white border border-gray-200 px-2 py-1 rounded text-sm block w-fit text-gray-900">{selectedBooking.pickup_date || 'Date TBD'}</span>
                                            )}
                                        </div>
                                        <div>
                                            <span className="block text-xs text-gray-500 mb-1">Time</span>
                                            {isEditing ? (
                                                <Input type="time" value={editedBooking.pickup_time || ''} onChange={(e) => setEditedBooking({ ...editedBooking, pickup_time: e.target.value })} className="h-8 text-sm bg-white" />
                                            ) : (
                                                <span className="font-medium bg-white border border-gray-200 px-2 py-1 rounded text-sm block w-fit text-gray-900">{formatTime12h(selectedBooking.pickup_time)}</span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="pl-4 pt-3 border-t border-gray-100">
                                        <span className="block text-xs text-gray-500 mb-1">Trip Type</span>
                                        {isEditing ? (
                                            <button
                                                type="button"
                                                onClick={() => setEditedBooking({ ...editedBooking, trip_type: editedBooking.trip_type === 'hourly' ? 'point_to_point' : 'hourly', has_return_trip: false, duration_hours: editedBooking.trip_type === 'hourly' ? undefined : editedBooking.duration_hours })}
                                                className={`h-8 px-3 rounded-md text-[10px] font-black uppercase tracking-widest transition-all border ${
                                                    editedBooking.trip_type === 'hourly'
                                                    ? 'bg-amber-500 text-white border-amber-600 shadow-sm'
                                                    : 'bg-white text-gray-400 border-gray-200'
                                                }`}
                                            >
                                                {editedBooking.trip_type === 'hourly' ? '⏱ Hourly Hire' : 'Point to Point'}
                                            </button>
                                        ) : (
                                            <Badge className={selectedBooking.trip_type === 'hourly' ? 'bg-amber-100 text-amber-700 border-amber-300 font-bold' : 'bg-gray-100 text-gray-400 border-gray-200'}>
                                                {selectedBooking.trip_type === 'hourly' ? `⏱ HOURLY HIRE${selectedBooking.duration_hours ? ` · ${selectedBooking.duration_hours}h` : ''}` : 'POINT TO POINT'}
                                            </Badge>
                                        )}
                                    </div>

                                    <div className="pl-4 pt-3 border-t border-gray-100">
                                        <span className="block text-xs text-gray-500 mb-1">Trip End Date (For multi-day bookings)</span>
                                        {isEditing ? (
                                            <>
                                                <Input type="date" value={editedBooking.trip_end_date || ''} min={editedBooking.pickup_date} onChange={(e) => setEditedBooking({ ...editedBooking, trip_end_date: e.target.value })} className="h-8 text-sm bg-white w-fit" />
                                                {editedBooking.trip_end_date && editedBooking.trip_end_date !== editedBooking.pickup_date && (
                                                    <p className="text-xs text-primary font-semibold mt-1">{getTripDayCount(editedBooking.pickup_date, editedBooking.trip_end_date)} day package</p>
                                                )}
                                            </>
                                        ) : (
                                            selectedBooking.trip_end_date && selectedBooking.trip_end_date !== selectedBooking.pickup_date ? (
                                                <Badge className="bg-primary/10 text-primary border-primary/30 font-bold">
                                                    {getTripDayCount(selectedBooking.pickup_date, selectedBooking.trip_end_date)} Day Package · until {selectedBooking.trip_end_date}
                                                </Badge>
                                            ) : (
                                                <span className="text-sm text-gray-400">Single day trip</span>
                                            )
                                        )}
                                    </div>

                                    {(isEditing ? editedBooking.has_return_trip : selectedBooking.has_return_trip) && (
                                        <div className="pl-4 pt-3 border-t border-gray-100">
                                            <div className="flex items-center justify-between mb-1">
                                                <span className="block text-xs text-gray-500">Return Pickup &amp; Drop-off</span>
                                                {isEditing && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setEditedBooking({
                                                            ...editedBooking,
                                                            return_pickup_location: editedBooking.destination,
                                                            return_destination: editedBooking.pickup_location,
                                                        })}
                                                        className="text-[10px] font-semibold text-primary hover:underline"
                                                    >
                                                        Use reversed outbound
                                                    </button>
                                                )}
                                            </div>
                                            {isEditing ? (
                                                <>
                                                    <div className="flex items-center gap-2">
                                                        <Input
                                                            value={editedBooking.return_pickup_location || ''}
                                                            onChange={(e) => setEditedBooking({ ...editedBooking, return_pickup_location: e.target.value })}
                                                            placeholder="Return pickup location"
                                                            className="h-8 text-sm bg-white"
                                                        />
                                                        <Input
                                                            value={editedBooking.return_destination || ''}
                                                            onChange={(e) => setEditedBooking({ ...editedBooking, return_destination: e.target.value })}
                                                            placeholder="Return drop-off location"
                                                            className="h-8 text-sm bg-white"
                                                        />
                                                    </div>
                                                    {bookingFieldErrors.return_pickup_location && <p className="text-red-500 text-xs mt-1">{bookingFieldErrors.return_pickup_location}</p>}
                                                    {bookingFieldErrors.return_destination && <p className="text-red-500 text-xs mt-1">{bookingFieldErrors.return_destination}</p>}
                                                </>
                                            ) : (
                                                <span className="font-medium bg-white border border-gray-200 px-2 py-1 rounded text-sm block w-fit text-gray-900">
                                                    {(() => { const r = getReturnRoute(selectedBooking); return `${r.pickupLocation} → ${r.destination}`; })()}
                                                    {!selectedBooking.return_pickup_location && !selectedBooking.return_destination && (
                                                        <span className="text-gray-400 italic"> (assumed reversed — not explicitly recorded)</span>
                                                    )}
                                                </span>
                                            )}
                                            <span className="block text-xs text-gray-500 mb-1 mt-3">Return Date &amp; Time</span>
                                            {isEditing ? (
                                                <>
                                                    <div className="flex items-center gap-2">
                                                        <Input
                                                            type="date"
                                                            value={editedBooking.return_date || ''}
                                                            min={editedBooking.pickup_date}
                                                            onChange={(e) => setEditedBooking({ ...editedBooking, return_date: e.target.value })}
                                                            className="h-8 text-sm bg-white w-fit"
                                                        />
                                                        <Input
                                                            type="time"
                                                            value={editedBooking.return_time || ''}
                                                            onChange={(e) => setEditedBooking({ ...editedBooking, return_time: e.target.value })}
                                                            className="h-8 text-sm bg-white w-fit"
                                                        />
                                                    </div>
                                                    {bookingFieldErrors.return_date && <p className="text-red-500 text-xs mt-1">{bookingFieldErrors.return_date}</p>}
                                                    {bookingFieldErrors.return_time && <p className="text-red-500 text-xs mt-1">{bookingFieldErrors.return_time}</p>}
                                                    {!bookingFieldErrors.return_date && !bookingFieldErrors.return_time && editedBooking.return_date && editedBooking.pickup_date && isSameDate(editedBooking.return_date, editedBooking.pickup_date) && (
                                                        <p className="text-xs text-gray-400 mt-1">Same-day round trip — return time must be after pickup time.</p>
                                                    )}
                                                </>
                                            ) : (
                                                hasStructuredReturnLeg(selectedBooking) ? (
                                                    <span className="font-medium bg-white border border-gray-200 px-2 py-1 rounded text-sm block w-fit text-gray-900">
                                                        {selectedBooking.return_date}{selectedBooking.return_time ? ` at ${formatTime12h(selectedBooking.return_time)}` : ''}
                                                        {selectedBooking.return_date === selectedBooking.pickup_date ? ' (same day)' : ''}
                                                    </span>
                                                ) : (
                                                    <span className="text-sm text-gray-400">Not recorded (legacy booking)</span>
                                                )
                                            )}
                                        </div>
                                    )}

                                    <div className="pl-4 pt-3 mt-1 border-t border-gray-100 flex items-center justify-between">
                                        <div>
                                            <span className="block text-xs text-gray-500 mb-1">Flight Number (If applicable)</span>
                                            <div className="flex items-center gap-2">
                                                {isEditing ? (
                                                    <Input value={editedBooking.flight_number || ''} onChange={(e) => setEditedBooking({ ...editedBooking, flight_number: e.target.value })} className="h-8 text-sm bg-white w-32" placeholder="e.g. EK803" />
                                                ) : (
                                                    <>
                                        <span className="text-sm font-semibold text-gray-900">{selectedBooking.flight_number || 'N/A'}</span>
                                                        {selectedBooking.flight_number && (
                                                            <a
                                                                href={`https://www.flightradar24.com/data/flights/${selectedBooking.flight_number}`}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="text-[10px] text-blue-600 hover:underline flex items-center gap-1"
                                                            >
                                                                <ExternalLink className="w-3 h-3" /> Track Flight
                                                            </a>
                                                        )}
                                                        {selectedBooking.flight_number && (
                                                            <button
                                                                type="button"
                                                                onClick={() => checkFlightStatus(selectedBooking.flight_number!)}
                                                                disabled={checkingFlight}
                                                                className="text-[10px] text-emerald-600 hover:underline flex items-center gap-1 disabled:opacity-50"
                                                            >
                                                                <Clock className="w-3 h-3" /> {checkingFlight ? 'Checking...' : 'Check Status'}
                                                            </button>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                            {flightStatusResult && (
                                                <div className="mt-2 text-[11px] bg-gray-50 border border-gray-200 rounded-lg p-2 max-w-[260px]">
                                                    {flightStatusResult.error ? (
                                                        <p className="text-gray-500">{flightStatusResult.message}</p>
                                                    ) : (
                                                        <>
                                                            <p className="font-bold text-gray-900 uppercase">{flightStatusResult.status}</p>
                                                            {flightStatusResult.arrivalDelay ? (
                                                                <p className="text-red-600 font-semibold">⚠️ Arrival delayed {flightStatusResult.arrivalDelay} min</p>
                                                            ) : (
                                                                <p className="text-emerald-600">On time</p>
                                                            )}
                                                            {flightStatusResult.arrivalEstimated && (
                                                                <p className="text-gray-500">Est. arrival: {new Date(flightStatusResult.arrivalEstimated).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</p>
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex flex-col items-end">
                                            {(isEditing ? editedBooking.trip_type : selectedBooking.trip_type) === 'hourly' ? (
                                                <>
                                                    <span className="block text-xs text-gray-500 mb-1">Duration (hours)</span>
                                                    {isEditing ? (
                                                        <Input
                                                            type="number"
                                                            min={1}
                                                            value={editedBooking.duration_hours ?? ''}
                                                            onChange={(e) => setEditedBooking({ ...editedBooking, duration_hours: e.target.value ? Number(e.target.value) : undefined })}
                                                            className="h-8 text-sm bg-white w-20"
                                                        />
                                                    ) : (
                                                        <Badge className="bg-amber-100 text-amber-700 border-amber-300 font-bold">
                                                            {selectedBooking.duration_hours || '?'} hours
                                                        </Badge>
                                                    )}
                                                </>
                                            ) : (
                                                <>
                                                    <span className="block text-xs text-gray-500 mb-1">Round Trip?</span>
                                                    {isEditing ? (
                                                        <button
                                                            onClick={() => setEditedBooking({ ...editedBooking, has_return_trip: !editedBooking.has_return_trip, ...(editedBooking.has_return_trip ? { return_date: '', return_time: '', return_pickup_location: '', return_destination: '' } : {}) })}
                                                            className={`h-8 px-3 rounded-md text-[10px] font-black uppercase tracking-widest transition-all ${
                                                                editedBooking.has_return_trip
                                                                ? 'bg-blue-600 text-white border-blue-700 shadow-sm'
                                                                : 'bg-white text-gray-400 border border-gray-200'
                                                            }`}
                                                        >
                                                            {editedBooking.has_return_trip ? '🔄 Enabled' : 'Disabled'}
                                                        </button>
                                                    ) : (
                                                        <Badge className={selectedBooking.has_return_trip ? 'bg-blue-100 text-blue-700 border-blue-200' : 'bg-gray-100 text-gray-400 border-gray-200'}>
                                                            {selectedBooking.has_return_trip ? '🔄 ROUND TRIP' : 'ONE WAY'}
                                                        </Badge>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    </div>
                                    {isEditing && editedBooking.trip_type === 'hourly' && editedBooking.duration_hours && hourlyRates[editedBooking.vehicle_type] > 0 && (
                                        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mt-2 flex items-center justify-between text-xs">
                                            <span className="text-amber-700 font-semibold">
                                                ⏱ {editedBooking.currency || 'SAR'} {hourlyRates[editedBooking.vehicle_type]}/hr × {editedBooking.duration_hours}h = {editedBooking.currency || 'SAR'} {hourlyRates[editedBooking.vehicle_type] * editedBooking.duration_hours}
                                            </span>
                                            <Button
                                                size="sm"
                                                className="h-6 text-[10px] bg-amber-600 hover:bg-amber-700 text-white"
                                                onClick={() => setEditedBooking({ ...editedBooking, total_price: hourlyRates[editedBooking.vehicle_type] * editedBooking.duration_hours! })}
                                            >
                                                Use This Price
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Vehicle & Requirements */}
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-3">Vehicle & Requirements</h3>
                                <div className="bg-gray-50 p-4 rounded-lg border border-gray-100 space-y-4">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <span className="block text-xs text-gray-500 mb-1">Vehicle Type</span>
                                            {isEditing ? (
                                                <div className="space-y-2">
                                                    <Input 
                                                        value={editedBooking.vehicle_type || ''} 
                                                        onChange={(e) => setEditedBooking({ ...editedBooking, vehicle_type: e.target.value })} 
                                                        className="h-8 text-sm bg-white" 
                                                        placeholder="e.g. Sedan, Custom Van"
                                                    />
                                                    <div className="flex flex-wrap gap-1">
                                                        {dynamicVehicleOptions.map((v) => (
                                                            <span 
                                                                key={v}
                                                                onClick={() => setEditedBooking({ ...editedBooking, vehicle_type: v })}
                                                                className={`text-[10px] px-1.5 py-0.5 rounded cursor-pointer transition-colors border ${
                                                                    editedBooking.vehicle_type === v 
                                                                    ? 'bg-primary border-primary text-black font-bold' 
                                                                    : 'bg-gray-100 border-gray-200 text-gray-700 hover:bg-gray-200'
                                                                }`}
                                                            >
                                                                {v.split(' ')[0]} {v.split(' ')[1] || ''}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            ) : (
                                                <Badge variant="outline" className="text-sm bg-white border-gray-200 text-gray-900 font-medium">
                                                    {selectedBooking.vehicle_type}
                                                </Badge>
                                            )}
                                            {!isEditing && ['pending', 'quote_sent'].includes(selectedBooking.status) && (
                                                <Button size="sm" variant="outline" onClick={() => setSuggestFor(selectedBooking)} className="mt-2 flex h-8 text-xs font-bold border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100">
                                                    <Repeat className="w-3.5 h-3.5 mr-1.5" /> Suggest Another Car
                                                </Button>
                                            )}
                                        </div>
                                        <div>
                                            <span className="block text-xs text-gray-500 mb-1">Total Quote</span>
                                            <div className="flex items-center gap-2">
                                                {isEditing ? (
                                                    <div className="space-y-2">
                                                        <div className="flex items-center gap-1">
                                                            <div className="relative">
                                                                <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-gray-400">CURR</span>
                                                                <Input 
                                                                    value={editedBooking.currency || 'SAR'} 
                                                                    onChange={(e) => setEditedBooking({ ...editedBooking, currency: e.target.value.toUpperCase() })} 
                                                                    className="h-8 text-[10px] pl-9 w-20 bg-white font-bold" 
                                                                    placeholder="SAR"
                                                                />
                                                            </div>
                                                            <Input 
                                                                type="number" 
                                                                value={editedBooking.total_price || ''} 
                                                                onChange={(e) => setEditedBooking({ ...editedBooking, total_price: e.target.value === '' ? undefined : parseFloat(e.target.value) })} 
                                                                className="h-8 text-sm bg-white font-bold w-24" 
                                                                placeholder="Price"
                                                            />
                                                            <label className="flex items-center gap-1 text-[11px] font-bold text-gray-700 whitespace-nowrap" title="Add 15% VAT on top of the price">
                                                                <input type="checkbox" checked={!!editedBooking.vat_added} onChange={(e) => setEditedBooking({ ...editedBooking, vat_added: e.target.checked })} /> +15% VAT
                                                            </label>
                                                            <Button 
                                                                variant="ghost" 
                                                                size="icon" 
                                                                className="h-8 w-8 text-primary" 
                                                                onClick={() => suggestPrice(editedBooking.pickup_location, editedBooking.destination, editedBooking.vehicle_type, 'edit')}
                                                                title="Suggest Price"
                                                            >
                                                                <Calculator className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                        {editedBooking.vat_added && !!editedBooking.total_price && (
                                                            <p className="text-[11px] text-gray-600">Customer pays <b>{editedBooking.currency || 'SAR'} {withVat(editedBooking.total_price)}</b> ({editedBooking.total_price} + {vatOf(editedBooking.total_price)} VAT)</p>
                                                        )}
                                                        <div className="flex flex-wrap gap-1">
                                                            {['SAR', 'USD', 'AED', 'KWD', 'OMR', 'BHD'].map((curr) => (
                                                                <span 
                                                                    key={curr}
                                                                    onClick={() => setEditedBooking({ ...editedBooking, currency: curr })}
                                                                    className={`text-[9px] px-1 py-0.5 rounded cursor-pointer transition-colors border ${
                                                                        editedBooking.currency === curr 
                                                                        ? 'bg-primary border-primary text-black font-bold' 
                                                                        : 'bg-gray-100 border-gray-200 text-gray-600 hover:bg-gray-200'
                                                                    }`}
                                                                >
                                                                    {curr}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span className="text-lg font-bold text-green-600">
                                                            {selectedBooking.total_price ? `${selectedBooking.currency || 'SAR'} ${selectedBooking.vat_added ? withVat(selectedBooking.total_price) : selectedBooking.total_price}` : readVehicleOptions(selectedBooking.vehicle_options).length ? 'See vehicle options below' : 'Calculating...'}
                                                        </span>
                                                        {selectedBooking.vat_added && !!selectedBooking.total_price && <span className="text-[11px] text-gray-500">({selectedBooking.total_price} + {vatOf(selectedBooking.total_price)} VAT 15%)</span>}
                                                        {selectedBooking.total_price || readVehicleOptions(selectedBooking.vehicle_options).some(o => o.price > 0) ? (
                                                            <div className="flex flex-col gap-1 w-full mt-1">
                                                                <input
                                                                    type="text"
                                                                    value={ccEmails}
                                                                    onChange={e => setCcEmails(e.target.value)}
                                                                    placeholder="CC emails (comma separated, optional)"
                                                                    className="w-full border border-gray-200 rounded px-2 py-1 text-[11px] outline-none focus:border-blue-400"
                                                                />
                                                                <Button
                                                                    size="sm"
                                                                    disabled={sendingQuote}
                                                                    onClick={() => sendQuoteEmail(selectedBooking)}
                                                                    className={`h-7 text-[10px] font-bold px-3 ${quoteSent ? 'bg-green-500 text-white hover:bg-green-500' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
                                                                >
                                                                    {sendingQuote ? 'Sending...' : quoteSent ? '✓ Quote Sent!' : '📧 Send Quote Email'}
                                                                </Button>
                                                            </div>
                                                        ) : null}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Hourly hire: hours actually used -> extra hours charge, complete the job */}
                                    {!isEditing && selectedBooking.trip_type === 'hourly' && (
                                        <HourlyJobPanel
                                            booking={selectedBooking}
                                            hourlyRates={hourlyRates}
                                            onCompleted={async (patch, markCompleted) => {
                                                const merged = { ...selectedBooking, ...patch } as Booking;
                                                setSelectedBooking(merged);
                                                setEditedBooking(merged);
                                                setBookings(prev => prev.map(b => b.id === merged.id ? { ...b, ...patch } as Booking : b));
                                                if (markCompleted && selectedBooking.status !== 'completed') {
                                                    await updateStatus(selectedBooking.id, 'completed');
                                                }
                                                // updateStatus works from the list as it was; reload the saved row
                                                // so the extra hours and notes show correctly.
                                                await refreshSelectedBooking(selectedBooking.id);
                                                setEditedBooking(prev => prev && prev.id === selectedBooking.id ? { ...prev, ...patch, status: markCompleted ? 'completed' : prev.status } as Booking : prev);
                                            }}
                                        />
                                    )}

                                    {/* Payments received (cash, bank transfer... in parts) */}
                                    {!isEditing && (
                                        <PaymentsEditor
                                            key={`${selectedBooking.id}-${selectedBooking.total_price}`}
                                            booking={selectedBooking}
                                            onSaved={(patch) => {
                                                const merged = { ...selectedBooking, ...patch } as Booking;
                                                setSelectedBooking(merged);
                                                setEditedBooking(merged);
                                                setBookings(prev => prev.map(b => b.id === merged.id ? { ...b, ...patch } as Booking : b));
                                            }}
                                        />
                                    )}

                                    {/* Alternative vehicle quotes for this same trip */}
                                    {isEditing ? (
                                        <div className="border-t border-gray-200 pt-4">
                                            <VehicleOptionsEditor
                                                options={editedBooking.vehicle_options || []}
                                                onChange={(next) => setEditedBooking({ ...editedBooking, vehicle_options: next })}
                                                defaultCurrency={editedBooking.currency || 'SAR'}
                                                defaultTrip={editedBooking.has_return_trip ? 'round_trip' : 'one_way'}
                                                vehicleSuggestions={dynamicVehicleOptions}
                                            />
                                        </div>
                                    ) : readVehicleOptions(selectedBooking.vehicle_options).length > 0 ? (
                                        <div className="border-t border-gray-200 pt-4">
                                            <VehicleOptionsView
                                                options={readVehicleOptions(selectedBooking.vehicle_options)}
                                                onSelect={selectVehicleOption}
                                                busy={savingOption}
                                            />
                                        </div>
                                    ) : null}

                                    <div>
                                        <span className="block text-xs text-gray-500 mb-1">Deposit Paid (e.g. online advance)</span>
                                        {isEditing ? (
                                            <div className="flex items-center gap-2">
                                                <Input
                                                    type="number"
                                                    min={0}
                                                    step="0.01"
                                                    value={editedBooking.deposit_amount ?? ''}
                                                    onChange={(e) => setEditedBooking({ ...editedBooking, deposit_amount: e.target.value ? parseFloat(e.target.value) : null })}
                                                    className="h-8 text-sm bg-white font-bold w-28"
                                                    placeholder="0.00"
                                                />
                                                {!!editedBooking.total_price && (
                                                    <span className="text-xs text-gray-500">
                                                        Balance due: <strong className="text-gray-900">{editedBooking.currency || 'SAR'} {(editedBooking.total_price - (editedBooking.deposit_amount || 0)).toFixed(2)}</strong>
                                                    </span>
                                                )}
                                            </div>
                                        ) : selectedBooking.deposit_amount ? (
                                            <div className="text-sm">
                                                <span className="font-bold text-blue-600">{selectedBooking.currency || 'SAR'} {selectedBooking.deposit_amount.toFixed(2)} paid</span>
                                                {!!selectedBooking.total_price && (
                                                    <span className="text-gray-500"> · Balance due: <strong className="text-gray-900">{selectedBooking.currency || 'SAR'} {(selectedBooking.total_price - selectedBooking.deposit_amount).toFixed(2)}</strong></span>
                                                )}
                                            </div>
                                        ) : (
                                            <span className="text-sm text-gray-400">—</span>
                                        )}
                                    </div>

                                    {(isEditing ? editedBooking : selectedBooking).booking_type !== 'delivery' && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <span className="block text-xs text-gray-500 mb-1">Passengers</span>
                                            {isEditing ? (
                                                <CounterControl
                                                    value={editedBooking.passengers || 1}
                                                    onChange={(n) => setEditedBooking({ ...editedBooking, passengers: n })}
                                                    min={1}
                                                    size="sm"
                                                    aria-label="passengers"
                                                />
                                            ) : (
                                                <span className="font-medium text-gray-900">{selectedBooking.passengers} <span className="text-xs text-gray-500">People</span></span>
                                            )}
                                        </div>
                                        <div>
                                            <span className="block text-xs text-gray-500 mb-1">Luggage</span>
                                            {isEditing ? (
                                                // Never capped to vehicle capacity — admin can always record more bags than nominal.
                                                <CounterControl
                                                    value={editedBooking.luggage || 0}
                                                    onChange={(n) => setEditedBooking({ ...editedBooking, luggage: n })}
                                                    min={0}
                                                    max={50}
                                                    enforceMax
                                                    size="sm"
                                                    aria-label="luggage"
                                                />
                                            ) : (
                                                <span className="font-medium text-gray-900">{selectedBooking.luggage} <span className="text-xs text-gray-500">Bags</span></span>
                                            )}
                                        </div>
                                        <div className="sm:col-span-2">
                                            <span className="block text-xs text-gray-500 mb-1">Passenger Nationality (border crossings)</span>
                                            {isEditing ? (
                                                <Input value={editedBooking.passenger_nationality || ''} onChange={(e) => setEditedBooking({ ...editedBooking, passenger_nationality: e.target.value })} className="h-8 text-sm bg-white" placeholder="e.g. 2 British, 1 American" maxLength={200} />
                                            ) : (
                                                <span className="font-medium text-gray-900">{selectedBooking.passenger_nationality || '—'}</span>
                                            )}
                                        </div>
                                    </div>
                                    )}

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <span className="block text-xs text-gray-500 mb-1">Payment Status</span>
                                            {isEditing ? (
                                                <div className="space-y-2">
                                                    <Input 
                                                        value={editedBooking.payment_status || ''} 
                                                        onChange={(e) => setEditedBooking({ ...editedBooking, payment_status: e.target.value })} 
                                                        className="h-8 text-sm bg-white" 
                                                        placeholder="e.g. unpaid, paid, custom state"
                                                    />
                                                    <div className="flex flex-wrap gap-1">
                                                        {['unpaid', 'paid', 'partial', 'refunded'].map((v) => (
                                                            <span 
                                                                key={v}
                                                                onClick={() => setEditedBooking({ ...editedBooking, payment_status: v })}
                                                                className="text-[10px] px-1.5 py-0.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded cursor-pointer transition-colors border border-gray-200 uppercase"
                                                            >
                                                                {v}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            ) : (
                                                <Badge variant="outline" className={`${getPaymentStatusColor(selectedBooking.payment_status || 'unpaid')} text-xs font-bold`}>
                                                    {(selectedBooking.payment_status || 'unpaid').toUpperCase()}
                                                </Badge>
                                            )}
                                        </div>
                                        <div>
                                            <span className="block text-xs text-gray-500 mb-1">Driver Name</span>
                                            {isEditing ? (
                                                <>
                                                    <div className="flex gap-1.5">
                                                        <Input value={editedBooking.driver_name || ''} onChange={(e) => setEditedBooking({ ...editedBooking, driver_name: e.target.value })} className="h-8 text-sm bg-white flex-1 min-w-0" placeholder="Assign Driver" />
                                                        {approvedDrivers.length > 0 && (
                                                            <select
                                                                value=""
                                                                onChange={(e) => {
                                                                    const driver = approvedDrivers.find(d => d.id === e.target.value);
                                                                    if (driver) setEditedBooking({ ...editedBooking, driver_name: driver.full_name, driver_phone: driver.phone_number || editedBooking.driver_phone, commission_rate: driver.commission_rate ?? editedBooking.commission_rate });
                                                                }}
                                                                className="h-8 text-[11px] bg-white border border-gray-200 rounded-md px-1 w-20 shrink-0"
                                                                title="Quick pick from approved drivers"
                                                            >
                                                                <option value="">Pick...</option>
                                                                {approvedDrivers.map(d => <option key={d.id} value={d.id}>{d.full_name}</option>)}
                                                            </select>
                                                        )}
                                                    </div>
                                                    {(() => {
                                                        const conflict = editedBooking.driver_name && editedBooking.pickup_date
                                                            ? getDriverConflict(editedBooking.driver_name, editedBooking.pickup_date, editedBooking.id)
                                                            : undefined;
                                                        return conflict ? (
                                                            <p className="text-[10px] text-red-600 font-semibold mt-1">⚠️ Already assigned to {conflict.customer_name} on this date ({formatTime12h(conflict.pickup_time)})</p>
                                                        ) : null;
                                                    })()}
                                                </>
                                            ) : (
                                                <span className="font-medium text-gray-900">{selectedBooking.driver_name || 'Not Assigned'}</span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Payment Method */}
                                    <div>
                                        <span className="block text-xs text-gray-500 mb-1">Payment Method</span>
                                        {isEditing ? (
                                            <div className="space-y-2">
                                                <Input
                                                    value={editedBooking.payment_method || ''}
                                                    onChange={(e) => setEditedBooking({ ...editedBooking, payment_method: e.target.value })}
                                                    className="h-8 text-sm bg-white"
                                                    placeholder="Cash to Driver"
                                                />
                                                <div className="flex flex-wrap gap-1">
                                                    {['Cash to Driver', 'Credit Card', 'Bank Transfer', 'Online Payment', 'Complimentary'].map((m) => (
                                                        <span
                                                            key={m}
                                                            onClick={() => setEditedBooking({ ...editedBooking, payment_method: m })}
                                                            className={`text-[10px] px-1.5 py-0.5 rounded cursor-pointer transition-colors border ${
                                                                editedBooking.payment_method === m
                                                                ? 'bg-primary border-primary text-black font-bold'
                                                                : 'bg-gray-100 border-gray-200 text-gray-700 hover:bg-gray-200'
                                                            }`}
                                                        >
                                                            {m}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        ) : (
                                            <span className="font-medium text-gray-900 text-sm">{selectedBooking.payment_method || 'Cash to Driver'}</span>
                                        )}
                                    </div>

                                    {/* Driver Details Row */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <span className="block text-xs text-gray-500 mb-1">Driver Phone</span>
                                            {isEditing ? (
                                                <Input value={editedBooking.driver_phone || ''} onChange={(e) => setEditedBooking({ ...editedBooking, driver_phone: e.target.value })} className="h-8 text-sm bg-white" placeholder="+966 5XX XXX XXXX" />
                                            ) : (
                                                <span className="font-medium text-gray-900">{selectedBooking.driver_phone || '—'}</span>
                                            )}
                                        </div>
                                        <div>
                                            <span className="block text-xs text-gray-500 mb-1">Vehicle Plate</span>
                                            {isEditing ? (
                                                <Input value={editedBooking.driver_plate || ''} onChange={(e) => setEditedBooking({ ...editedBooking, driver_plate: e.target.value })} className="h-8 text-sm bg-white" placeholder="e.g. ABC 1234" />
                                            ) : (
                                                <span className="font-medium text-gray-900">{selectedBooking.driver_plate || '—'}</span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Waiting Time Tracker */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <span className="block text-xs text-gray-500 mb-1">Driver Arrived</span>
                                            {isEditing ? (
                                                <Input type="time" value={editedBooking.driver_arrived_at || ''} onChange={(e) => setEditedBooking({ ...editedBooking, driver_arrived_at: e.target.value })} className="h-8 text-sm bg-white" />
                                            ) : (
                                                <span className="font-medium text-gray-900">{formatTime12h(selectedBooking.driver_arrived_at) || '—'}</span>
                                            )}
                                        </div>
                                        <div>
                                            <span className="block text-xs text-gray-500 mb-1">Trip Started</span>
                                            {isEditing ? (
                                                <Input type="time" value={editedBooking.trip_started_at || ''} onChange={(e) => setEditedBooking({ ...editedBooking, trip_started_at: e.target.value })} className="h-8 text-sm bg-white" />
                                            ) : (
                                                <span className="font-medium text-gray-900">{formatTime12h(selectedBooking.trip_started_at) || '—'}</span>
                                            )}
                                        </div>
                                    </div>
                                    {(() => {
                                        const source = isEditing ? editedBooking : selectedBooking;
                                        const waitMinutes = getWaitMinutes(source.driver_arrived_at, source.trip_started_at);
                                        if (waitMinutes === null) return null;
                                        const extraMinutes = Math.max(0, waitMinutes - freeWaitMinutes);
                                        const suggestedCharge = Math.ceil(extraMinutes / 15) * waitRatePer15;
                                        return (
                                            <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 text-xs space-y-2">
                                                <p className="font-bold text-orange-700">⏱ Waited {waitMinutes} min</p>
                                                {isEditing && extraMinutes > 0 && (
                                                    <>
                                                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[11px] text-orange-700">
                                                            <span>Free:</span>
                                                            <Input type="number" min={0} value={freeWaitMinutes} onChange={(e) => setFreeWaitMinutes(Number(e.target.value) || 0)} className="h-6 w-14 text-xs bg-white" />
                                                            <span>min · Rate:</span>
                                                            <Input type="number" min={0} value={waitRatePer15} onChange={(e) => setWaitRatePer15(Number(e.target.value) || 0)} className="h-6 w-14 text-xs bg-white" />
                                                            <span>{editedBooking.currency || 'SAR'}/15min</span>
                                                        </div>
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                            <span className="text-orange-700">{extraMinutes} min over — suggested extra: <strong>{editedBooking.currency || 'SAR'} {suggestedCharge}</strong></span>
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="h-6 text-[10px] bg-white shrink-0"
                                                                onClick={() => setEditedBooking({ ...editedBooking, total_price: (editedBooking.total_price || 0) + suggestedCharge })}
                                                            >
                                                                + Add to Price
                                                            </Button>
                                                        </div>
                                                    </>
                                                )}
                                                {!isEditing && waitMinutes <= freeWaitMinutes && (
                                                    <p className="text-[10px] text-orange-500">Within free wait time.</p>
                                                )}
                                            </div>
                                        );
                                    })()}

                                    {/* Profit split (admin-only, never on customer documents): fare - trip cost, 50/50 */}
                                    <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                                        <div className="flex items-center justify-between mb-1.5">
                                            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wide">Profit split (Internal Only)</span>
                                            {isEditing ? (
                                                <div className="flex items-center gap-1">
                                                    <span className="text-xs text-emerald-700">Trip cost</span>
                                                    <Input
                                                        type="number"
                                                        min={0}
                                                        step={1}
                                                        value={editedBooking.driver_cost ?? ''}
                                                        onChange={(e) => setEditedBooking({ ...editedBooking, driver_cost: e.target.value === '' ? null : Number(e.target.value) })}
                                                        className="h-6 w-20 text-xs bg-white"
                                                        placeholder="0"
                                                    />
                                                </div>
                                            ) : (
                                                <span className="text-xs font-bold text-emerald-700">{selectedBooking.driver_cost != null ? `Cost: ${selectedBooking.currency || 'SAR'} ${selectedBooking.driver_cost}` : 'Cost not set'}</span>
                                            )}
                                        </div>
                                        {(() => {
                                            const source = isEditing ? editedBooking : selectedBooking;
                                            const split = profitSplit(source.total_price, source.driver_cost ?? null);
                                            if (!split) return <p className="text-[10px] text-emerald-600">Enter the trip cost (the driver can also add it from their trip link) to see the profit split.</p>;
                                            const c = source.currency || 'SAR';
                                            return (
                                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-800">
                                                    <span>Profit: <strong>{c} {split.profit}</strong></span>
                                                    <span>Your share: <strong>{c} {split.ownerShare}</strong></span>
                                                    <span>Driver share: <strong>{c} {split.driverShare}</strong></span>
                                                </div>
                                            );
                                        })()}
                                    </div>

                                    {/* Assign Driver & Notify Button */}
                                    {!isEditing && selectedBooking.driver_name && selectedBooking.driver_phone && (
                                        <DriverNotifyButton booking={selectedBooking} onSuccess={(id) => refreshSelectedBooking(id)} />
                                    )}

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-gray-200 pt-4">
                                        <div>
                                            <span className="block text-xs text-gray-500 mb-1">Actual Vehicle Sent</span>
                                            {isEditing ? (
                                                <Input value={editedBooking.actual_vehicle || ''} onChange={(e) => setEditedBooking({ ...editedBooking, actual_vehicle: e.target.value })} className="h-8 text-sm bg-white" placeholder="e.g. Camry 2024" />
                                            ) : (
                                                <span className="font-medium text-gray-900">{selectedBooking.actual_vehicle || 'Matches Booking'}</span>
                                            )}
                                        </div>
                                        <div>
                                            <span className="block text-xs text-gray-500 mb-1">Internal Management Tags</span>
                                            {isEditing ? (
                                                <Input value={editedBooking.tags || ''} onChange={(e) => setEditedBooking({ ...editedBooking, tags: e.target.value })} className="h-8 text-sm bg-white" placeholder="VIP, Urgent, Recurring" />
                                            ) : (
                                                <div className="flex gap-1 flex-wrap">
                                                    {selectedBooking.tags ? (
                                                        selectedBooking.tags.split(',').map(tag => (
                                                            <Badge key={tag} variant="secondary" className="text-[9px] bg-indigo-50 text-indigo-700">{tag.trim()}</Badge>
                                                        ))
                                                    ) : (
                                                        <span className="text-gray-400 text-xs italic">No tags</span>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <div>
                                        <span className="block text-xs text-gray-500 mb-1">Special Requests / Notes</span>
                                        {isEditing ? (
                                            <textarea value={editedBooking.special_requests || ''} onChange={(e) => setEditedBooking({ ...editedBooking, special_requests: e.target.value })} className="w-full min-h-[60px] p-2 text-sm border border-gray-200 rounded-md bg-white text-gray-900" />
                                        ) : (
                                            <div className="bg-white border border-gray-200 p-3 rounded text-sm text-gray-700 min-h-[40px] whitespace-pre-wrap">
                                                {selectedBooking.special_requests || "No special requests."}
                                            </div>
                                        )}
                                    </div>

                                    {/* Email Activity Log */}
                                    {(() => {
                                        const notes = selectedBooking.internal_notes || '';
                                        // 📧 lines (and older 🧾 receipt lines); ❌ = the email FAILED.
                                        const emailLines = notes.split('\n').filter(l => l.startsWith('📧') || l.startsWith('🧾'));
                                        if (emailLines.length === 0) return null;
                                        const failedCount = emailLines.filter(l => l.includes('❌')).length;
                                        return (
                                            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                                                <div className="flex items-center gap-2 mb-3">
                                                    <Mail className="w-3.5 h-3.5 text-blue-600" />
                                                    <span className="text-xs font-bold text-blue-700 uppercase tracking-wider">Email Activity</span>
                                                </div>
                                                <div className="space-y-1.5">
                                                    {failedCount > 0 && (
                                                        <div className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-1.5">
                                                            {failedCount} email{failedCount > 1 ? 's' : ''} failed to send. The red line shows the reason.
                                                        </div>
                                                    )}
                                                    {emailLines.map((line, i) => {
                                                        const failed = line.includes('❌');
                                                        return (
                                                            <div key={i} className={`flex items-start gap-2 text-xs rounded-md px-3 py-1.5 border ${failed ? 'bg-red-50 text-red-800 border-red-200' : 'bg-white text-blue-800 border-blue-100'}`}>
                                                                <span className="font-medium break-words">{line.replace(/^(📧|🧾) /, '')}</span>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        );
                                    })()}

                                    <div className="bg-slate-900/5 p-4 rounded-lg border-2 border-slate-200 border-dashed">
                                        <div className="flex items-center gap-2 mb-2">
                                            <div className="w-2 h-2 rounded-full bg-slate-900 animate-pulse"></div>
                                            <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">Internal Admin Notes (Private)</span>
                                        </div>
                                        {isEditing ? (
                                            <textarea
                                                value={(editedBooking.internal_notes || '').split('\n').filter(l => !l.startsWith('📧')).join('\n')}
                                                onChange={(e) => {
                                                    const emailLines = (editedBooking.internal_notes || '').split('\n').filter(l => l.startsWith('📧'));
                                                    const combined = [...emailLines, ...e.target.value.split('\n').filter(l => !l.startsWith('📧'))].join('\n');
                                                    setEditedBooking({ ...editedBooking, internal_notes: combined });
                                                }}
                                                className="w-full min-h-[80px] p-2 text-sm border-2 border-slate-200 rounded-md bg-white text-slate-800 placeholder:text-slate-300"
                                                placeholder="Write a private note for the team..."
                                            />
                                        ) : (
                                            <div className="text-sm text-slate-700 italic border-l-4 border-slate-300 pl-3 py-1">
                                                {(selectedBooking.internal_notes || '').split('\n').filter(l => !l.startsWith('📧')).join('\n') || "No private notes yet. Team can record internal details here."}
                                            </div>
                                        )}
                                    </div>

                                    {!isEditing && (
                                        <div className="space-y-3">
                                            <span className="block text-xs font-bold text-gray-400 uppercase tracking-widest text-center mt-6 mb-2">Quick WhatsApp Templates</span>
                                            <div className="grid grid-cols-3 gap-2">
                                                <Button size="sm" variant="outline" className="flex flex-col h-16 gap-1 border-emerald-100 hover:bg-emerald-50 text-emerald-700 hover:text-emerald-800" onClick={() => sendWhatsAppHello(selectedBooking)}>
                                                    <UserCircle className="w-4 h-4" />
                                                    <span className="text-[10px] font-bold">Hello</span>
                                                </Button>
                                                <Button size="sm" variant="outline" className="flex flex-col h-16 gap-1 border-blue-100 hover:bg-blue-50 text-blue-700 hover:text-blue-800" onClick={() => sendWhatsAppDriver(selectedBooking)}>
                                                    <Handshake className="w-4 h-4" />
                                                    <span className="text-[10px] font-bold">Driver Info</span>
                                                </Button>
                                                <Button size="sm" variant="outline" className="flex flex-col h-16 gap-1 border-purple-100 hover:bg-purple-50 text-purple-700 hover:text-purple-800" onClick={() => sendWhatsAppPrice(selectedBooking)}>
                                                    <Wallet className="w-4 h-4" />
                                                    <span className="text-[10px] font-bold">Price Info</span>
                                                </Button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="pt-6 border-t border-gray-200 space-y-3">
                                {!isEditing && selectedBooking.status === 'pending' && (
                                    <>
                                        <Button
                                            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold h-12 shadow-md transition-all"
                                            onClick={() => { sendQuoteEmail(selectedBooking); updateStatus(selectedBooking.id, 'quote_sent'); }}
                                            disabled={sendingQuote}
                                        >
                                            <FileText className="w-5 h-5 mr-2" /> Send Quote to Customer
                                        </Button>
                                        <Button
                                            variant="outline"
                                            className="w-full border-emerald-300 text-emerald-700 hover:bg-emerald-50 font-bold h-10 transition-all"
                                            onClick={() => updateStatus(selectedBooking.id, 'confirmed')}
                                        >
                                            <CheckCircle className="w-4 h-4 mr-2" /> Confirm Directly (Skip Quote)
                                        </Button>
                                    </>
                                )}

                                {!isEditing && selectedBooking.status === 'quote_sent' && (
                                    <Button
                                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-12 transition-all"
                                        onClick={() => updateStatus(selectedBooking.id, 'confirmed')}
                                    >
                                        <CheckCircle className="w-5 h-5 mr-2" /> Mark as Confirmed
                                    </Button>
                                )}

                                {!isEditing && selectedBooking.status === 'confirmed' && (
                                    <Button
                                        className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold h-12 transition-all"
                                        onClick={() => updateStatus(selectedBooking.id, 'in_progress')}
                                    >
                                        <Truck className="w-5 h-5 mr-2" /> Start Trip — Driver En Route
                                    </Button>
                                )}

                                {!isEditing && selectedBooking.status === 'in_progress' && (
                                    <Button
                                        className="w-full bg-sky-600 hover:bg-sky-700 text-white font-bold h-12 transition-all"
                                        onClick={() => updateStatus(selectedBooking.id, 'completed')}
                                    >
                                        <CheckCircle className="w-5 h-5 mr-2" /> Complete Journey
                                    </Button>
                                )}

                                {!isEditing && selectedBooking.status === 'completed' && (
                                    <Button
                                        className={`w-full font-bold h-12 transition-all ${receiptSent ? 'bg-green-500 text-white' : 'bg-green-600 hover:bg-green-700 text-white'}`}
                                        onClick={() => setShowPaymentConfirm(true)}
                                        disabled={sendingReceipt}
                                    >
                                        {sendingReceipt ? (
                                            <span className="flex items-center gap-2"><span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full inline-block"></span> Sending Receipt...</span>
                                        ) : receiptSent ? (
                                            <span>✓ Receipt Sent to Customer!</span>
                                        ) : (
                                            <span className="flex items-center gap-2"><Mail className="w-5 h-5" /> Send Payment Receipt</span>
                                        )}
                                    </Button>
                                )}

                                {!isEditing && (
                                    <div className="mt-4">
                                        <ManualEmailBox booking={selectedBooking as any} />
                                    </div>
                                )}

                                {!isEditing && (
                                    <div className="mt-4 border-t border-gray-200 pt-3 flex flex-col gap-2">
                                        <Button 
                                            variant="outline" 
                                            className="w-full bg-purple-50 border-purple-200 hover:bg-purple-100 hover:text-purple-900 text-purple-700 transition-all font-semibold" 
                                            onClick={() => window.open(`/admin/bookings/${selectedBooking.id}/letterhead/`, '_blank')}
                                        >
                                            <FileText className="w-4 h-4 mr-2" /> View/Print Quotation
                                        </Button>
                                        <Button
                                            variant="outline"
                                            className="w-full bg-blue-50 border-blue-200 hover:bg-blue-100 hover:text-blue-900 text-blue-700 transition-all font-semibold"
                                            onClick={() => window.open(`/admin/bookings/${selectedBooking.id}/invoice/`, '_blank')}
                                        >
                                            <Printer className="w-4 h-4 mr-2" /> View/Print Invoice
                                        </Button>
                                        <Button
                                            variant="outline"
                                            className="w-full bg-green-50 border-green-300 hover:bg-green-100 hover:text-green-900 text-green-700 transition-all font-semibold"
                                            onClick={() => window.open(`/admin/bookings/${selectedBooking.id}/receipt/`, '_blank')}
                                        >
                                            <CheckCircle className="w-4 h-4 mr-2" /> View/Send Receipt
                                        </Button>
                                        <Button variant="outline" className="w-full bg-white border-gray-300 hover:bg-gray-50 hover:text-gray-900 text-gray-700 transition-all font-semibold" onClick={() => shareB2BOptions(selectedBooking)}>
                                            <Copy className="w-4 h-4 mr-2 text-gray-500" /> Copy B2B Message
                                        </Button>
                                        <Button variant="outline" className="w-full bg-green-50 border-green-200 hover:bg-green-100 hover:text-green-900 text-green-700 transition-all font-semibold" onClick={() => shareClientDetails(selectedBooking)}>
                                            <MessageSquare className="w-4 h-4 mr-2 text-green-600" /> Copy Client Details (WhatsApp)
                                        </Button>
                                        <Button variant="outline" className="w-full bg-amber-50 border-amber-200 hover:bg-amber-100 hover:text-amber-900 text-amber-700 transition-all font-semibold" onClick={() => setDriverMsgBooking(selectedBooking)}>
                                            <Car className="w-4 h-4 mr-2 text-amber-600" /> Send to Driver (Copy / WhatsApp)
                                        </Button>
                                        <Button 
                                            variant="outline" 
                                            className="w-full bg-slate-50 border-slate-200 hover:bg-slate-100 hover:text-slate-900 text-slate-700 transition-all font-bold" 
                                            onClick={() => {
                                                const url = `/admin/bookings/${selectedBooking.id}/handover/`;
                                                window.open(url, '_blank');
                                            }}
                                        >
                                            <Printer className="w-4 h-4 mr-2 text-slate-600" /> Driver Handover Sheet (PDF)
                                        </Button>
                                    </div>
                                )}

                                {!isEditing && (
                                    <Button variant="ghost" className="w-full hover:bg-red-50 text-red-500 hover:text-red-600 mt-2 transition-all" onClick={() => deleteBooking(selectedBooking.id)}>
                                        <Trash2 className="w-4 h-4 mr-2" /> Delete This Booking
                                    </Button>
                                )}
                            </div>
                        </div>
                    )}
                </SheetContent>
            </Sheet>

            {/* Return Trip Quick Prompt */}
            <Dialog open={showReturnPrompt} onOpenChange={setShowReturnPrompt}>
                <DialogContent className="bg-white border-gray-200 text-gray-900 sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Return Trip Details</DialogTitle>
                        <DialogDescription>
                            Pickup and drop-off will be swapped automatically. Confirm whatever's different from the outbound trip below.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-sm font-medium text-gray-700">Return Date</label>
                            <Input
                                type="date"
                                value={returnTripDraft.pickup_date}
                                onChange={(e) => setReturnTripDraft({ ...returnTripDraft, pickup_date: e.target.value })}
                                className="bg-white border-gray-200"
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-sm font-medium text-gray-700">Pickup Time</label>
                            <Input
                                type="time"
                                value={returnTripDraft.pickup_time}
                                onChange={(e) => setReturnTripDraft({ ...returnTripDraft, pickup_time: e.target.value })}
                                className="bg-white border-gray-200"
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-sm font-medium text-gray-700">Passengers</label>
                            <Input
                                type="number"
                                min={1}
                                value={returnTripDraft.passengers}
                                onChange={(e) => setReturnTripDraft({ ...returnTripDraft, passengers: parseInt(e.target.value) || 1 })}
                                className="bg-white border-gray-200"
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-sm font-medium text-gray-700">Luggage</label>
                            <Input
                                type="number"
                                min={0}
                                value={returnTripDraft.luggage}
                                onChange={(e) => setReturnTripDraft({ ...returnTripDraft, luggage: parseInt(e.target.value) || 0 })}
                                className="bg-white border-gray-200"
                            />
                        </div>
                        <div className="space-y-1 col-span-2">
                            <label className="text-sm font-medium text-gray-700">Vehicle Type</label>
                            <Select
                                value={returnTripDraft.vehicle_type}
                                onValueChange={(val) => setReturnTripDraft({ ...returnTripDraft, vehicle_type: val })}
                            >
                                <SelectTrigger className="bg-white border-gray-200">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-white border-gray-200">
                                    {dynamicVehicleOptions.map((v) => (
                                        <SelectItem key={v} value={v}>{v}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {selectedBooking && returnTripDraft.vehicle_type !== selectedBooking.vehicle_type && (
                                <p className="text-[11px] text-amber-600 font-medium">
                                    Different from outbound vehicle ({selectedBooking.vehicle_type})
                                </p>
                            )}
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowReturnPrompt(false)}>Cancel</Button>
                        <Button className="bg-primary text-black hover:bg-black hover:text-white font-bold" onClick={generateReturnTrip}>
                            Continue to Booking Form
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={showPaymentConfirm} onOpenChange={setShowPaymentConfirm}>
                <DialogContent className="bg-white border-gray-200 text-gray-900 sm:max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Has the customer paid?</DialogTitle>
                        <DialogDescription>
                            This decides whether the booking gets marked <strong>Paid</strong>. The receipt email sends either way.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="flex-col gap-2 sm:flex-col sm:space-x-0">
                        <Button
                            className="w-full bg-green-600 hover:bg-green-700 text-white font-bold"
                            onClick={() => { setShowPaymentConfirm(false); if (selectedBooking) sendReceiptEmail(selectedBooking, true); }}
                        >
                            ✅ Yes — Mark Paid & Send Receipt
                        </Button>
                        <Button
                            variant="outline"
                            className="w-full"
                            onClick={() => { setShowPaymentConfirm(false); if (selectedBooking) sendReceiptEmail(selectedBooking, false); }}
                        >
                            Not Yet — Send Receipt Only
                        </Button>
                        <Button variant="ghost" className="w-full text-gray-500" onClick={() => setShowPaymentConfirm(false)}>Cancel</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Create Booking Sheet */}
            <Sheet open={isCreating} onOpenChange={(open) => { setIsCreating(open); if (!open) setBookingFieldErrors({}); }}>
                <SheetContent className="overflow-y-auto bg-white border-l border-gray-200 text-gray-900 w-full sm:max-w-xl">
                    <SheetHeader className="text-left mb-6">
                        <SheetTitle className="text-2xl font-bold text-gray-900">Create New Booking</SheetTitle>
                        <SheetDescription className="text-gray-500">
                            Manually add a booking from WhatsApp or other sources.
                        </SheetDescription>
                    </SheetHeader>

                    <div className="space-y-6">
                        {/* Quick fill: paste the ChatGPT-formatted summary of a WhatsApp chat */}
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <label htmlFor="booking-paste" className="text-sm font-bold text-emerald-800">Quick fill from WhatsApp</label>
                                <button
                                    type="button"
                                    onClick={() => { navigator.clipboard?.writeText(CHATGPT_BOOKING_PROMPT); setPromptCopied(true); setTimeout(() => setPromptCopied(false), 2000); }}
                                    className="text-xs font-semibold text-emerald-700 hover:underline"
                                >
                                    {promptCopied ? 'Copied ✓ paste it in ChatGPT' : 'Copy ChatGPT prompt'}
                                </button>
                            </div>
                            <textarea
                                id="booking-paste"
                                value={pasteText}
                                onChange={(e) => { setPasteText(e.target.value); setPasteResult(null); }}
                                rows={7}
                                placeholder={PASTE_PLACEHOLDER}
                                className="w-full rounded-lg border border-emerald-200 bg-white p-2 text-sm outline-none focus:border-emerald-500"
                            />
                            <div className="flex flex-wrap items-center gap-2">
                                <Button type="button" size="sm" disabled={!pasteText.trim()} onClick={fillFromPaste} className="bg-emerald-600 hover:bg-emerald-700 text-white">Fill form</Button>
                                {pasteText && <button type="button" onClick={() => { setPasteText(''); setPasteResult(null); }} className="text-xs text-gray-500 hover:underline">Clear</button>}
                            </div>
                            {pasteResult && (
                                <div className="text-xs space-y-1">
                                    <p className={pasteResult.filled.length ? 'text-emerald-800' : 'text-red-600'}>
                                        {pasteResult.filled.length ? `Filled ${pasteResult.filled.length}: ${pasteResult.filled.join(', ')}. Check below, then Create.` : 'Nothing recognised. Put each detail on its own line.'}
                                    </p>
                                    {pasteResult.unread.length > 0 && (
                                        <p className="text-amber-700">Not understood (fill by hand): {pasteResult.unread.join(' · ')}</p>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Booking Type */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">Booking Type</label>
                            <div className="grid grid-cols-2 gap-1.5 p-1.5 bg-gray-100 rounded-xl">
                                <button
                                    type="button"
                                    onClick={() => setNewBooking({ ...newBooking, booking_type: 'passenger' })}
                                    className={`flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-bold transition-all ${newBooking.booking_type !== 'delivery' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}
                                >
                                    <Users className="w-4 h-4" /> Passenger Transfer
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setNewBooking({ ...newBooking, booking_type: 'delivery', has_return_trip: false, trip_type: 'point_to_point' })}
                                    className={`flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-bold transition-all ${newBooking.booking_type === 'delivery' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}
                                >
                                    <Package className="w-4 h-4" /> Delivery / Item Transfer
                                </button>
                            </div>
                        </div>

                        {/* Customer Info */}
                        <div className="space-y-4">
                            <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">{newBooking.booking_type === 'delivery' ? 'Sender Details' : 'Customer Details'}</h3>
                            {duplicateFound && (
                                <div className="bg-red-50 border border-red-200 p-3 rounded-lg flex items-center gap-3 animate-pulse">
                                    <AlertTriangle className="w-5 h-5 text-red-600" />
                                    <div className="flex-1">
                                        <p className="text-xs font-bold text-red-700">Possible Duplicate!</p>
                                        <p className="text-[10px] text-red-600">This client already has a booking at this date/time.</p>
                                    </div>
                                    <Button size="sm" variant="outline" className="h-7 text-[10px]" onClick={() => openBookingDetails(duplicateFound)}>View Old</Button>
                                </div>
                            )}
                            {loyaltyCount >= 3 && (
                                <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg flex items-center gap-3">
                                    <Crown className="w-5 h-5 text-amber-500 fill-amber-500 shrink-0" />
                                    <div className="flex-1">
                                        <p className="text-xs font-bold text-amber-700">Loyal Customer — {loyaltyCount + 1}th booking</p>
                                        <p className="text-[10px] text-amber-600">Consider offering a loyalty discount or promo code.</p>
                                    </div>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-7 text-[10px]"
                                        onClick={() => setNewBooking(prev => ({ ...prev, tags: prev.tags ? `${prev.tags}, Loyal Customer` : 'Loyal Customer' }))}
                                    >
                                        + Tag Loyal
                                    </Button>
                                </div>
                            )}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-sm font-medium text-gray-700">Full Name</label>
                                    <Input
                                        placeholder="John Doe"
                                        value={newBooking.customer_name}
                                        onChange={(e) => setNewBooking({ ...newBooking, customer_name: e.target.value })}
                                        className="bg-white border-gray-200 focus:border-primary"
                                    />
                                    {nameSuggestions.length > 0 && (
                                        <div className="flex flex-wrap gap-1 pt-1">
                                            {nameSuggestions.map((s) => (
                                                <button
                                                    key={s.id}
                                                    type="button"
                                                    onClick={() => {
                                                        setNewBooking(prev => ({
                                                            ...prev,
                                                            customer_name: s.customer_name,
                                                            customer_phone: s.customer_phone,
                                                            customer_email: s.customer_email
                                                        }));
                                                        setNameSuggestions([]);
                                                    }}
                                                    className="text-[10px] px-2 py-1 rounded-full bg-primary/10 text-primary border border-primary/30 hover:bg-primary/20 font-semibold"
                                                >
                                                    {s.customer_name} · {s.customer_phone}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                <div className="space-y-1">
                                    <label className="text-sm font-medium text-gray-700">Phone Number</label>
                                    <div className="relative">
                                        <Input
                                            placeholder="+966..."
                                            value={newBooking.customer_phone}
                                            onChange={(e) => setNewBooking({ ...newBooking, customer_phone: e.target.value })}
                                            className="bg-white border-gray-200 focus:border-primary"
                                        />
                                        <div className="absolute right-3 top-2.5">
                                            <div className="w-2 h-2 rounded-full bg-primary/20 animate-ping"></div>
                                        </div>
                                    </div>
                                    <p className="text-[10px] text-gray-400">Searching repeat customer as you type...</p>
                                </div>
                                {pastTrips.length > 0 && (
                                    <div className="sm:col-span-2 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 space-y-2">
                                        <p className="text-sm font-bold text-emerald-800">Repeat customer: earlier trips</p>
                                        <p className="text-[11px] text-emerald-700">Pick one to fill route, vehicle, passengers and price. Then set the new date and time.</p>
                                        <div className="space-y-1.5">
                                            {pastTrips.map(t => (
                                                <div key={t.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-white border border-emerald-100 px-2.5 py-2">
                                                    <div className="flex-1 min-w-[180px] text-xs text-gray-700">
                                                        <span className="font-semibold text-gray-900">{t.pickup_location || '?'} → {t.destination || '?'}</span>
                                                        <span className="block text-[11px] text-gray-500">{t.pickup_date || 'No date'} · {t.vehicle_type || '—'} · {t.passengers || 1} pax{t.total_price ? ` · ${t.currency || 'SAR'} ${t.total_price}` : ''}</span>
                                                    </div>
                                                    <button type="button" onClick={() => setNewBooking(prev => ({ ...prev, ...rebookFields(t), pickup_date: prev.pickup_date, pickup_time: prev.pickup_time }))}
                                                        className="rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700">Same trip</button>
                                                    <button type="button" onClick={() => setNewBooking(prev => ({ ...prev, ...rebookFields(t, true), pickup_date: prev.pickup_date, pickup_time: prev.pickup_time }))}
                                                        className="rounded-md border border-emerald-300 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100">Reverse</button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                <div className="sm:col-span-2 space-y-1">
                                    <label className="text-sm font-medium text-gray-700">Email Address</label>
                                    <Input
                                        type="email"
                                        placeholder="customer@example.com"
                                        value={newBooking.customer_email}
                                        onChange={(e) => setNewBooking({ ...newBooking, customer_email: e.target.value })}
                                        className="bg-white border-gray-200 focus:border-primary"
                                    />
                                    <p className="text-[10px] text-gray-400">Also matches repeat customers by email if phone is empty.</p>
                                </div>
                            </div>
                        </div>

                        {/* Trip Info */}
                        <div className="space-y-4">
                            <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Trip Information</h3>
                            <div className="space-y-4">
                                {rateCards.length > 0 && (
                                    <div className="space-y-1">
                                        <label className="text-sm font-medium text-gray-700">Company (B2B, optional)</label>
                                        <Input
                                            list="b2b-company-names-booking"
                                            placeholder="Type a company to auto-suggest their negotiated rate"
                                            value={b2bCompany}
                                            onChange={(e) => setB2bCompany(e.target.value)}
                                            className="bg-white border-gray-200"
                                        />
                                        <datalist id="b2b-company-names-booking">
                                            {Array.from(new Set(rateCards.map(r => r.company_name))).map(c => <option key={c} value={c} />)}
                                        </datalist>
                                    </div>
                                )}
                                {(() => {
                                    const match = getMatchingRateCard(b2bCompany, newBooking.pickup_location || '', newBooking.destination || '', newBooking.vehicle_type || '');
                                    if (!match) return null;
                                    return (
                                        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 flex items-center justify-between text-sm">
                                            <span className="text-emerald-700 font-semibold">💼 {match.company_name} negotiated rate: {match.currency} {match.rate}</span>
                                            <Button size="sm" className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => setNewBooking({ ...newBooking, total_price: match.rate, currency: match.currency })}>
                                                Use This Rate
                                            </Button>
                                        </div>
                                    );
                                })()}
                                <div className="space-y-1">
                                    <label className="text-sm font-medium text-gray-700">Pickup Location</label>
                                    <Input
                                        placeholder="Hotel, Airport, etc."
                                        value={newBooking.pickup_location || ''}
                                        onChange={(e) => setNewBooking({ ...newBooking, pickup_location: e.target.value })}
                                        className="bg-white border-gray-200"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-sm font-medium text-gray-700">{newBooking.booking_type === 'delivery' ? 'Delivery Location' : 'Destination'}</label>
                                    <Input
                                        placeholder="Hotel, Airport, etc."
                                        value={newBooking.destination || ''}
                                        onChange={(e) => setNewBooking({ ...newBooking, destination: e.target.value })}
                                        className="bg-white border-gray-200"
                                    />
                                </div>

                                {newBooking.booking_type === 'delivery' && (
                                    <div className="space-y-4 p-4 bg-amber-50/50 border border-dashed border-amber-200 rounded-xl">
                                        <div className="flex items-center gap-2 -mb-1">
                                            <Package className="w-4 h-4 text-amber-600" />
                                            <span className="text-xs font-bold text-amber-700 uppercase tracking-wide">Recipient &amp; Item Details</span>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div className="space-y-1">
                                                <label className="text-sm font-medium text-gray-700">Recipient Name</label>
                                                <Input
                                                    value={newBooking.recipient_name || ''}
                                                    onChange={(e) => setNewBooking({ ...newBooking, recipient_name: e.target.value })}
                                                    className="bg-white border-gray-200"
                                                    placeholder="Who will receive the item?"
                                                />
                                                {bookingFieldErrors.recipient_name && <p className="text-red-500 text-xs mt-1">{bookingFieldErrors.recipient_name}</p>}
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-sm font-medium text-gray-700">Recipient Phone</label>
                                                <Input
                                                    value={newBooking.recipient_phone || ''}
                                                    onChange={(e) => setNewBooking({ ...newBooking, recipient_phone: e.target.value })}
                                                    className="bg-white border-gray-200"
                                                    placeholder="+966..."
                                                />
                                                {bookingFieldErrors.recipient_phone && <p className="text-red-500 text-xs mt-1">{bookingFieldErrors.recipient_phone}</p>}
                                            </div>
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-sm font-medium text-gray-700">Item Type</label>
                                            <div className="flex flex-wrap gap-1">
                                                {DELIVERY_ITEM_TYPES.map((it) => (
                                                    <span
                                                        key={it.value}
                                                        onClick={() => setNewBooking({ ...newBooking, item_type: it.value })}
                                                        className={`text-[11px] px-2 py-1 rounded cursor-pointer transition-colors border ${newBooking.item_type === it.value ? 'bg-amber-500 border-amber-600 text-white font-bold' : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-100'}`}
                                                    >
                                                        {it.label}
                                                    </span>
                                                ))}
                                            </div>
                                            {bookingFieldErrors.item_type && <p className="text-red-500 text-xs mt-1">{bookingFieldErrors.item_type}</p>}
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-sm font-medium text-gray-700">Item Description</label>
                                            <Input
                                                value={newBooking.item_description || ''}
                                                onChange={(e) => setNewBooking({ ...newBooking, item_description: e.target.value })}
                                                className="bg-white border-gray-200"
                                                placeholder="e.g. Brown leather bag with a red ribbon"
                                            />
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div className="space-y-1">
                                                <label className="text-sm font-medium text-gray-700">Number of Items</label>
                                                <CounterControl
                                                    value={newBooking.item_count ?? 1}
                                                    onChange={(n) => setNewBooking({ ...newBooking, item_count: n })}
                                                    min={1}
                                                    size="sm"
                                                    aria-label="item count"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-sm font-medium text-gray-700">Size / Weight</label>
                                                <Input
                                                    value={newBooking.item_size_weight || ''}
                                                    onChange={(e) => setNewBooking({ ...newBooking, item_size_weight: e.target.value })}
                                                    className="bg-white border-gray-200"
                                                    placeholder="e.g. Small bag, ~2kg"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
                                    <ItineraryLegsEditor
                                        first={newBooking}
                                        legs={newBooking.itinerary_legs || []}
                                        onChange={(legs) => setNewBooking({ ...newBooking, itinerary_legs: legs })}
                                        minDate={newBooking.pickup_date}
                                    />
                                </div>
                                <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
                                    <AdditionalStopsEditor
                                        stops={newBooking.additional_stops || []}
                                        onChange={(stops) => setNewBooking({ ...newBooking, additional_stops: stops })}
                                    />
                                </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="space-y-1">
                                            <label className="text-sm font-medium text-gray-700">Distance (km)</label>
                                            <Input
                                                type="number"
                                                min={0}
                                                placeholder="e.g. 95"
                                                value={newBooking.distance_km ?? ''}
                                                onChange={(e) => setNewBooking({ ...newBooking, distance_km: e.target.value ? Number(e.target.value) : undefined })}
                                                className="bg-white border-gray-200"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-sm font-medium text-gray-700">Est. Duration</label>
                                            <Input
                                                placeholder="e.g. 1 hr 15 min"
                                                value={newBooking.duration_estimate || ''}
                                                onChange={(e) => setNewBooking({ ...newBooking, duration_estimate: e.target.value })}
                                                className="bg-white border-gray-200"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-sm font-medium text-gray-700">Pickup Date</label>
                                            <Input
                                                type="date"
                                                value={newBooking.pickup_date || ''}
                                                onChange={(e) => setNewBooking({ ...newBooking, pickup_date: e.target.value })}
                                                className="bg-white border-gray-200"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-sm font-medium text-gray-700">Pickup Time</label>
                                            <Input
                                                type="time"
                                                value={newBooking.pickup_time || ''}
                                                onChange={(e) => setNewBooking({ ...newBooking, pickup_time: e.target.value })}
                                                className="bg-white border-gray-200"
                                            />
                                        </div>
                                        <div className="space-y-1 sm:col-span-2">
                                            <label className="text-sm font-medium text-gray-700">Trip End Date (For multi-day bookings)</label>
                                            <Input
                                                type="date"
                                                value={newBooking.trip_end_date || ''}
                                                min={newBooking.pickup_date}
                                                onChange={(e) => setNewBooking({ ...newBooking, trip_end_date: e.target.value })}
                                                className="bg-white border-gray-200"
                                            />
                                            {newBooking.trip_end_date && newBooking.trip_end_date !== newBooking.pickup_date && (
                                                <p className="text-xs text-primary font-semibold">
                                                    {getTripDayCount(newBooking.pickup_date, newBooking.trip_end_date)} day package ({newBooking.pickup_date} → {newBooking.trip_end_date})
                                                </p>
                                            )}
                                        </div>
                                        <div className="space-y-1 sm:col-span-2">
                                            <label className="text-sm font-medium text-gray-700">Flight Number (If applicable)</label>
                                            <Input
                                                placeholder="e.g. SV123 or EK803"
                                                value={newBooking.flight_number}
                                                onChange={(e) => setNewBooking({ ...newBooking, flight_number: e.target.value })}
                                                className="bg-white border-gray-200"
                                            />
                                        </div>
                                        <div className="space-y-1 sm:col-span-2">
                                            <label className="text-sm font-medium text-gray-700">Passenger Nationality (border crossings)</label>
                                            <Input
                                                placeholder="e.g. 2 British, 1 American"
                                                maxLength={200}
                                                value={newBooking.passenger_nationality || ''}
                                                onChange={(e) => setNewBooking({ ...newBooking, passenger_nationality: e.target.value })}
                                                className="bg-white border-gray-200"
                                            />
                                        </div>
                                    </div>
                            </div>
                        </div>

                        {/* Vehicle Info */}
                        <div className="space-y-4">
                            <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Vehicle & Pricing</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-sm font-medium text-gray-700">Vehicle Type</label>
                                    <Input
                                        value={newBooking.vehicle_type || ''}
                                        onChange={(e) => setNewBooking({ ...newBooking, vehicle_type: e.target.value })}
                                        className="bg-white border-gray-200"
                                        placeholder="e.g. Toyota Camry, or type a custom vehicle"
                                    />
                                    <div className="flex flex-wrap gap-1 pt-1">
                                        {dynamicVehicleOptions.map((v) => (
                                            <span
                                                key={v}
                                                onClick={() => setNewBooking({ ...newBooking, vehicle_type: v })}
                                                className={`text-[10px] px-1.5 py-0.5 rounded cursor-pointer transition-colors border ${
                                                    newBooking.vehicle_type === v
                                                    ? 'bg-primary border-primary text-black font-bold'
                                                    : 'bg-gray-100 border-gray-200 text-gray-700 hover:bg-gray-200'
                                                }`}
                                            >
                                                {v}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-sm font-medium text-gray-700">Total Price</label>
                                    <div className="flex gap-2">
                                        <Input
                                            type="number"
                                            placeholder="0.00"
                                            value={newBooking.total_price ?? ''}
                                            onChange={(e) => setNewBooking({ ...newBooking, total_price: e.target.value === '' ? undefined : parseFloat(e.target.value) })}
                                            className="bg-white border-gray-200 font-bold"
                                        />
                                        <label className="flex items-center gap-1 text-xs font-bold text-gray-700 whitespace-nowrap" title="Add 15% VAT on top of the price">
                                            <input type="checkbox" checked={!!newBooking.vat_added} onChange={(e) => setNewBooking({ ...newBooking, vat_added: e.target.checked })} /> +15% VAT
                                        </label>
                                        <Button
                                            variant="outline"
                                            size="icon"
                                            onClick={() => suggestPrice(newBooking.pickup_location || '', newBooking.destination || '', newBooking.vehicle_type, 'new')}
                                            title="Suggest standard price"
                                        >
                                            <Calculator className="h-4 w-4" />
                                        </Button>
                                    </div>
                                    <div className="flex gap-1 mt-1 flex-wrap">
                                        {['SAR', 'USD', 'AED', 'EUR', 'KWD', 'OMR'].map((c) => (
                                            <span
                                                key={c}
                                                onClick={() => setNewBooking({ ...newBooking, currency: c })}
                                                className={`text-[10px] px-1.5 py-0.5 rounded cursor-pointer border transition-colors ${
                                                    (newBooking.currency || 'SAR') === c
                                                    ? 'bg-primary border-primary text-black font-bold'
                                                    : 'bg-gray-100 border-gray-200 text-gray-600 hover:bg-gray-200'
                                                }`}
                                            >
                                                {c}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-sm font-medium text-gray-700">Deposit Paid (e.g. online advance)</label>
                                    <Input
                                        type="number"
                                        min={0}
                                        step="0.01"
                                        placeholder="0.00"
                                        value={newBooking.deposit_amount ?? ''}
                                        onChange={(e) => setNewBooking({ ...newBooking, deposit_amount: e.target.value ? parseFloat(e.target.value) : null })}
                                        className="bg-white border-gray-200 font-bold"
                                    />
                                    {newBooking.vat_added && !!newBooking.total_price && (
                                        <p className="text-xs text-gray-600">Customer pays <b>{newBooking.currency || 'SAR'} {withVat(newBooking.total_price)}</b> ({newBooking.total_price} + {vatOf(newBooking.total_price)} VAT)</p>
                                    )}
                                    {!!newBooking.total_price && (
                                        <p className="text-[11px] text-gray-500">
                                            Balance due: <strong className="text-gray-900">{newBooking.currency || 'SAR'} {(newBooking.total_price - (newBooking.deposit_amount || 0)).toFixed(2)}</strong>
                                        </p>
                                    )}
                                </div>
                                <div className="sm:col-span-2 rounded-lg border border-gray-200 bg-gray-50 p-3">
                                    <VehicleOptionsEditor
                                        options={newBooking.vehicle_options || []}
                                        onChange={(next) => setNewBooking({ ...newBooking, vehicle_options: next })}
                                        defaultCurrency={newBooking.currency || 'SAR'}
                                        defaultTrip={newBooking.has_return_trip ? 'round_trip' : 'one_way'}
                                        vehicleSuggestions={dynamicVehicleOptions}
                                    />
                                </div>
                                {newBooking.booking_type !== 'delivery' && (
                                <>
                                <div className="space-y-1">
                                    <label className="text-sm font-medium text-gray-700">Passengers</label>
                                    <CounterControl
                                        value={newBooking.passengers ?? 1}
                                        onChange={(n) => setNewBooking({ ...newBooking, passengers: n })}
                                        min={1}
                                        size="sm"
                                        aria-label="passengers"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-sm font-medium text-gray-700">Luggage</label>
                                    {/* Never capped to vehicle capacity — admin can always record more bags than nominal. */}
                                    <CounterControl
                                        value={newBooking.luggage ?? 0}
                                        onChange={(n) => setNewBooking({ ...newBooking, luggage: n })}
                                        min={0}
                                        max={50}
                                        enforceMax
                                        size="sm"
                                        aria-label="luggage"
                                    />
                                </div>
                                </>
                                )}
                                <div className="space-y-1">
                                    <label className="text-sm font-medium text-gray-700">Payment Status</label>
                                    <Select
                                        value={newBooking.payment_status}
                                        onValueChange={(val: any) => setNewBooking({ ...newBooking, payment_status: val })}
                                    >
                                        <SelectTrigger className="bg-white border-gray-200">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="bg-white border-gray-200">
                                            <SelectItem value="unpaid">Unpaid</SelectItem>
                                            <SelectItem value="paid">Paid</SelectItem>
                                            <SelectItem value="partial">Partial</SelectItem>
                                            <SelectItem value="refunded">Refunded</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-sm font-medium text-gray-700">Driver Name</label>
                                    <div className="flex gap-1.5">
                                        <Input
                                            placeholder="Assign later"
                                            value={newBooking.driver_name}
                                            onChange={(e) => setNewBooking({ ...newBooking, driver_name: e.target.value })}
                                            className="bg-white border-gray-200 flex-1 min-w-0"
                                        />
                                        {approvedDrivers.length > 0 && (
                                            <select
                                                value=""
                                                onChange={(e) => {
                                                    const driver = approvedDrivers.find(d => d.id === e.target.value);
                                                    if (driver) setNewBooking({ ...newBooking, driver_name: driver.full_name, driver_phone: driver.phone_number || newBooking.driver_phone, commission_rate: driver.commission_rate ?? newBooking.commission_rate });
                                                }}
                                                className="h-10 text-[11px] bg-white border border-gray-200 rounded-md px-1 w-20 shrink-0"
                                                title="Quick pick from approved drivers"
                                            >
                                                <option value="">Pick...</option>
                                                {approvedDrivers.map(d => <option key={d.id} value={d.id}>{d.full_name}</option>)}
                                            </select>
                                        )}
                                    </div>
                                    {(() => {
                                        const conflict = newBooking.driver_name && newBooking.pickup_date
                                            ? getDriverConflict(newBooking.driver_name, newBooking.pickup_date)
                                            : undefined;
                                        return conflict ? (
                                            <p className="text-[10px] text-red-600 font-semibold">⚠️ Already assigned to {conflict.customer_name} on this date ({formatTime12h(conflict.pickup_time)})</p>
                                        ) : null;
                                    })()}
                                </div>
                                <div className="space-y-1">
                                    <label className="text-sm font-medium text-gray-700">Trip cost (Internal)</label>
                                    <Input
                                        type="number"
                                        min={0}
                                        step={1}
                                        placeholder="e.g. 3000 (optional)"
                                        value={newBooking.driver_cost ?? ''}
                                        onChange={(e) => setNewBooking({ ...newBooking, driver_cost: e.target.value === '' ? null : Number(e.target.value) })}
                                        className="bg-white border-gray-200"
                                    />
                                    {(() => {
                                        const split = profitSplit(newBooking.total_price, newBooking.driver_cost ?? null);
                                        return split ? (
                                            <p className="text-[10px] text-emerald-700 font-semibold">
                                                Profit {newBooking.currency || 'SAR'} {split.profit} · Your share {split.ownerShare} · Driver share {split.driverShare}
                                            </p>
                                        ) : null;
                                    })()}
                                </div>
                                <div className="space-y-1">
                                    <label className="text-sm font-medium text-gray-700">Internal Management Tags</label>
                                    <Input
                                        placeholder="VIP, Priority, Repeat Buyer..."
                                        value={newBooking.tags}
                                        onChange={(e) => setNewBooking({ ...newBooking, tags: e.target.value })}
                                        className="bg-white border-gray-200"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-sm font-medium text-gray-700">Payment Method</label>
                                    <Select
                                        value={newBooking.payment_method || 'Cash to Driver'}
                                        onValueChange={(val) => setNewBooking({ ...newBooking, payment_method: val })}
                                    >
                                        <SelectTrigger className="bg-white border-gray-200">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="bg-white border-gray-200">
                                            <SelectItem value="Cash to Driver">Cash to Driver</SelectItem>
                                            <SelectItem value="Credit Card">Credit Card</SelectItem>
                                            <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                                            <SelectItem value="Online Payment">Online Payment</SelectItem>
                                            <SelectItem value="Complimentary">Complimentary</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                {newBooking.booking_type !== 'delivery' && (
                                <>
                                <div className="space-y-1">
                                    <label className="text-sm font-medium text-gray-700">Trip Type</label>
                                    <button
                                        type="button"
                                        onClick={() => setNewBooking({ ...newBooking, trip_type: newBooking.trip_type === 'hourly' ? 'point_to_point' : 'hourly', has_return_trip: false, duration_hours: newBooking.trip_type === 'hourly' ? undefined : newBooking.duration_hours })}
                                        className={`h-9 px-4 rounded-md text-[11px] font-black uppercase tracking-widest transition-all border ${
                                            newBooking.trip_type === 'hourly'
                                            ? 'bg-amber-500 text-white border-amber-600'
                                            : 'bg-white text-gray-400 border-gray-200 hover:border-gray-300'
                                        }`}
                                    >
                                        {newBooking.trip_type === 'hourly' ? '⏱ Hourly Hire' : 'Point to Point'}
                                    </button>
                                </div>
                                {newBooking.trip_type === 'hourly' ? (
                                    <div className="space-y-1">
                                        <label className="text-sm font-medium text-gray-700">Duration (hours)</label>
                                        <Input
                                            type="number"
                                            min={1}
                                            value={newBooking.duration_hours ?? ''}
                                            onChange={(e) => setNewBooking({ ...newBooking, duration_hours: e.target.value ? Number(e.target.value) : undefined })}
                                            className="bg-white border-gray-200"
                                        />
                                        {newBooking.duration_hours && newBooking.vehicle_type && hourlyRates[newBooking.vehicle_type] > 0 && (
                                            <div className="bg-amber-50 border border-amber-200 rounded-lg p-2 mt-1 flex items-center justify-between text-[11px]">
                                                <span className="text-amber-700 font-semibold">
                                                    {hourlyRates[newBooking.vehicle_type]}/hr × {newBooking.duration_hours}h = SAR {hourlyRates[newBooking.vehicle_type] * newBooking.duration_hours}
                                                </span>
                                                <Button
                                                    size="sm"
                                                    className="h-6 text-[10px] bg-amber-600 hover:bg-amber-700 text-white"
                                                    onClick={() => setNewBooking({ ...newBooking, total_price: hourlyRates[newBooking.vehicle_type!] * newBooking.duration_hours! })}
                                                >
                                                    Use
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="space-y-1">
                                        <label className="text-sm font-medium text-gray-700">Round Trip?</label>
                                        <button
                                            type="button"
                                            onClick={() => setNewBooking({ ...newBooking, has_return_trip: !newBooking.has_return_trip, ...(newBooking.has_return_trip ? { return_date: '', return_time: '', return_pickup_location: '', return_destination: '' } : {}) })}
                                            className={`h-9 px-4 rounded-md text-[11px] font-black uppercase tracking-widest transition-all border ${
                                                newBooking.has_return_trip
                                                ? 'bg-blue-600 text-white border-blue-700'
                                                : 'bg-white text-gray-400 border-gray-200 hover:border-gray-300'
                                            }`}
                                        >
                                            {newBooking.has_return_trip ? '🔄 Round Trip Enabled' : 'One Way Only'}
                                        </button>
                                    </div>
                                )}
                                </>
                                )}
                            </div>
                            {newBooking.booking_type !== 'delivery' && newBooking.has_return_trip && (
                                <div className="space-y-4 p-4 bg-blue-50/40 border border-dashed border-blue-200 rounded-xl">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-blue-700 uppercase tracking-wide">Return Journey</span>
                                        <button
                                            type="button"
                                            onClick={() => setNewBooking({
                                                ...newBooking,
                                                return_pickup_location: newBooking.destination,
                                                return_destination: newBooking.pickup_location,
                                            })}
                                            className="text-[11px] font-semibold text-primary hover:underline"
                                        >
                                            Use reversed outbound locations
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="space-y-1">
                                            <label className="text-sm font-medium text-gray-700">Return Pickup Location</label>
                                            <Input
                                                value={newBooking.return_pickup_location || ''}
                                                onChange={(e) => setNewBooking({ ...newBooking, return_pickup_location: e.target.value })}
                                                placeholder="e.g. Makkah Hotel"
                                                className="bg-white border-gray-200 focus:border-primary"
                                            />
                                            {bookingFieldErrors.return_pickup_location && <p className="text-red-500 text-xs mt-1">{bookingFieldErrors.return_pickup_location}</p>}
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-sm font-medium text-gray-700">Return Drop-off Location</label>
                                            <Input
                                                value={newBooking.return_destination || ''}
                                                onChange={(e) => setNewBooking({ ...newBooking, return_destination: e.target.value })}
                                                placeholder="e.g. Jeddah Airport"
                                                className="bg-white border-gray-200 focus:border-primary"
                                            />
                                            {bookingFieldErrors.return_destination && <p className="text-red-500 text-xs mt-1">{bookingFieldErrors.return_destination}</p>}
                                        </div>
                                    </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <label className="text-sm font-medium text-gray-700">Return Date</label>
                                        <Input
                                            type="date"
                                            value={newBooking.return_date || ''}
                                            min={newBooking.pickup_date}
                                            onChange={(e) => setNewBooking({ ...newBooking, return_date: e.target.value })}
                                            className="bg-white border-gray-200 focus:border-primary"
                                        />
                                        {bookingFieldErrors.return_date && <p className="text-red-500 text-xs mt-1">{bookingFieldErrors.return_date}</p>}
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-sm font-medium text-gray-700">Return Time</label>
                                        <Input
                                            type="time"
                                            value={newBooking.return_time || ''}
                                            onChange={(e) => setNewBooking({ ...newBooking, return_time: e.target.value })}
                                            className="bg-white border-gray-200 focus:border-primary"
                                        />
                                        {bookingFieldErrors.return_time ? (
                                            <p className="text-red-500 text-xs mt-1">{bookingFieldErrors.return_time}</p>
                                        ) : newBooking.return_date && newBooking.pickup_date && isSameDate(newBooking.return_date, newBooking.pickup_date) ? (
                                            <p className="text-xs text-gray-400 mt-1">Same-day round trip — must be after pickup time.</p>
                                        ) : null}
                                    </div>
                                </div>
                                </div>
                            )}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-sm font-medium text-gray-700">{newBooking.booking_type === 'delivery' ? 'Special Instructions (Client Facing)' : 'Special Requests / Notes (Client Facing)'}</label>
                                    <textarea
                                        value={newBooking.special_requests}
                                        onChange={(e) => setNewBooking({ ...newBooking, special_requests: e.target.value })}
                                        className="w-full min-h-[80px] p-2 text-sm border border-gray-200 rounded-md bg-white text-gray-900"
                                        placeholder="Enter any additional details..."
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-sm font-medium text-indigo-700 font-bold">Internal Admin Notes (Private)</label>
                                    <textarea
                                        value={newBooking.internal_notes}
                                        onChange={(e) => setNewBooking({ ...newBooking, internal_notes: e.target.value })}
                                        className="w-full min-h-[80px] p-2 text-sm border border-indigo-200 rounded-md bg-indigo-50 text-gray-900 focus:ring-1 focus:ring-indigo-300"
                                        placeholder="Private team-only notes..."
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="pt-6 flex gap-3 mt-6 border-t pt-6">
                        <Button
                            variant="outline"
                            className="flex-1"
                            onClick={() => setIsCreating(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            className="flex-1 bg-primary text-black hover:bg-black hover:text-white font-bold"
                            onClick={saveNewBooking}
                        >
                            <Plus className="w-4 h-4 mr-2" /> Create Booking
                        </Button>
                    </div>
                </SheetContent>
            </Sheet>
        </div>
    );
}

function DriverNotifyButton({ booking, onSuccess }: { booking: any; onSuccess: (id: string) => void }) {
    const [sending, setSending] = useState(false);
    const [sent, setSent] = useState(false);

    const handleNotify = async () => {
        setSending(true);
        try {
            const res = await adminFetch('/api/send-driver-assignment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ booking }),
            });
            if (res.ok) {
                setSent(true);
                onSuccess(booking.id);
                setTimeout(() => setSent(false), 4000);
            }
        } catch { /* ignore */ } finally {
            setSending(false);
        }
    };

    return (
        <button
            onClick={handleNotify}
            disabled={sending || sent}
            className={`flex items-center gap-2 w-full justify-center py-2.5 rounded-xl font-bold text-sm transition-all ${sent ? 'bg-green-100 text-green-700 border border-green-300' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}
        >
            {sent ? (
                <><CheckCircle className="w-4 h-4" /> Driver Details Sent to Customer</>
            ) : sending ? (
                <><div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> Sending...</>
            ) : (
                <><Truck className="w-4 h-4" /> Notify Customer — Driver Assigned</>
            )}
        </button>
    );
}

