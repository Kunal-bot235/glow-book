'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { useRouter, useParams } from 'next/navigation';

interface Salon {
    id: string; name: string; address: string; city: string; rating: number; phone: string;
    forMen: boolean; forWomen: boolean; forKids: boolean;
    stylists: any[]; services: any[];
}

interface Slot { startTime: string; endTime: string; status: 'available' | 'booked' | 'past'; }

export default function SalonDetailPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const params = useParams();
    const salonId = params.id as string;

    const [salon, setSalon] = useState<Salon | null>(null);
    const [loading, setLoading] = useState(true);
    const [step, setStep] = useState(1);

    // Browse mode: service-first or stylist-first
    const [browseMode, setBrowseMode] = useState<'service' | 'stylist'>('service');
    const [browseStylist, setBrowseStylist] = useState<any>(null);

    // Step 1: Select service
    const [selectedService, setSelectedService] = useState<any>(null);

    // Step 2: Select slot
    const [selectedStylist, setSelectedStylist] = useState<any>(null);
    const [selectedDate, setSelectedDate] = useState('');
    const [slots, setSlots] = useState<Slot[]>([]);
    const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
    const [slotsLoading, setSlotsLoading] = useState(false);

    // Step 3: Payment Method
    const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'CARD' | 'WALLET'>('UPI');
    const [bookingLoading, setBookingLoading] = useState(false);
    const [bookingSuccess, setBookingSuccess] = useState(false);
    const [bookingError, setBookingError] = useState('');

    useEffect(() => {
        if (authLoading) return;
        if (!user) { router.push('/login'); return; }
        loadSalon();
    }, [user, authLoading, salonId]);

    const loadSalon = async () => {
        try {
            const data = await api.getSalon(salonId);
            setSalon(data.salon);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const loadSlots = async (stylist: any, date: string) => {
        if (!selectedService) return;
        setSlotsLoading(true);
        setSelectedSlot(null);
        try {
            const params = `stylistId=${stylist.id}&date=${date}&serviceDuration=${selectedService.durationMins}`;
            const data = await api.getSlots(params);
            setSlots(data.slots);
        } catch (err) {
            console.error(err);
        } finally {
            setSlotsLoading(false);
        }
    };

    const selectService = (service: any, preselectedStylist?: any) => {
        setSelectedService(service);
        // Use preselected stylist from browse-by-stylist mode, or find from service
        const stylist = preselectedStylist || salon?.stylists.find(s => s.id === service.stylistId) || salon?.stylists[0];
        setSelectedStylist(stylist);
        setStep(2);
        if (stylist && selectedDate) loadSlots(stylist, selectedDate);
    };

    const selectBrowseStylist = (stylist: any) => {
        setBrowseStylist(stylist);
    };

    const handleDateChange = (date: string) => {
        setSelectedDate(date);
        if (selectedStylist) loadSlots(selectedStylist, date);
    };

    const handleStylistChange = (stylist: any) => {
        setSelectedStylist(stylist);
        loadSlots(stylist, selectedDate);
    };

    const confirmBooking = async () => {
        if (!selectedSlot || !selectedStylist || !selectedService) return;
        setBookingLoading(true);
        setBookingError('');
        try {
            await api.createBooking({
                stylistId: selectedStylist.id,
                serviceId: selectedService.id,
                salonId,
                date: selectedDate,
                startTime: selectedSlot.startTime,
                endTime: selectedSlot.endTime,
                paymentMethod,
            });
            setBookingSuccess(true);
        } catch (err: any) {
            setBookingError(err.message || 'Booking failed');
        } finally {
            setBookingLoading(false);
        }
    };

    // Date options (next 7 days)
    const dateOptions = Array.from({ length: 7 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() + i);
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    });

    if (authLoading || loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>;
    if (!salon) return <div className="container" style={{ paddingTop: 40 }}><p>Salon not found.</p></div>;

    if (bookingSuccess) {
        return (
            <div className="container" style={{ paddingTop: 60 }}>
                <div className="glass-card fade-in" style={{ maxWidth: 500, margin: '0 auto', padding: 40, textAlign: 'center' }}>
                    <div style={{ fontSize: 60, marginBottom: 16 }}>🎉</div>
                    <h2 className="gradient-text" style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 12 }}>Booking Confirmed!</h2>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: 8 }}>{salon.name}</p>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                        {selectedService?.name} with {selectedStylist?.user?.name}
                    </p>
                    <p style={{ color: 'var(--text-primary)', fontWeight: 600, marginTop: 8, fontSize: '1.1rem' }}>
                        📅 {selectedDate} &bull; 🕐 {selectedSlot?.startTime} - {selectedSlot?.endTime}
                    </p>
                    <p style={{ marginTop: 8 }}>
                        <span className="badge badge-purple">
                            {paymentMethod === 'CARD' ? 'Credit Card' : paymentMethod === 'WALLET' ? 'Salon Wallet' : 'UPI'}
                        </span>
                        &nbsp; ₹{(selectedService?.price).toFixed(0)}
                    </p>
                    <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 24 }}>
                        <button className="btn-primary" onClick={() => router.push('/bookings')}>View My Bookings</button>
                        <button className="btn-secondary" onClick={() => router.push('/salons')}>Browse Salons</button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="container" style={{ paddingTop: 32, paddingBottom: 40 }}>
            {/* Salon Header */}
            <div className="glass-card fade-in" style={{ padding: 0, overflow: 'hidden', marginBottom: 28 }}>
                <div style={{
                    height: 160,
                    background: 'linear-gradient(135deg, #6d28d9, #a855f7, #c084fc)',
                    display: 'flex',
                    alignItems: 'flex-end',
                    padding: '20px 28px',
                }}>
                    <div>
                        <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'white' }}>{salon.name}</h1>
                        <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.9rem', marginTop: 4 }}>📍 {salon.address}, {salon.city}</p>
                    </div>
                </div>
                <div style={{ padding: '16px 28px', display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
                    <span className="stars" style={{ fontSize: '1rem' }}>{'★'.repeat(Math.floor(salon.rating))}</span>
                    <span style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>{salon.rating.toFixed(1)}</span>
                    <span style={{ color: 'var(--text-muted)' }}>|</span>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>👤 {salon.stylists.length} Stylists</span>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>✂️ {salon.services.length} Services</span>
                    {salon.phone && <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>📞 {salon.phone}</span>}
                    <div style={{ display: 'flex', gap: 6, marginLeft: 'auto' }}>
                        {salon.forMen && <span className="badge badge-blue">Men</span>}
                        {salon.forWomen && <span className="badge badge-purple">Women</span>}
                        {salon.forKids && <span className="badge badge-warning">Kids</span>}
                    </div>
                </div>
            </div>

            {/* Step indicator */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 24 }}>
                {[1, 2, 3].map(s => (
                    <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{
                            width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                            background: step >= s ? 'var(--accent-gradient)' : 'var(--bg-card)',
                            border: step >= s ? 'none' : '1px solid var(--border-color)',
                            color: step >= s ? 'white' : 'var(--text-muted)',
                            fontWeight: 700, fontSize: '0.85rem',
                        }}>
                            {step > s ? '✓' : s}
                        </div>
                        <span style={{ color: step >= s ? 'var(--text-primary)' : 'var(--text-muted)', fontSize: '0.85rem', fontWeight: step === s ? 600 : 400 }}>
                            {s === 1 ? 'Select Service' : s === 2 ? 'Pick Slot' : 'Confirm'}
                        </span>
                        {s < 3 && <div style={{ width: 40, height: 2, background: step > s ? 'var(--accent-primary)' : 'var(--border-color)' }} />}
                    </div>
                ))}
            </div>

            {/* Step 1: Browse Mode Toggle + Selection */}
            {step === 1 && (
                <div className="fade-in">
                    {/* Browse Mode Toggle */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
                        <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Browse by</h2>
                        <div style={{ display: 'flex', gap: 6 }}>
                            <button
                                className={`filter-chip ${browseMode === 'service' ? 'active' : ''}`}
                                onClick={() => { setBrowseMode('service'); setBrowseStylist(null); }}
                            >
                                ✂️ Service
                            </button>
                            <button
                                className={`filter-chip ${browseMode === 'stylist' ? 'active' : ''}`}
                                onClick={() => { setBrowseMode('stylist'); setBrowseStylist(null); }}
                            >
                                👤 Stylist
                            </button>
                        </div>
                    </div>

                    {/* Browse by Service */}
                    {browseMode === 'service' && (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: 14 }}>
                            {salon.services.map((svc: any) => (
                                <div
                                    key={svc.id}
                                    className="glass-card"
                                    onClick={() => selectService(svc)}
                                    style={{ padding: 18, cursor: 'pointer' }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                                        <h3 style={{ fontWeight: 600, fontSize: '0.95rem' }}>{svc.name}</h3>
                                        <span className={`badge badge-${svc.category === 'MEN' ? 'blue' : svc.category === 'WOMEN' ? 'purple' : 'warning'}`}>
                                            {svc.category}
                                        </span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>⏱ {svc.durationMins} min</span>
                                        <span style={{ color: 'var(--accent-primary)', fontWeight: 700, fontSize: '1.1rem' }}>₹{svc.price}</span>
                                    </div>
                                    {svc.stylistId && salon.stylists.find((st: any) => st.id === svc.stylistId) && (
                                        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: 6 }}>
                                            by {salon.stylists.find((st: any) => st.id === svc.stylistId)?.user?.name}
                                        </p>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Browse by Stylist */}
                    {browseMode === 'stylist' && !browseStylist && (
                        <div>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 14 }}>Select a stylist to view their services</p>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))', gap: 14 }}>
                                {salon.stylists.map((stylist: any) => (
                                    <div
                                        key={stylist.id}
                                        className="glass-card"
                                        onClick={() => selectBrowseStylist(stylist)}
                                        style={{ padding: 20, cursor: 'pointer', textAlign: 'center' }}
                                    >
                                        <div style={{ fontSize: 36, marginBottom: 8 }}>💇</div>
                                        <h3 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 4 }}>{stylist.user?.name}</h3>
                                        {stylist.specialization && (
                                            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{stylist.specialization}</p>
                                        )}
                                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: 6 }}>
                                            {salon.services.filter((s: any) => s.stylistId === stylist.id).length} services
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Stylist selected — show their services */}
                    {browseMode === 'stylist' && browseStylist && (
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                                <button className="btn-secondary" onClick={() => setBrowseStylist(null)} style={{ padding: '6px 14px', fontSize: '0.85rem' }}>
                                    ← Back to Stylists
                                </button>
                                <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Services by {browseStylist.user?.name}</span>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: 14 }}>
                                {salon.services.filter((s: any) => s.stylistId === browseStylist.id).length === 0 ? (
                                    <div className="glass-card" style={{ padding: 30, textAlign: 'center' }}>
                                        <p style={{ color: 'var(--text-muted)' }}>This stylist has no services listed yet.</p>
                                    </div>
                                ) : (
                                    salon.services.filter((s: any) => s.stylistId === browseStylist.id).map((svc: any) => (
                                        <div
                                            key={svc.id}
                                            className="glass-card"
                                            onClick={() => selectService(svc, browseStylist)}
                                            style={{ padding: 18, cursor: 'pointer' }}
                                        >
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                                                <h3 style={{ fontWeight: 600, fontSize: '0.95rem' }}>{svc.name}</h3>
                                                <span className={`badge badge-${svc.category === 'MEN' ? 'blue' : svc.category === 'WOMEN' ? 'purple' : 'warning'}`}>
                                                    {svc.category}
                                                </span>
                                            </div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>⏱ {svc.durationMins} min</span>
                                                <span style={{ color: 'var(--accent-primary)', fontWeight: 700, fontSize: '1.1rem' }}>₹{svc.price}</span>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Step 2: Slot selection */}
            {step === 2 && selectedService && (
                <div className="fade-in">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                        <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Pick a Slot</h2>
                        <button className="btn-secondary" onClick={() => { setStep(1); setSelectedSlot(null); }} style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
                            ← Change Service
                        </button>
                    </div>

                    {/* Selected service info */}
                    <div className="glass-card" style={{ padding: 14, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span style={{ fontSize: 24 }}>✂️</span>
                        <div>
                            <span style={{ fontWeight: 600 }}>{selectedService.name}</span>
                            <span style={{ color: 'var(--text-muted)', marginLeft: 12, fontSize: '0.85rem' }}>⏱ {selectedService.durationMins} min</span>
                            <span style={{ color: 'var(--accent-primary)', marginLeft: 12, fontWeight: 700 }}>₹{selectedService.price}</span>
                        </div>
                    </div>

                    {/* Stylist selector */}
                    {salon.stylists.length > 1 && (
                        <div style={{ marginBottom: 16 }}>
                            <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Stylist</label>
                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                {salon.stylists.filter(s => !selectedService.stylistId || s.id === selectedService.stylistId).map((s: any) => (
                                    <button
                                        key={s.id}
                                        className={`filter-chip ${selectedStylist?.id === s.id ? 'active' : ''}`}
                                        onClick={() => handleStylistChange(s)}
                                    >
                                        {s.user?.name} {s.specialization ? `(${s.specialization})` : ''}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Date selector */}
                    <div style={{ marginBottom: 20 }}>
                        <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Date</label>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            {dateOptions.map(d => {
                                const dayName = new Date(d).toLocaleDateString('en-US', { weekday: 'short' });
                                const dayNum = new Date(d).getDate();
                                return (
                                    <button
                                        key={d}
                                        onClick={() => handleDateChange(d)}
                                        style={{
                                            padding: '10px 14px',
                                            borderRadius: 10,
                                            border: selectedDate === d ? '2px solid var(--accent-primary)' : '1px solid var(--border-color)',
                                            background: selectedDate === d ? 'rgba(168, 85, 247, 0.15)' : 'var(--bg-card)',
                                            color: selectedDate === d ? 'var(--accent-primary)' : 'var(--text-secondary)',
                                            cursor: 'pointer',
                                            textAlign: 'center',
                                            minWidth: 60,
                                            fontWeight: selectedDate === d ? 700 : 400,
                                        }}
                                    >
                                        <div style={{ fontSize: '0.7rem', textTransform: 'uppercase' }}>{dayName}</div>
                                        <div style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: 2 }}>{dayNum}</div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Slots grid */}
                    {slotsLoading ? (
                        <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><div className="spinner" /></div>
                    ) : !selectedDate ? (
                        <div className="glass-card" style={{ padding: 30, textAlign: 'center' }}>
                            <p style={{ color: 'var(--text-muted)' }}>Please select a date to view available slots.</p>
                        </div>
                    ) : slots.length === 0 ? (
                        <div className="glass-card" style={{ padding: 30, textAlign: 'center' }}>
                            <p style={{ color: 'var(--text-muted)' }}>No slots available for this date.</p>
                        </div>
                    ) : (
                        <>
                            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                                    <span style={{ width: 12, height: 12, borderRadius: 3, background: 'rgba(34, 197, 94, 0.4)', display: 'inline-block' }} /> Available
                                </span>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                                    <span style={{ width: 12, height: 12, borderRadius: 3, background: 'rgba(239, 68, 68, 0.3)', display: 'inline-block' }} /> Booked
                                </span>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                                    <span style={{ width: 12, height: 12, borderRadius: 3, background: 'rgba(107, 101, 128, 0.3)', display: 'inline-block' }} /> Past
                                </span>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: 8 }}>
                                {slots.map((slot, i) => (
                                    <button
                                        key={i}
                                        disabled={slot.status === 'booked' || slot.status === 'past'}
                                        className={
                                            slot.status === 'booked' ? 'slot-booked'
                                                : slot.status === 'past' ? 'slot-past'
                                                    : `slot-available ${selectedSlot?.startTime === slot.startTime ? 'selected' : ''}`
                                        }
                                        onClick={() => slot.status === 'available' && setSelectedSlot(slot)}
                                    >
                                        {slot.startTime}
                                    </button>
                                ))}
                            </div>
                        </>
                    )}

                    {selectedSlot && (
                        <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end' }}>
                            <button className="btn-primary" onClick={() => setStep(3)}>
                                Continue with {selectedSlot.startTime} →
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* Step 3: Confirm & Choose Type */}
            {step === 3 && selectedSlot && selectedService && (
                <div className="fade-in">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                        <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Confirm Booking</h2>
                        <button className="btn-secondary" onClick={() => setStep(2)} style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
                            ← Change Slot
                        </button>
                    </div>

                    {/* Summary */}
                    <div className="glass-card" style={{ padding: 20, marginBottom: 20 }}>
                        <h3 style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>Booking Summary</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, fontSize: '0.9rem' }}>
                            <div><span style={{ color: 'var(--text-muted)' }}>Service:</span> <strong>{selectedService.name}</strong></div>
                            <div><span style={{ color: 'var(--text-muted)' }}>Stylist:</span> <strong>{selectedStylist?.user?.name}</strong></div>
                            <div><span style={{ color: 'var(--text-muted)' }}>Date:</span> <strong>{selectedDate}</strong></div>
                            <div><span style={{ color: 'var(--text-muted)' }}>Time:</span> <strong>{selectedSlot.startTime} - {selectedSlot.endTime}</strong></div>
                            <div><span style={{ color: 'var(--text-muted)' }}>Duration:</span> <strong>{selectedService.durationMins} min</strong></div>
                        </div>
                    </div>

                    {/* Payment type selection */}
                    <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 12 }}>Select Payment Method</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 24 }}>
                        {([
                            { id: 'UPI', emoji: '📱', label: 'UPI', desc: 'Google Pay, PhonePe, Paytm', color: 'purple' },
                            { id: 'CARD', emoji: '💳', label: 'Credit/Debit Card', desc: 'Visa, Mastercard, RuPay', color: 'blue' },
                            { id: 'WALLET', emoji: '🏦', label: 'Salon Wallet', desc: 'Pay using your salon balance', color: 'warning' },
                        ] as const).map(pm => (
                            <div
                                key={pm.id}
                                className={`booking-type-card ${paymentMethod === pm.id ? 'selected' : ''}`}
                                onClick={() => setPaymentMethod(pm.id)}
                            >
                                <div style={{ fontSize: 24, marginBottom: 8 }}>{pm.emoji}</div>
                                <h4 style={{ fontWeight: 700, marginBottom: 4 }}>{pm.label}</h4>
                                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: 8 }}>{pm.desc}</p>
                            </div>
                        ))}
                    </div>

                    {bookingError && (
                        <div style={{
                            background: 'rgba(239, 68, 68, 0.1)',
                            border: '1px solid rgba(239, 68, 68, 0.3)',
                            borderRadius: 8,
                            padding: '10px 14px',
                            marginBottom: 16,
                            color: '#ef4444',
                            fontSize: '0.85rem',
                        }}>
                            {bookingError}
                        </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
                        <div>
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Total: </span>
                            <span style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--accent-primary)' }}>
                                ₹{(selectedService.price).toFixed(0)}
                            </span>
                        </div>
                        <button className="btn-primary" onClick={confirmBooking} disabled={bookingLoading} style={{ padding: '14px 32px', fontSize: '1rem' }}>
                            {bookingLoading ? 'Booking...' : '✨ Confirm Booking'}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
