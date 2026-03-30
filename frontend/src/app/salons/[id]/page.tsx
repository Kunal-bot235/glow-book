'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api, apiFetch } from '@/lib/api';
import { useRouter, useParams } from 'next/navigation';
import Script from 'next/script';
import { RatingDisplay } from '@/components/RatingDisplay';

// SVG Icons
const MapPinIcon = () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
    </svg>
);
const UserIcon = ({ size = 15 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
    </svg>
);
const ScissorsIcon = ({ size = 15 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" />
        <line x1="20" y1="4" x2="8.12" y2="15.88" /><line x1="14.47" y1="14.48" x2="20" y2="20" />
        <line x1="8.12" y1="8.12" x2="12" y2="12" />
    </svg>
);
const PhoneIcon = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.63 3.4 2 2 0 0 1 3.6 1.22h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.77a16 16 0 0 0 6.29 6.29l1.12-1.12a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
);
const ClockIcon = ({ size = 14 }: { size?: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
    </svg>
);
const CalendarIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
    </svg>
);
const CheckCircleIcon = () => (
    <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
    </svg>
);
const SmartphoneIcon = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="5" y="2" width="14" height="20" rx="2" ry="2" /><line x1="12" y1="18" x2="12.01" y2="18" />
    </svg>
);
const CreditCardIcon = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="1" y="4" width="22" height="16" rx="2" ry="2" /><line x1="1" y1="10" x2="23" y2="10" />
    </svg>
);
const WalletIcon = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" /><path d="M3 5v14a2 2 0 0 0 2 2h16v-5" /><path d="M18 12a2 2 0 0 0 0 4h4v-4z" />
    </svg>
);

interface Salon {
    id: string; name: string; address: string; city: string; rating: number; phone: string;
    forMen: boolean; forWomen: boolean; forKids: boolean; totalReviews?: number;
    stylists: any[]; services: any[];
}
interface Slot { startTime: string; endTime: string; status: 'available' | 'booked' | 'past'; }

const SALON_IMAGES = [
    'https://images.unsplash.com/photo-1560066984-138daaa7d936?w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1562322140-8baeececf3df?w=1200&auto=format&fit=crop',
];

export default function SalonDetailPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const params = useParams();
    const salonId = params.id as string;

    const [salon, setSalon] = useState<Salon | null>(null);
    const [loading, setLoading] = useState(true);
    const [step, setStep] = useState(1);
    const [browseMode, setBrowseMode] = useState<'service' | 'stylist'>('service');
    const [browseStylist, setBrowseStylist] = useState<any>(null);
    const [selectedService, setSelectedService] = useState<any>(null);
    const [selectedStylist, setSelectedStylist] = useState<any>(null);
    const [selectedDate, setSelectedDate] = useState('');
    const [slots, setSlots] = useState<Slot[]>([]);
    const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
    const [slotsLoading, setSlotsLoading] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'CARD' | 'WALLET'>('UPI');
    const [bookingLoading, setBookingLoading] = useState(false);
    const [bookingSuccess, setBookingSuccess] = useState(false);
    const [bookingError, setBookingError] = useState('');
    const imgIdx = parseInt(salonId?.slice(-1) || '0', 16) % SALON_IMAGES.length;

    const basePrice = selectedService?.price || 0;
    const platformFee = 10;
    const pgFee = (basePrice + platformFee) * 0.02;
    const gstAmount = (platformFee + pgFee) * 0.18;
    const totalPrice = Math.round(basePrice + platformFee + pgFee + gstAmount);

    useEffect(() => {
        if (authLoading) return;
        if (!user) { router.push('/login'); return; }
        loadSalon();
    }, [user, authLoading, salonId]);

    const loadSalon = async () => {
        try { const data = await api.getSalon(salonId); setSalon(data.salon); }
        catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    const loadSlots = async (stylist: any, date: string) => {
        if (!selectedService) return;
        setSlotsLoading(true); setSelectedSlot(null);
        try {
            const p = `stylistId=${stylist.id}&date=${date}&serviceDuration=${selectedService.durationMins}`;
            const data = await api.getSlots(p);
            setSlots(data.slots);
        } catch (err) { console.error(err); }
        finally { setSlotsLoading(false); }
    };

    const selectService = (service: any, preselectedStylist?: any) => {
        setSelectedService(service);
        const stylist = preselectedStylist || salon?.stylists.find(s => s.id === service.stylistId) || salon?.stylists[0];
        setSelectedStylist(stylist);
        setStep(2);
        if (stylist && selectedDate) loadSlots(stylist, selectedDate);
    };
    const handleDateChange = (date: string) => { setSelectedDate(date); if (selectedStylist) loadSlots(selectedStylist, date); };
    const handleStylistChange = (stylist: any) => { setSelectedStylist(stylist); loadSlots(stylist, selectedDate); };

    const confirmBooking = async () => {
        if (!selectedSlot || !selectedStylist || !selectedService) return;
        setBookingLoading(true); setBookingError('');

        try {
            // For Salon Wallet, skip Razorpay and book directly
            if (paymentMethod === 'WALLET') {
                await api.createBooking({ stylistId: selectedStylist.id, serviceId: selectedService.id, salonId, date: selectedDate, startTime: selectedSlot.startTime, endTime: selectedSlot.endTime, paymentMethod });
                setBookingSuccess(true);
                return;
            }

            // Step 1: Create Razorpay order via backend
            const orderData = await apiFetch<{ orderId: string; amount: number; currency: string; keyId: string }>('/payments/create-order', {
                method: 'POST',
                body: JSON.stringify({ amount: totalPrice }),
            });

            // Step 2: Open Razorpay checkout popup
            const options = {
                key: orderData.keyId,
                amount: orderData.amount,
                currency: orderData.currency,
                name: 'GlowBook',
                description: `${selectedService.name} at ${salon?.name}`,
                order_id: orderData.orderId,
                prefill: {
                    name: user?.name || '',
                    email: user?.email || '',
                },
                theme: {
                    color: '#B5485B',
                },
                handler: async (response: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => {
                    try {
                        // Step 3: Verify payment signature
                        const verifyData = await apiFetch<{ verified: boolean }>('/payments/verify', {
                            method: 'POST',
                            body: JSON.stringify(response),
                        });

                        if (!verifyData.verified) {
                            setBookingError('Payment verification failed. Please contact support.');
                            setBookingLoading(false);
                            return;
                        }

                        // Step 4: Create booking with Razorpay payment ID
                        await api.createBooking({
                            stylistId: selectedStylist.id,
                            serviceId: selectedService.id,
                            salonId,
                            date: selectedDate,
                            startTime: selectedSlot.startTime,
                            endTime: selectedSlot.endTime,
                            paymentMethod,
                            razorpayPaymentId: response.razorpay_payment_id,
                        });
                        setBookingSuccess(true);
                    } catch (err: any) {
                        setBookingError(err.message || 'Booking failed after payment. Please contact support.');
                    } finally {
                        setBookingLoading(false);
                    }
                },
                modal: {
                    ondismiss: () => {
                        setBookingLoading(false);
                    },
                },
            };

            const rzp = new (window as any).Razorpay(options);
            rzp.on('payment.failed', (response: any) => {
                setBookingError(`Payment failed: ${response.error?.description || 'Unknown error'}`);
                setBookingLoading(false);
            });
            rzp.open();
        } catch (err: any) {
            setBookingError(err.message || 'Failed to initiate payment');
            setBookingLoading(false);
        }
    };

    const dateOptions = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(); d.setDate(d.getDate() + i);
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    });

    if (authLoading || loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>;
    if (!salon) return <div className="container" style={{ paddingTop: 40 }}><p>Salon not found.</p></div>;

    if (bookingSuccess) {
        return (
            <div className="container" style={{ paddingTop: 60 }}>
                <div className="glass-card fade-in" style={{ maxWidth: 520, margin: '0 auto', padding: 48, textAlign: 'center' }}>
                    <div style={{ color: 'var(--success)', marginBottom: 16, display: 'flex', justifyContent: 'center' }}>
                        <CheckCircleIcon />
                    </div>
                    <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 6 }}>Booking Confirmed!</h2>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: 4 }}>{salon.name}</p>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 20 }}>
                        {selectedService?.name} with {selectedStylist?.user?.name}
                    </p>
                    <div style={{ background: 'var(--bg-secondary)', borderRadius: 10, padding: '16px 20px', marginBottom: 24 }}>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: 24, flexWrap: 'wrap', fontSize: '0.9rem' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)' }}>
                                <CalendarIcon /> {selectedDate}
                            </span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)' }}>
                                <ClockIcon size={16} /> {selectedSlot?.startTime} – {selectedSlot?.endTime}
                            </span>
                        </div>
                        <div style={{ marginTop: 12, display: 'flex', justifyContent: 'center', gap: 10 }}>
                            <span className="badge badge-purple">{paymentMethod === 'CARD' ? 'Credit Card' : paymentMethod === 'WALLET' ? 'Salon Wallet' : 'UPI'}</span>
                            <span style={{ fontWeight: 700, color: 'var(--accent-primary)', fontSize: '1rem' }}>₹{totalPrice}</span>
                        </div>
                    </div>
                    <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                        <button className="btn-primary" onClick={() => router.push('/bookings')}>View My Bookings</button>
                        <button className="btn-secondary" onClick={() => router.push('/salons')}>Browse Salons</button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div>
            {/* Load Razorpay checkout script */}
            <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

            {/* Salon Header */}
            <div style={{
                background: `linear-gradient(to bottom, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.65) 100%), url('${SALON_IMAGES[imgIdx]}') center/cover no-repeat`,
                padding: '56px 20px 32px',
                color: 'white',
            }}>
                <div className="container">
                    <h1 style={{ fontSize: 'clamp(1.6rem,4vw,2.2rem)', fontWeight: 800, marginBottom: 8 }}>{salon.name}</h1>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', fontSize: '0.9rem', opacity: 0.9 }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><MapPinIcon /> {salon.address}, {salon.city}</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><UserIcon /> {salon.stylists.length} Stylists</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><ScissorsIcon /> {salon.services.length} Services</span>
                        {salon.phone && <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><PhoneIcon /> {salon.phone}</span>}
                        <RatingDisplay rating={salon.rating || 0} count={salon.totalReviews || 0} size="sm" />
                        <div style={{ display: 'flex', gap: 5, marginLeft: 'auto' }}>
                            {salon.forMen && <span className="badge badge-blue">Men</span>}
                            {salon.forWomen && <span className="badge badge-purple">Women</span>}
                            {salon.forKids && <span className="badge badge-warning">Kids</span>}
                        </div>
                    </div>
                </div>
            </div>

            <div className="container" style={{ paddingTop: 28, paddingBottom: 48 }}>
                {/* Step indicator */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 28 }}>
                    {[1, 2, 3].map(s => (
                        <div key={s} className="step-container" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div className="step-circle" style={{
                                width: 30, height: 30, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                background: step >= s ? 'var(--accent-primary)' : 'white',
                                border: step >= s ? 'none' : '1.5px solid var(--border-color)',
                                color: step >= s ? 'white' : 'var(--text-muted)',
                                fontWeight: 700, fontSize: '0.82rem', flexShrink: 0,
                                boxShadow: step >= s ? '0 2px 8px rgba(181,72,91,0.3)' : 'var(--shadow-sm)',
                            }}>
                                {step > s ? '✓' : s}
                            </div>
                            <span className="step-label" style={{ color: step >= s ? 'var(--text-primary)' : 'var(--text-muted)', fontSize: '0.85rem', fontWeight: step === s ? 600 : 400, whiteSpace: 'nowrap' }}>
                                {s === 1 ? 'Select Service' : s === 2 ? 'Pick Slot' : 'Confirm'}
                            </span>
                            {s < 3 && <div className="step-line" style={{ width: 36, height: 2, background: step > s ? 'var(--accent-primary)' : 'var(--border-color)', borderRadius: 1 }} />}
                        </div>
                    ))}
                </div>

                {/* Step 1 */}
                {step === 1 && (
                    <div className="fade-in">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
                            <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Browse by</h2>
                            <div style={{ display: 'flex', gap: 6 }}>
                                <button className={`filter-chip ${browseMode === 'service' ? 'active' : ''}`}
                                    onClick={() => { setBrowseMode('service'); setBrowseStylist(null); }}>
                                    Service
                                </button>
                                <button className={`filter-chip ${browseMode === 'stylist' ? 'active' : ''}`}
                                    onClick={() => { setBrowseMode('stylist'); setBrowseStylist(null); }}>
                                    Stylist
                                </button>
                            </div>
                        </div>

                        {browseMode === 'service' && (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%,280px),1fr))', gap: 14 }}>
                                {salon.services.map((svc: any) => (
                                    <div key={svc.id} className="glass-card" onClick={() => selectService(svc)} style={{ padding: 18, cursor: 'pointer' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                                            <h3 style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)' }}>{svc.name}</h3>
                                            <span className={`badge badge-${svc.category === 'MEN' ? 'blue' : svc.category === 'WOMEN' ? 'purple' : 'warning'}`}>{svc.category}</span>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                                                <ClockIcon /> {svc.durationMins} min
                                            </span>
                                            <span style={{ color: 'var(--accent-primary)', fontWeight: 700, fontSize: '1.05rem' }}>₹{svc.price}</span>
                                        </div>
                                        {svc.stylistId && salon.stylists.find((st: any) => st.id === svc.stylistId) && (
                                            <p style={{ color: 'var(--text-muted)', fontSize: '0.78rem', marginTop: 8, borderTop: '1px solid var(--border-light)', paddingTop: 8 }}>
                                                by {salon.stylists.find((st: any) => st.id === svc.stylistId)?.user?.name}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}

                        {browseMode === 'stylist' && !browseStylist && (
                            <div>
                                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 14 }}>Select a stylist to view their services</p>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%,220px),1fr))', gap: 14 }}>
                                    {salon.stylists.map((stylist: any) => (
                                        <div key={stylist.id} className="glass-card" onClick={() => setBrowseStylist(stylist)} style={{ padding: 24, cursor: 'pointer', textAlign: 'center' }}>
                                            <div style={{
                                                width: 56, height: 56, borderRadius: '50%', background: 'var(--accent-light)',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                margin: '0 auto 12px', color: 'var(--accent-primary)',
                                            }}>
                                                <UserIcon size={24} />
                                            </div>
                                            <h3 style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: 4 }}>{stylist.user?.name}</h3>
                                            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 6 }}>
                                                <RatingDisplay rating={stylist.user?.avgRating} count={stylist.user?.totalRatings} size="sm" showStars={false} />
                                            </div>
                                            {stylist.specialization && <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: 6 }}>{stylist.specialization}</p>}
                                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                                                {salon.services.filter((s: any) => s.stylistId === stylist.id).length} services
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {browseMode === 'stylist' && browseStylist && (
                            <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                                    <button className="btn-secondary" onClick={() => setBrowseStylist(null)} style={{ padding: '7px 16px', fontSize: '0.85rem' }}>← Back</button>
                                    <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Services by {browseStylist.user?.name}</span>
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%,280px),1fr))', gap: 14 }}>
                                    {salon.services.filter((s: any) => s.stylistId === browseStylist.id).length === 0 ? (
                                        <div className="glass-card" style={{ padding: 30, textAlign: 'center' }}>
                                            <p style={{ color: 'var(--text-muted)' }}>This stylist has no services listed yet.</p>
                                        </div>
                                    ) : salon.services.filter((s: any) => s.stylistId === browseStylist.id).map((svc: any) => (
                                        <div key={svc.id} className="glass-card" onClick={() => selectService(svc, browseStylist)} style={{ padding: 18, cursor: 'pointer' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                                                <h3 style={{ fontWeight: 600, fontSize: '0.95rem' }}>{svc.name}</h3>
                                                <span className={`badge badge-${svc.category === 'MEN' ? 'blue' : svc.category === 'WOMEN' ? 'purple' : 'warning'}`}>{svc.category}</span>
                                            </div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                                                    <ClockIcon /> {svc.durationMins} min
                                                </span>
                                                <span style={{ color: 'var(--accent-primary)', fontWeight: 700, fontSize: '1.05rem' }}>₹{svc.price}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Step 2: Slot selection */}
                {step === 2 && selectedService && (
                    <div className="fade-in">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                            <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Pick a Time Slot</h2>
                            <button className="btn-secondary" onClick={() => { setStep(1); setSelectedSlot(null); }} style={{ padding: '8px 16px', fontSize: '0.85rem' }}>← Change</button>
                        </div>

                        {/* Selected service info */}
                        <div className="glass-card" style={{ padding: '12px 16px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 14 }}>
                            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--accent-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-primary)', flexShrink: 0 }}>
                                <ScissorsIcon size={18} />
                            </div>
                            <div>
                                <span style={{ fontWeight: 600 }}>{selectedService.name}</span>
                                <div style={{ display: 'flex', gap: 14, marginTop: 3, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><ClockIcon /> {selectedService.durationMins} min</span>
                                    <span style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>₹{selectedService.price}</span>
                                </div>
                            </div>
                        </div>

                        {/* Stylist selector */}
                        {salon.stylists.length > 1 && (
                            <div style={{ marginBottom: 18 }}>
                                <label style={{ fontSize: '0.83rem', color: 'var(--text-muted)', display: 'block', marginBottom: 8, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.4px' }}>Stylist</label>
                                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                    {salon.stylists.filter(s => !selectedService.stylistId || s.id === selectedService.stylistId).map((s: any) => (
                                        <button key={s.id} className={`filter-chip ${selectedStylist?.id === s.id ? 'active' : ''}`} onClick={() => handleStylistChange(s)}>
                                            {s.user?.name} {s.specialization ? `(${s.specialization})` : ''}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Date selector */}
                        <div style={{ marginBottom: 22 }}>
                            <label style={{ fontSize: '0.83rem', color: 'var(--text-muted)', display: 'block', marginBottom: 10, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.4px' }}>Date</label>
                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                {dateOptions.map(d => {
                                    const dayName = new Date(d).toLocaleDateString('en-US', { weekday: 'short' });
                                    const dayNum = new Date(d).getDate();
                                    const monthName = new Date(d).toLocaleDateString('en-US', { month: 'short' });
                                    const isSelected = selectedDate === d;
                                    return (
                                        <button key={d} onClick={() => handleDateChange(d)} style={{
                                            padding: '10px 16px', borderRadius: 10,
                                            border: isSelected ? '2px solid var(--accent-primary)' : '1.5px solid var(--border-color)',
                                            background: isSelected ? 'var(--accent-primary)' : 'white',
                                            color: isSelected ? 'white' : 'var(--text-secondary)',
                                            cursor: 'pointer', textAlign: 'center', minWidth: 62, fontFamily: 'inherit',
                                            boxShadow: isSelected ? '0 2px 8px rgba(181,72,91,0.25)' : 'var(--shadow-sm)',
                                        }}>
                                            <div style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.5px', opacity: 0.8 }}>{dayName}</div>
                                            <div style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: 2, lineHeight: 1 }}>{dayNum}</div>
                                            <div style={{ fontSize: '0.68rem', opacity: 0.8, marginTop: 2 }}>{monthName}</div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Slots */}
                        {slotsLoading ? (
                            <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><div className="spinner" /></div>
                        ) : !selectedDate ? (
                            <div className="glass-card" style={{ padding: 28, textAlign: 'center' }}>
                                <p style={{ color: 'var(--text-muted)' }}>Please select a date to view available slots.</p>
                            </div>
                        ) : slots.length === 0 ? (
                            <div className="glass-card" style={{ padding: 28, textAlign: 'center' }}>
                                <p style={{ color: 'var(--text-muted)' }}>No slots available for this date.</p>
                            </div>
                        ) : (
                            <>
                                <div style={{ display: 'flex', gap: 14, marginBottom: 12, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: '#16A34A', display: 'inline-block' }} /> Available</span>
                                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: '#DC2626', display: 'inline-block', opacity: 0.5 }} /> Booked</span>
                                    <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: '#A8A29E', display: 'inline-block' }} /> Past</span>
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px,1fr))', gap: 8 }}>
                                    {slots.map((slot, i) => (
                                        <button key={i} disabled={slot.status === 'booked' || slot.status === 'past'}
                                            className={slot.status === 'booked' ? 'slot-booked' : slot.status === 'past' ? 'slot-past' : `slot-available ${selectedSlot?.startTime === slot.startTime ? 'selected' : ''}`}
                                            onClick={() => slot.status === 'available' && setSelectedSlot(slot)}>
                                            {slot.startTime}
                                        </button>
                                    ))}
                                </div>
                            </>
                        )}

                        {selectedSlot && (
                            <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end' }}>
                                <button className="btn-primary" onClick={() => setStep(3)} style={{ padding: '12px 28px' }}>
                                    Continue →
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* Step 3: Confirm */}
                {step === 3 && selectedSlot && selectedService && (
                    <div className="fade-in">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                            <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Confirm Booking</h2>
                            <button className="btn-secondary" onClick={() => setStep(2)} style={{ padding: '8px 16px', fontSize: '0.85rem' }}>← Change Slot</button>
                        </div>

                        {/* Summary */}
                        <div className="glass-card" style={{ padding: 22, marginBottom: 22 }}>
                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: 600, marginBottom: 14 }}>Booking Summary</p>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, fontSize: '0.9rem' }}>
                                <div><span style={{ color: 'var(--text-muted)' }}>Service:</span> <strong>{selectedService.name}</strong></div>
                                <div><span style={{ color: 'var(--text-muted)' }}>Stylist:</span> <strong>{selectedStylist?.user?.name}</strong></div>
                                <div><span style={{ color: 'var(--text-muted)' }}>Date:</span> <strong>{selectedDate}</strong></div>
                                <div><span style={{ color: 'var(--text-muted)' }}>Time:</span> <strong>{selectedSlot.startTime} – {selectedSlot.endTime}</strong></div>
                                <div><span style={{ color: 'var(--text-muted)' }}>Duration:</span> <strong>{selectedService.durationMins} min</strong></div>
                            </div>
                        </div>

                        {/* Bill Details */}
                        <div className="glass-card" style={{ padding: 22, marginBottom: 22 }}>
                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: 600, marginBottom: 14 }}>Bill Details</p>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.9rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span style={{ color: 'var(--text-secondary)' }}>Item Total</span>
                                    <span style={{ fontWeight: 600 }}>₹{basePrice.toFixed(2)}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span style={{ color: 'var(--text-secondary)' }}>Platform Fee</span>
                                    <span style={{ fontWeight: 600 }}>₹{platformFee.toFixed(2)}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span style={{ color: 'var(--text-secondary)' }}>Payment Gateway Fee (2%)</span>
                                    <span style={{ fontWeight: 600 }}>₹{pgFee.toFixed(2)}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span style={{ color: 'var(--text-secondary)' }}>GST (18% on fees)</span>
                                    <span style={{ fontWeight: 600 }}>₹{gstAmount.toFixed(2)}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, paddingTop: 10, borderTop: '1px dashed var(--border-color)', fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                                    <span>To Pay</span>
                                    <span>₹{totalPrice}</span>
                                </div>
                            </div>
                        </div>

                        {bookingError && (
                            <div style={{
                                background: 'var(--danger-light)', border: '1px solid rgba(220,38,38,0.2)',
                                borderRadius: 8, padding: '10px 14px', marginBottom: 16, color: 'var(--danger)', fontSize: '0.85rem',
                            }}>{bookingError}</div>
                        )}

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, paddingTop: 20, borderTop: '1px solid var(--border-color)' }}>
                            <div>
                                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Total: </span>
                                <span style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                                    ₹{totalPrice}
                                </span>
                            </div>
                            <button className="btn-primary" onClick={confirmBooking} disabled={bookingLoading} style={{ padding: '14px 36px', fontSize: '1rem' }}>
                                {bookingLoading ? 'Processing Payment...' : `Pay ₹${totalPrice} & Book`}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
