'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { RatingDialog } from '@/components/RatingDialog';
import { RatingDisplay } from '@/components/RatingDisplay';

// SVG Icons
const CalendarIcon = () => (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/>
        <line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
);
const CalendarSmIcon = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/>
        <line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
);
const ClockIcon = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
);
const AlertIcon = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
    </svg>
);

export default function BookingsPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const [bookings, setBookings] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [cancellingId, setCancellingId] = useState<string | null>(null);
    const [today, setToday] = useState<string | null>(null);
    const [ratingBooking, setRatingBooking] = useState<any>(null);

    useEffect(() => {
        setToday(new Date().toISOString().split('T')[0]);
    }, []);

    useEffect(() => {
        if (authLoading) return;
        if (!user) { router.push('/login'); return; }
        loadBookings();
    }, [user, authLoading]);

    const loadBookings = async () => {
        try { const data = await api.getMyBookings(); setBookings(data.bookings); }
        catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    const cancelBooking = async (id: string) => {
        if (!confirm('Are you sure you want to cancel this booking?')) return;
        setCancellingId(id);
        try {
            await api.cancelBooking(id);
            setBookings(prev => prev.map(b => b.id === id ? { ...b, status: 'CANCELLED' } : b));
        } catch (err: any) { alert(err.message || 'Failed to cancel'); }
        finally { setCancellingId(null); }
    };

    const statusColor: Record<string, string> = {
        CONFIRMED: 'badge-success',
        CANCELLED: 'badge-danger',
        COMPLETED: 'badge-blue',
        WALKIN: 'badge-warning',
        DELAYED: 'badge-warning',
        RESCHEDULED: 'badge-purple',
    };

    const statusLabel: Record<string, string> = {
        CONFIRMED: 'Confirmed',
        CANCELLED: 'Cancelled',
        COMPLETED: 'Completed',
        WALKIN: 'Walk-in',
        DELAYED: 'Delayed',
        RESCHEDULED: 'Rescheduled',
    };

    if (authLoading || loading || today === null) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>;

    const now = new Date();
    const getSlotDate = (b: any) => new Date(`${b.date}T${b.startTime}:00+05:30`);

    const upcoming = bookings.filter(b => ['CONFIRMED', 'DELAYED', 'RESCHEDULED'].includes(b.status) && getSlotDate(b) > now);
    const past = bookings.filter(b => !['CONFIRMED', 'DELAYED', 'RESCHEDULED'].includes(b.status) || getSlotDate(b) <= now);

    return (
        <div className="container" style={{ paddingTop: 36, paddingBottom: 48 }}>
            {ratingBooking && (
                <RatingDialog
                    bookingId={ratingBooking.id}
                    toUserId={ratingBooking.stylist?.user?.id}
                    toUserName={ratingBooking.stylist?.user?.name}
                    isStylistRatingCustomer={false}
                    onClose={() => setRatingBooking(null)}
                    onSuccess={() => { loadBookings(); setRatingBooking(null); }}
                />
            )}

            <div className="fade-in" style={{ marginBottom: 32 }}>
                <h1 style={{ fontSize: 'clamp(1.5rem,3vw,2rem)', fontWeight: 800, color: 'var(--text-primary)' }}>
                    My Bookings
                </h1>
                <p style={{ color: 'var(--text-secondary)', marginTop: 6, fontSize: '0.95rem' }}>
                    Manage your salon appointments
                </p>
            </div>

            {bookings.length === 0 ? (
                <div className="glass-card" style={{ padding: 56, textAlign: 'center' }}>
                    <div style={{ color: 'var(--text-muted)', display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
                        <CalendarIcon />
                    </div>
                    <p style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6 }}>No bookings yet</p>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: 24, fontSize: '0.9rem' }}>
                        Discover salons to book your first appointment!
                    </p>
                    <button className="btn-primary" onClick={() => router.push('/salons')}>Browse Salons</button>
                </div>
            ) : (
                <>
                    {/* Upcoming */}
                    {upcoming.length > 0 && (
                        <div style={{ marginBottom: 36 }}>
                            <div className="section-heading">Upcoming ({upcoming.length})</div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                                {upcoming.map((b, i) => (
                                    <div key={b.id} className="glass-card fade-in" style={{ padding: 22, animationDelay: `${i * 0.05}s` }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                                            <div>
                                                <h3 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 4 }}>{b.service?.name}</h3>
                                                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                                                    at <strong>{b.salon?.name}</strong> · with <strong>{b.stylist?.user?.name}</strong>
                                                </p>
                                            </div>
                                            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                                                {b.feeWaivedDuringPromo && (
                                                    <span className="badge badge-success" style={{ fontSize: '0.68rem' }}>🎉 Free</span>
                                                )}
                                                {b.bookingFeePaid && b.bookingFeeAmount > 0 && (
                                                    <span className="badge badge-blue" style={{ fontSize: '0.68rem' }}>Fee: ₹{b.bookingFeeAmount}</span>
                                                )}
                                                <span className={`badge ${statusColor[b.status] || 'badge-success'}`}>
                                                    {statusLabel[b.status] || b.status}
                                                </span>
                                            </div>
                                        </div>

                                        <div style={{
                                            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                            marginTop: 16, flexWrap: 'wrap', gap: 12,
                                            paddingTop: 14, borderTop: '1px solid var(--border-light)',
                                        }}>
                                            <div style={{ display: 'flex', gap: 18, fontSize: '0.85rem', color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                                                <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><CalendarSmIcon /> {b.date}</span>
                                                <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}><ClockIcon /> {b.startTime} – {b.endTime}</span>
                                                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                                    <span style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>₹{b.totalPrice}</span>
                                                    <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>(at salon)</span>
                                                </span>
                                            </div>
                                            {b.status === 'CONFIRMED' && (() => {
                                                const deadlinePassed = b.cancellationDeadline && new Date(b.cancellationDeadline) <= now;
                                                return (
                                                    <button
                                                        className={deadlinePassed ? 'btn-secondary' : 'btn-danger'}
                                                        onClick={() => cancelBooking(b.id)}
                                                        disabled={cancellingId === b.id || !!deadlinePassed}
                                                        style={{ padding: '8px 18px', fontSize: '0.85rem' }}
                                                    >
                                                        {cancellingId === b.id ? 'Cancelling...' : 'Cancel'}
                                                    </button>
                                                );
                                            })()}
                                        </div>

                                        {/* Delay / Reschedule notification */}
                                        {b.status === 'RESCHEDULED' && (
                                            <p style={{ marginTop: 10, fontSize: '0.78rem', color: '#7C3AED', display: 'flex', alignItems: 'center', gap: 5, background: '#F5F3FF', padding: '8px 12px', borderRadius: 8 }}>
                                                <AlertIcon /> This booking was rescheduled due to a delay in the previous appointment.
                                            </p>
                                        )}
                                        {b.status === 'DELAYED' && (
                                            <p style={{ marginTop: 10, fontSize: '0.78rem', color: '#D97706', display: 'flex', alignItems: 'center', gap: 5, background: '#FFFBEB', padding: '8px 12px', borderRadius: 8 }}>
                                                <AlertIcon /> The current service is running late. Your slot may be adjusted.
                                            </p>
                                        )}

                                        {b.cancellationDeadline && b.status === 'CONFIRMED' && (() => {
                                            const deadline = new Date(b.cancellationDeadline);
                                            const isDeadlineFuture = deadline > now;
                                            return isDeadlineFuture ? (
                                                <p style={{ marginTop: 10, fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
                                                    <AlertIcon />
                                                    Cancel before: {deadline.toLocaleString('en-IN', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' })}
                                                </p>
                                            ) : (
                                                <p style={{ marginTop: 10, fontSize: '0.75rem', color: '#DC2626', display: 'flex', alignItems: 'center', gap: 5 }}>
                                                    <AlertIcon /> Cancellation window closed
                                                </p>
                                            );
                                        })()}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Past & Cancelled */}
                    {past.length > 0 && (
                        <div>
                            <div className="section-heading">Past & Cancelled ({past.length})</div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                {past.map((b) => (
                                    <div key={b.id} className="glass-card" style={{ padding: '16px 20px', opacity: 0.72 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                                            <div>
                                                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{b.service?.name}</span>
                                                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginLeft: 8 }}>at {b.salon?.name}</span>
                                            </div>
                                            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                                                {b.feeWaivedDuringPromo && <span className="badge badge-success" style={{ fontSize: '0.65rem' }}>Free</span>}
                                                <span className={`badge ${statusColor[b.status] || 'badge-success'}`}>
                                                    {statusLabel[b.status] || b.status}
                                                </span>
                                                <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>{b.date} · {b.startTime}</span>
                                                <span style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>₹{b.totalPrice}</span>
                                            </div>
                                        </div>
                                        {/* Rating Section */}
                                        {(b.status === 'CONFIRMED' || b.status === 'COMPLETED') && b.date < today && (
                                            <div className="mt-3 flex justify-end">
                                                {b.ratings?.some((r: any) => r.fromUserId === user?.id) ? (
                                                    <div className="text-right">
                                                        <span className="text-xs text-gray-500 block mb-1">Your Rating for {b.stylist?.user?.name}</span>
                                                        <RatingDisplay
                                                            rating={b.ratings.find((r: any) => r.fromUserId === user?.id)?.rating}
                                                            size="sm"
                                                        />
                                                    </div>
                                                ) : (
                                                    <button
                                                        onClick={() => setRatingBooking(b)}
                                                        className="px-4 py-1.5 text-sm font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-full transition-colors"
                                                    >
                                                        Rate Service
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
