'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';

export default function BookingsPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const [bookings, setBookings] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [cancellingId, setCancellingId] = useState<string | null>(null);

    useEffect(() => {
        if (authLoading) return;
        if (!user) { router.push('/login'); return; }
        loadBookings();
    }, [user, authLoading]);

    const loadBookings = async () => {
        try {
            const data = await api.getMyBookings();
            setBookings(data.bookings);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const cancelBooking = async (id: string) => {
        if (!confirm('Are you sure you want to cancel this booking?')) return;
        setCancellingId(id);
        try {
            await api.cancelBooking(id);
            setBookings(prev => prev.map(b => b.id === id ? { ...b, status: 'CANCELLED' } : b));
        } catch (err: any) {
            alert(err.message || 'Failed to cancel');
        } finally {
            setCancellingId(null);
        }
    };

    const statusColor: Record<string, string> = {
        CONFIRMED: 'badge-success',
        CANCELLED: 'badge-danger',
        COMPLETED: 'badge-blue',
        WALKIN: 'badge-warning',
    };

    if (authLoading || loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>;

    const upcoming = bookings.filter(b => b.status === 'CONFIRMED' && b.date >= new Date().toISOString().split('T')[0]);
    const past = bookings.filter(b => b.status !== 'CONFIRMED' || b.date < new Date().toISOString().split('T')[0]);

    return (
        <div className="container" style={{ paddingTop: 32, paddingBottom: 40 }}>
            <div className="fade-in" style={{ marginBottom: 32 }}>
                <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>
                    My <span className="gradient-text">Bookings</span>
                </h1>
                <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>Manage your salon appointments</p>
            </div>

            {bookings.length === 0 ? (
                <div className="glass-card" style={{ padding: 40, textAlign: 'center' }}>
                    <p style={{ fontSize: 40, marginBottom: 12 }}>📅</p>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: 16 }}>No bookings yet. Discover salons to book your first appointment!</p>
                    <button className="btn-primary" onClick={() => router.push('/salons')}>Browse Salons</button>
                </div>
            ) : (
                <>
                    {/* Upcoming */}
                    {upcoming.length > 0 && (
                        <div style={{ marginBottom: 32 }}>
                            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 16, color: 'var(--text-secondary)' }}>
                                Upcoming ({upcoming.length})
                            </h2>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                                {upcoming.map((b, i) => (
                                    <div key={b.id} className="glass-card fade-in" style={{ padding: 20, animationDelay: `${i * 0.05}s` }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                                            <div>
                                                <h3 style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: 4 }}>{b.service?.name}</h3>
                                                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                                                    at <strong>{b.salon?.name}</strong> with <strong>{b.stylist?.user?.name}</strong>
                                                </p>
                                            </div>
                                            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                                {b.paymentMethod && (
                                                    <span className="badge badge-purple">
                                                        {b.paymentMethod === 'CARD' ? 'Card' : b.paymentMethod === 'WALLET' ? 'Wallet' : 'UPI'}
                                                    </span>
                                                )}
                                                <span className={`badge ${statusColor[b.status]}`}>{b.status}</span>
                                            </div>
                                        </div>

                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, flexWrap: 'wrap', gap: 12 }}>
                                            <div style={{ display: 'flex', gap: 20, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                                <span>📅 {b.date}</span>
                                                <span>🕐 {b.startTime} - {b.endTime}</span>
                                                <span style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>₹{b.totalPrice}</span>
                                            </div>
                                            {b.status === 'CONFIRMED' && (
                                                <button
                                                    className={(!b.cancellationDeadline || new Date(b.cancellationDeadline) > new Date()) ? "btn-danger" : "btn-secondary"}
                                                    onClick={() => cancelBooking(b.id)}
                                                    disabled={cancellingId === b.id || (b.cancellationDeadline && new Date(b.cancellationDeadline) <= new Date())}
                                                    title={(b.cancellationDeadline && new Date(b.cancellationDeadline) <= new Date()) ? "Cancellation deadline has passed" : "Cancel Booking"}
                                                >
                                                    {cancellingId === b.id ? 'Cancelling...' : 'Cancel'}
                                                </button>
                                            )}
                                        </div>

                                        {b.cancellationDeadline && (
                                            <p style={{ marginTop: 8, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                                ⏰ Cancel before: {new Date(b.cancellationDeadline).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Past / Cancelled */}
                    {past.length > 0 && (
                        <div>
                            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 16, color: 'var(--text-secondary)' }}>
                                Past & Cancelled ({past.length})
                            </h2>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                                {past.map((b, i) => (
                                    <div key={b.id} className="glass-card" style={{ padding: 18, opacity: 0.7 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                                            <div>
                                                <span style={{ fontWeight: 600 }}>{b.service?.name}</span>
                                                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginLeft: 8 }}>at {b.salon?.name}</span>
                                            </div>
                                            <div style={{ display: 'flex', gap: 8 }}>
                                                <span className={`badge ${statusColor[b.status]}`}>{b.status}</span>
                                                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{b.date} {b.startTime}</span>
                                                <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>₹{b.totalPrice}</span>
                                            </div>
                                        </div>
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
