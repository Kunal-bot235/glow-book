'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api, apiFetch } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { RatingDialog } from '@/components/RatingDialog';
import Script from 'next/script';
import { AnalyticsView } from './AnalyticsView';

// SVG Icon library
const CalendarIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
    </svg>
);
const CheckIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="20 6 9 17 4 12" />
    </svg>
);
const TrophyIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="8 21 12 17 16 21" /><line x1="12" y1="17" x2="12" y2="11" />
        <path d="M5 3H19" /><path d="M5 3A14 14 0 0 0 12 11 14 14 0 0 0 19 3" />
    </svg>
);
const XCircleIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" />
    </svg>
);
const ClockFutureIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
    </svg>
);
const IndianRupeeIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 3h12M6 8h12M6 13l11 8M6 13h3a4 4 0 0 0 0-5" />
    </svg>
);
const ClockIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
    </svg>
);
const UserIcon = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
    </svg>
);
const PhoneIcon = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.63 3.4 2 2 0 0 1 3.6 1.22h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.77a16 16 0 0 0 6.29 6.29l1.12-1.12a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
);
const ScissorsIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" />
        <line x1="20" y1="4" x2="8.12" y2="15.88" /><line x1="14.47" y1="14.48" x2="20" y2="20" />
        <line x1="8.12" y1="8.12" x2="12" y2="12" />
    </svg>
);
const UsersIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
);
const LayoutIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" /><line x1="3" y1="9" x2="21" y2="9" /><line x1="9" y1="21" x2="9" y2="9" />
    </svg>
);
const CrownIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 17l3-12 5 7 2-9 2 9 5-7 3 12z" /><path d="M2 17h20" />
    </svg>
);
const AlertIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
);
const ChartIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 3v18h18" /><path d="M18 9l-5 5-4-4-4 4" />
    </svg>
);

export default function DashboardPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const [dashboard, setDashboard] = useState<any>(null);
    const [services, setServices] = useState<any[]>([]);
    const [staff, setStaff] = useState<any[]>([]);
    const [invites, setInvites] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'overview' | 'services' | 'hours' | 'staff' | 'subscription' | 'analytics'>('overview');
    const [ratingBooking, setRatingBooking] = useState<any>(null);

    const [hours, setHours] = useState({ workStartTime: '09:00', workEndTime: '18:00', slotDurationMins: 30 as number | string, bufferTimeMins: 5 as number | string });
    const [hoursSaving, setHoursSaving] = useState(false);
    const [hoursMsg, setHoursMsg] = useState('');
    const [profile, setProfile] = useState({ description: '', specialization: '' });
    const [profileSaving, setProfileSaving] = useState(false);
    const [profileMsg, setProfileMsg] = useState('');
    const [newService, setNewService] = useState({ name: '', description: '', durationMins: 30 as number | string, price: '' as number | string, category: 'MEN' });
    const [serviceSaving, setServiceSaving] = useState(false);
    const [newStaff, setNewStaff] = useState({ phone: '' });
    const [staffSaving, setStaffSaving] = useState(false);
    const [staffMsg, setStaffMsg] = useState('');

    // Delay modal state
    const [delayBooking, setDelayBooking] = useState<any>(null);
    const [delayEndTime, setDelayEndTime] = useState('');
    const [delayLoading, setDelayLoading] = useState(false);
    const [delayMsg, setDelayMsg] = useState('');

    // Subscription state
    const [plans, setPlans] = useState<any[]>([]);
    const [subLoading, setSubLoading] = useState(false);

    useEffect(() => {
        if (authLoading) return;
        if (!user) { router.push('/login'); return; }
        if (user.role !== 'STYLIST') { router.push('/salons'); return; }
        loadDashboard();
        const token = localStorage.getItem('token');
        let eventSource: EventSource | null = null;
        if (token) {
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
            eventSource = new EventSource(`${apiUrl}/stylist/dashboard/stream?token=${token}`);
            eventSource.addEventListener('dashboardUpdate', () => loadDashboard());
            eventSource.onerror = (err) => console.error('SSE Error:', err);
        }
        return () => { if (eventSource) eventSource.close(); };
    }, [user, authLoading]);

    const loadDashboard = async () => {
        try {
            const [dashData, svcData] = await Promise.all([api.getDashboard(), api.getStylistServices()]);
            setDashboard(dashData); setServices(svcData.services);
            if (dashData.stylist) {
                setHours({
                    workStartTime: dashData.stylist.workStartTime,
                    workEndTime: dashData.stylist.workEndTime,
                    slotDurationMins: dashData.stylist.slotDurationMins,
                    bufferTimeMins: dashData.stylist.bufferTimeMins || 5,
                });
                setProfile({
                    description: dashData.stylist.description || '',
                    specialization: dashData.stylist.specialization || '',
                });
            }
            try {
                const token = localStorage.getItem('token');
                if (token) {
                    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/stylist/staff`, { headers: { Authorization: `Bearer ${token}` } });
                    if (res.ok) { const d = await res.json(); setStaff(d.staff); setInvites(d.invites || []); }
                }
            } catch (e) { console.error('Failed to load staff', e); }
            // Load plans
            try { const planData = await api.getSubscriptionPlans(); setPlans(planData.plans); } catch (e) { console.error('Failed to load plans', e); }
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    const saveHours = async () => {
        const duration = Number(hours.slotDurationMins);
        const buffer = Number(hours.bufferTimeMins);
        if (isNaN(duration) || duration < 10) { setHoursMsg('Slot duration must be at least 10 minutes'); return; }
        if (isNaN(buffer) || buffer < 0) { setHoursMsg('Buffer time must be 0 or more'); return; }
        setHoursSaving(true); setHoursMsg('');
        try { await api.updateHours({ ...hours, slotDurationMins: duration, bufferTimeMins: buffer }); setHoursMsg('Hours updated successfully!'); }
        catch (err: any) { setHoursMsg(err.message || 'Failed to update'); }
        finally { setHoursSaving(false); }
    };

    const saveProfile = async () => {
        setProfileSaving(true); setProfileMsg('');
        try {
            const result = await api.updateStylistProfile({
                description: profile.description.trim(),
                specialization: profile.specialization.trim(),
            });
            setDashboard((prev: any) => prev ? { ...prev, stylist: { ...prev.stylist, ...result.stylist } } : prev);
            setProfileMsg('Profile updated successfully!');
        } catch (err: any) {
            setProfileMsg(err.message || 'Failed to update profile');
        } finally {
            setProfileSaving(false);
        }
    };

    const addService = async (e: React.FormEvent) => {
        e.preventDefault();
        const numericPrice = Number(newService.price);
        const numericDuration = Number(newService.durationMins);
        if (isNaN(numericPrice) || numericPrice <= 0) { alert('Price must be greater than 0'); return; }
        if (isNaN(numericDuration) || numericDuration <= 0) { alert('Duration must be greater than 0'); return; }
        setServiceSaving(true);
        try { const d = await api.addService({ ...newService, price: numericPrice, durationMins: numericDuration }); setServices(p => [...p, d.service]); setNewService({ name: '', description: '', durationMins: 30, price: '', category: 'MEN' }); }
        catch (err: any) { alert(err.message || 'Failed'); }
        finally { setServiceSaving(false); }
    };

    const handleRemoveService = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!confirm('Are you sure you want to remove this service?')) return;
        try { await api.removeService(id); setServices(p => p.filter(s => s.id !== id)); }
        catch (err: any) { alert(err.message || 'Failed to remove service'); }
    };

    const cancelBooking = async (id: string) => {
        if (!confirm('Cancel this booking?')) return;
        try { await api.cancelStylistBooking(id); loadDashboard(); } catch (err: any) { alert(err.message || 'Failed'); }
    };

    const approveBooking = async (id: string, slotData?: any) => {
        try {
            const body = slotData ? { date: slotData.date, startTime: slotData.startTime, endTime: slotData.endTime } : {};
            await api.approveBooking(id, body);
            loadDashboard();
        } catch (err: any) {
            alert(err.message || 'Failed to approve booking');
        }
    };

    const completeBooking = async (b: any) => {
        try {
            await api.completeStylistBooking(b.id);
            if (b.status !== 'WALKIN' && b.customer?.id !== user?.id && b.status !== 'CANCELLED') setRatingBooking(b);
            loadDashboard();
        } catch (err: any) { alert(err.message || 'Failed'); }
    };

    const reportDelay = async () => {
        if (!delayBooking || !delayEndTime) return;
        setDelayLoading(true); setDelayMsg('');
        try {
            const result = await api.reportDelay(delayBooking.id, delayEndTime);
            setDelayMsg(`✓ ${result.message}`);
            loadDashboard();
            setTimeout(() => { setDelayBooking(null); setDelayMsg(''); }, 2000);
        } catch (err: any) { setDelayMsg(err.message || 'Failed to report delay'); }
        finally { setDelayLoading(false); }
    };

    const addStaff = async (e: React.FormEvent) => {
        e.preventDefault(); setStaffSaving(true); setStaffMsg('');
        try {
            const d = await apiFetch<{ invite: { otp: string } }>('/stylist/staff', { method: 'POST', body: JSON.stringify(newStaff) });
            setStaffMsg('Invite sent! Salon Code: ' + d.invite.otp); setNewStaff({ phone: '' }); loadDashboard();
        } catch (err: any) { setStaffMsg(err.message || 'Failed'); }
        finally { setStaffSaving(false); }
    };

    const removeStaff = async (id: string) => {
        if (!confirm('Remove this staff member?')) return;
        try { await apiFetch(`/stylist/staff/${id}`, { method: 'DELETE' }); loadDashboard(); }
        catch (err: any) { alert(err.message || 'Failed'); }
    };

    const removeInvite = async (id: string) => {
        if (!confirm('Cancel this invite?')) return;
        try { await apiFetch(`/stylist/invites/${id}`, { method: 'DELETE' }); loadDashboard(); }
        catch (err: any) { alert(err.message || 'Failed'); }
    };

    const handleUpgradePlan = async (plan: string) => {
        if (!confirm(`Upgrade to ${plan} plan?`)) return;
        setSubLoading(true);
        try {
            const orderData = await api.createSubscriptionOrder(plan);
            const rzp = new (window as any).Razorpay({
                key: orderData.keyId,
                amount: orderData.amount,
                currency: orderData.currency,
                name: 'Kut',
                description: `${plan} Plan Subscription`,
                order_id: orderData.orderId,
                prefill: { name: user?.name || '', email: user?.email || '' },
                theme: { color: '#B5485B' },
                handler: async (response: any) => {
                    try {
                        await api.verifySubscriptionPayment({ ...response, plan });
                        alert(`${plan} plan activated!`);
                        loadDashboard();
                    } catch (err: any) { alert(err.message || 'Verification failed'); }
                    finally { setSubLoading(false); }
                },
                modal: { ondismiss: () => setSubLoading(false) },
            });
            rzp.open();
        } catch (err: any) { alert(err.message || 'Failed'); setSubLoading(false); }
    };

    const statusColor: Record<string, string> = {
        CONFIRMED: 'badge-success', CANCELLED: 'badge-danger', COMPLETED: 'badge-blue',
        WALKIN: 'badge-warning', DELAYED: 'badge-warning', RESCHEDULED: 'badge-purple',
        PENDING_APPROVAL: 'badge-purple',
    };

    if (authLoading || loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>;
    if (!dashboard) return <div className="container" style={{ paddingTop: 40 }}>Unable to load dashboard.</div>;

    const { stats, todayBookings, upcomingBookings, subscription } = dashboard;

    const statCards = [
        { label: "Today's Bookings", value: stats.todayTotal, icon: <CalendarIcon />, iconBg: '#EFF6FF', iconColor: '#2563EB' },
        { label: 'Confirmed', value: stats.todayConfirmed, icon: <CheckIcon />, iconBg: '#F0FDF4', iconColor: '#16A34A' },
        { label: 'Completed', value: stats.todayCompleted, icon: <TrophyIcon />, iconBg: '#FFFBEB', iconColor: '#D97706' },
        { label: 'Cancelled', value: stats.todayCancelled, icon: <XCircleIcon />, iconBg: '#FEF2F2', iconColor: '#DC2626' },
        { label: 'Upcoming', value: stats.upcomingCount, icon: <ClockFutureIcon />, iconBg: '#FAF0F2', iconColor: '#B5485B' },
        { label: 'Total Earnings', value: `₹${stats.totalEarnings || 0}`, icon: <IndianRupeeIcon />, iconBg: '#F0FDF4', iconColor: '#16A34A' },
    ];

    const tabs = [
        { id: 'overview', label: 'Overview', icon: <LayoutIcon /> },
        { id: 'services', label: 'Services', icon: <ScissorsIcon /> },
        { id: 'hours', label: 'Working Hours & Profile', icon: <ClockIcon /> },
        { id: 'staff', label: 'Staff', icon: <UsersIcon /> },
        ...(user?.isSalonAdmin ? [{ id: 'subscription' as const, label: 'Plan', icon: <CrownIcon /> }] : []),
        ...(user?.isSalonAdmin ? [{ id: 'analytics' as const, label: 'Analytics', icon: <ChartIcon /> }] : []),
    ] as const;

    const daysLeft = subscription?.endDate ? Math.max(0, Math.ceil((new Date(subscription.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))) : null;

    return (
        <div className="container" style={{ paddingTop: 32, paddingBottom: 48 }}>
            <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

            {ratingBooking && (
                <RatingDialog bookingId={ratingBooking.id} toUserId={ratingBooking.customer?.id} toUserName={ratingBooking.customer?.name} isStylistRatingCustomer={true}
                    onClose={() => setRatingBooking(null)} onSuccess={() => { loadDashboard(); setRatingBooking(null); }} />
            )}

            {/* Delay Modal */}
            {delayBooking && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
                    <div className="glass-card" style={{ padding: 28, maxWidth: 420, width: '100%' }}>
                        <h3 style={{ fontWeight: 700, marginBottom: 6, fontSize: '1.05rem' }}>Report Delay</h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: 18 }}>
                            Booking: {delayBooking.startTime} – {delayBooking.endTime} ({delayBooking.service?.name})
                        </p>
                        <label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>New Expected End Time</label>
                        <input type="time" className="input-field" value={delayEndTime} onChange={e => setDelayEndTime(e.target.value)} style={{ marginBottom: 16 }} />
                        {delayMsg && <p style={{ color: delayMsg.startsWith('✓') ? 'var(--success)' : 'var(--danger)', fontSize: '0.85rem', marginBottom: 12 }}>{delayMsg}</p>}
                        <div style={{ display: 'flex', gap: 10 }}>
                            <button className="btn-primary" onClick={reportDelay} disabled={delayLoading || !delayEndTime}>{delayLoading ? 'Processing...' : 'Report Delay'}</button>
                            <button className="btn-secondary" onClick={() => { setDelayBooking(null); setDelayMsg(''); }}>Cancel</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Header */}
            <div className="fade-in" style={{ marginBottom: 28 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <h1 style={{ fontSize: 'clamp(1.4rem,3vw,1.9rem)', fontWeight: 800 }}>
                        {dashboard?.salon?.name ? `${dashboard.salon.name}` : `Stylist Dashboard`}
                    </h1>
                    {user?.isSalonAdmin && <span className="badge badge-purple" style={{ fontSize: '0.78rem' }}>Salon Admin</span>}
                    {subscription && (
                        <span className={`badge ${subscription.status === 'ACTIVE' ? 'badge-success' : subscription.status === 'TRIAL' ? 'badge-warning' : 'badge-danger'}`} style={{ fontSize: '0.75rem' }}>
                            {subscription.plan} · {subscription.status}
                        </span>
                    )}
                </div>
                <p style={{ color: 'var(--text-secondary)', marginTop: 6, fontSize: '0.92rem' }}>
                    Welcome back, <strong style={{ color: 'var(--text-primary)' }}>{user?.name}</strong>. Manage your schedule and bookings below.
                </p>
                {dashboard?.stylist?.description && (
                    <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 10, background: 'var(--bg-secondary)', border: '1px solid var(--border-light)', color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.45 }}>
                        <strong style={{ color: 'var(--text-primary)' }}>Public bio:</strong> {dashboard.stylist.description}
                    </div>
                )}
                {subscription?.status === 'TRIAL' && daysLeft !== null && (
                    <div style={{ marginTop: 10, background: '#FFFBEB', border: '1px solid #FCD34D', borderRadius: 8, padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', color: '#92400E' }}>
                        <AlertIcon /> Trial expires in <strong>{daysLeft} day{daysLeft !== 1 ? 's' : ''}</strong>. Upgrade your plan to continue.
                    </div>
                )}
            </div>

            {/* Stat Cards */}
            <div className="fade-in" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px,1fr))', gap: 14, marginBottom: 28 }}>
                {statCards.map((s, i) => (
                    <div key={i} className="stat-card">
                        <div className="stat-icon" style={{ background: s.iconBg, color: s.iconColor }}>{s.icon}</div>
                        <div className="stat-value">{s.value}</div>
                        <div className="stat-label">{s.label}</div>
                    </div>
                ))}
            </div>

            {/* Tabs */}
            <div style={{ position: 'relative', marginBottom: 24 }}>
                <div className="hide-scrollbar" style={{ display: 'flex', gap: 2, overflowX: 'auto', borderBottom: '2px solid var(--border-color)', paddingBottom: 0, paddingRight: 32 }}>
                    {tabs.map(tab => (
                        <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                            style={{
                                padding: '8px 12px', border: 'none', background: 'transparent',
                                color: activeTab === tab.id ? 'var(--accent-primary)' : 'var(--text-secondary)',
                                fontWeight: activeTab === tab.id ? 700 : 500, fontSize: '0.82rem',
                                cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 5,
                                borderBottom: activeTab === tab.id ? '2px solid var(--accent-primary)' : '2px solid transparent',
                                marginBottom: '-2px', transition: 'all 0.2s', whiteSpace: 'nowrap', flexShrink: 0,
                            }}>
                            <span style={{ opacity: activeTab === tab.id ? 1 : 0.6 }}>{tab.icon}</span>{tab.label}
                        </button>
                    ))}
                </div>
                <div style={{ position: 'absolute', right: 0, top: 0, bottom: 2, width: 40, background: 'linear-gradient(to right, transparent, var(--bg-primary))', pointerEvents: 'none' }} />
            </div>

            {/* Overview Tab */}
            {activeTab === 'overview' && (
                <div className="fade-in">
                    <div className="section-heading">Today&apos;s Schedule</div>
                    {todayBookings.length === 0 ? (
                        <div className="glass-card" style={{ padding: 32, textAlign: 'center' }}>
                            <p style={{ color: 'var(--text-muted)' }}>No bookings today. Enjoy your free time!</p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 32 }}>
                            {todayBookings.map((b: any) => (
                                <div key={b.id} className="glass-card" style={{ padding: 16 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                                        <div>
                                            <span style={{ fontWeight: 700 }}>{b.startTime} – {b.endTime}</span>
                                            <span style={{ color: 'var(--text-secondary)', marginLeft: 12 }}>{b.service?.name}</span>
                                            <span style={{ color: 'var(--text-muted)', marginLeft: 12, fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                                <UserIcon /> {b.customer?.name}
                                            </span>
                                        </div>
                                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                                            <span className={`badge ${statusColor[b.status]}`}>{b.status}</span>
                                            <span style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>₹{b.service?.price}</span>
                                            {['CONFIRMED', 'DELAYED', 'RESCHEDULED'].includes(b.status) && (
                                                <>
                                                    <button className="btn-secondary" onClick={() => { setDelayBooking(b); setDelayEndTime(''); }}
                                                        style={{ padding: '5px 10px', fontSize: '0.75rem' }} title="Report Delay">
                                                        ⏱ Delay
                                                    </button>
                                                    <button className="btn-success" onClick={() => completeBooking(b)}
                                                        style={{ padding: '5px 12px', fontSize: '0.78rem', cursor: 'pointer' }}
                                                        title="Mark Completed">Done</button>
                                                    <button className="btn-danger" onClick={() => cancelBooking(b.id)} style={{ padding: '5px 12px', fontSize: '0.78rem' }}>Cancel</button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {upcomingBookings.length > 0 && (
                        <>
                            <div className="section-heading">Upcoming Bookings</div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                {upcomingBookings.map((b: any) => (
                                    <div key={b.id} className="glass-card" style={{ padding: 16 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                                            <div>
                                                <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>{b.date}</span>
                                                <span style={{ fontWeight: 600, marginLeft: 12 }}>{b.startTime} – {b.endTime}</span>
                                                <span style={{ color: 'var(--text-secondary)', marginLeft: 12 }}>{b.service?.name}</span>
                                                <span style={{ color: 'var(--text-muted)', marginLeft: 12, fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                                    <UserIcon /> {b.customer?.name}
                                                </span>
                                            </div>
                                            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                                                <span className={`badge ${statusColor[b.status]}`}>{b.status === 'PENDING_APPROVAL' ? 'Pending' : b.status}</span>
                                                {b.status !== 'PENDING_APPROVAL' && (
                                                    <button className="btn-danger" onClick={() => cancelBooking(b.id)} style={{ padding: '5px 12px', fontSize: '0.78rem' }}>Cancel</button>
                                                )}
                                            </div>
                                        </div>

                                        {/* Approval actions for proposed availability requests */}
                                        {b.status === 'PENDING_APPROVAL' && (
                                            <div style={{
                                                marginTop: 12, padding: '14px 16px',
                                                background: 'var(--bg-secondary)', borderRadius: 10,
                                                border: '1px dashed var(--accent-primary)',
                                            }}>
                                                <p style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--accent-primary)', marginBottom: 8 }}>
                                                    ⏰ Customer proposed availability — select a slot to confirm:
                                                </p>
                                                {b.preferredSlots && Array.isArray(b.preferredSlots) && b.preferredSlots.length > 0 ? (
                                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                                                        {(b.preferredSlots as any[]).map((slot: any, idx: number) => (
                                                            <button key={idx} className="btn-secondary"
                                                                onClick={() => approveBooking(b.id, slot)}
                                                                style={{
                                                                    padding: '8px 14px', fontSize: '0.8rem',
                                                                    border: '1px solid var(--accent-primary)',
                                                                    borderRadius: 8,
                                                                }}>
                                                                ✓ {slot.date} @ {slot.startTime} – {slot.endTime}
                                                            </button>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 10 }}>
                                                        No specific slots proposed. Approve with the default slot below.
                                                    </p>
                                                )}
                                                <div style={{ display: 'flex', gap: 8 }}>
                                                    <button className="btn-primary" onClick={() => approveBooking(b.id)}
                                                        style={{ padding: '6px 16px', fontSize: '0.78rem' }}>
                                                        Approve as-is
                                                    </button>
                                                    <button className="btn-danger" onClick={() => cancelBooking(b.id)}
                                                        style={{ padding: '6px 16px', fontSize: '0.78rem' }}>
                                                        Decline
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            )}

            {/* Services Tab */}
            {activeTab === 'services' && (
                <div className="fade-in">
                    <div className="section-heading">My Services</div>
                    {services.length > 0 && (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px,1fr))', gap: 14, marginBottom: 24 }}>
                            {services.map(svc => (
                                <div key={svc.id} className="glass-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                    <div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                            <h3 style={{ fontWeight: 600, fontSize: '0.95rem' }}>{svc.name}</h3>
                                            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                                <span className={`badge badge-${svc.category === 'MEN' ? 'blue' : svc.category === 'WOMEN' ? 'purple' : 'warning'}`}>{svc.category}</span>
                                                <button onClick={(e) => handleRemoveService(svc.id, e)} style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: 2 }} title="Remove Service">
                                                    <XCircleIcon />
                                                </button>
                                            </div>
                                        </div>
                                        {svc.description && (
                                            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4, lineHeight: 1.3 }}>
                                                {svc.description}
                                            </p>
                                        )}
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14, fontSize: '0.85rem' }}>
                                        <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}><ClockIcon /> {svc.durationMins} min</span>
                                        <span style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>₹{svc.price}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                    <div className="glass-card" style={{ padding: 24 }}>
                        <h3 style={{ fontWeight: 700, marginBottom: 18, fontSize: '1rem' }}>Add New Service</h3>
                        <form onSubmit={addService}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px,1fr))', gap: 12, marginBottom: 14 }}>
                                <div><label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Service Name</label>
                                    <input className="input-field" value={newService.name} onChange={e => setNewService(s => ({ ...s, name: e.target.value }))} placeholder="e.g. Hair Spa" required /></div>
                                <div><label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Category</label>
                                    <select className="select-field" value={newService.category} onChange={e => setNewService(s => ({ ...s, category: e.target.value }))}>
                                        <option value="MEN">Men</option><option value="WOMEN">Women</option><option value="KIDS">Kids</option>
                                    </select></div>
                                <div><label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Duration (mins)</label>
                                    <input type="text" inputMode="numeric" pattern="[0-9]*" className="input-field" value={newService.durationMins} onChange={e => {
                                        const v = e.target.value; if (v === '' || /^\d+$/.test(v)) setNewService(s => ({ ...s, durationMins: v === '' ? '' : v }));
                                    }} /></div>
                                <div><label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Price (₹)</label>
                                    <input type="text" inputMode="numeric" pattern="[0-9]*" className="input-field" value={newService.price} onChange={e => {
                                        const v = e.target.value; if (v === '' || /^\d+$/.test(v)) setNewService(s => ({ ...s, price: v === '' ? '' : v }));
                                    }} /></div>
                            </div>
                            <div style={{ marginBottom: 16 }}>
                                <label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Service Description</label>
                                <textarea className="input-field" style={{ minHeight: 70, resize: 'vertical', fontFamily: 'inherit' }} value={newService.description} onChange={e => setNewService(s => ({ ...s, description: e.target.value }))} placeholder="Mention what products you use, etc. (optional)" />
                            </div>
                            <button type="submit" className="btn-primary" disabled={serviceSaving}>{serviceSaving ? 'Adding...' : '+ Add Service'}</button>
                        </form>
                    </div>
                </div>
            )}

            {/* Hours Tab */}
            {activeTab === 'hours' && (
                <div className="fade-in">
                    <div className="glass-card" style={{ padding: 28, maxWidth: 640 }}>
                        <div className="section-heading">Working Hours & Profile</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                            <div><label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Start Time</label>
                                <input type="time" className="input-field" value={hours.workStartTime} onChange={e => setHours(h => ({ ...h, workStartTime: e.target.value }))} /></div>
                            <div><label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>End Time</label>
                                <input type="time" className="input-field" value={hours.workEndTime} onChange={e => setHours(h => ({ ...h, workEndTime: e.target.value }))} /></div>
                            <div><label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Slot Duration (mins)</label>
                                <input type="text" inputMode="numeric" pattern="[0-9]*" className="input-field" value={hours.slotDurationMins} onChange={e => {
                                    const v = e.target.value; if (v === '' || /^\d+$/.test(v)) setHours(h => ({ ...h, slotDurationMins: v === '' ? '' : v }));
                                }} /></div>
                            <div>
                                <label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Buffer Time Between Bookings (mins)</label>
                                <input type="text" inputMode="numeric" pattern="[0-9]*" className="input-field" value={hours.bufferTimeMins} onChange={e => {
                                    const v = e.target.value; if (v === '' || /^\d+$/.test(v)) setHours(h => ({ ...h, bufferTimeMins: v === '' ? '' : v }));
                                }} />
                                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 6 }}>Gap between consecutive appointments for preparation. Default: 5 mins.</p>
                            </div>
                            <button className="btn-primary" onClick={saveHours} disabled={hoursSaving}>{hoursSaving ? 'Saving...' : 'Save Hours'}</button>
                            {hoursMsg && <p style={{ color: hoursMsg.includes('success') ? 'var(--success)' : 'var(--danger)', fontSize: '0.85rem' }}>{hoursMsg}</p>}
                            <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
                                <div><label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Specialization</label>
                                    <input className="input-field" value={profile.specialization} onChange={e => setProfile(p => ({ ...p, specialization: e.target.value }))} placeholder="e.g. Bridal makeup" /></div>
                                <div><label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Short Bio</label>
                                    <textarea className="input-field" style={{ minHeight: 90, resize: 'vertical', fontFamily: 'inherit' }} value={profile.description} onChange={e => setProfile(p => ({ ...p, description: e.target.value }))} placeholder="Tell customers about your expertise, style, and specialties." /></div>
                                <button className="btn-primary" onClick={saveProfile} disabled={profileSaving}>{profileSaving ? 'Saving...' : 'Save Profile'}</button>
                                {profileMsg && <p style={{ color: profileMsg.includes('success') ? 'var(--success)' : 'var(--danger)', fontSize: '0.85rem' }}>{profileMsg}</p>}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Staff Tab */}
            {activeTab === 'staff' && (
                <div className="fade-in">
                    <div className="section-heading">Manage Staff</div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px,1fr))', gap: 14, marginBottom: 24 }}>
                        {staff.map(member => (
                            <div key={member.id} className="glass-card" style={{ padding: 18 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                        <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', flexShrink: 0 }}><UserIcon /></div>
                                        <div>
                                            <h3 style={{ fontWeight: 600, fontSize: '0.9rem' }}>{member.user.name}</h3>
                                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{member.user.email}</span>
                                        </div>
                                    </div>
                                    {member.isSalonAdmin ? (<span className="badge badge-purple">Admin</span>) : user?.isSalonAdmin ? (
                                        <button className="btn-danger" onClick={() => removeStaff(member.id)} style={{ padding: '4px 10px', fontSize: '0.75rem' }}>Remove</button>
                                    ) : null}
                                </div>
                            </div>
                        ))}
                        {invites.map(invite => (
                            <div key={invite.id} className="glass-card" style={{ padding: 18, borderStyle: 'dashed', background: 'var(--bg-secondary)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                        <h3 style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Pending Invite</h3>
                                        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}><PhoneIcon /> {invite.phone}</span>
                                    </div>
                                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                        <span className="badge badge-warning">Code: {invite.otp}</span>
                                        {user?.isSalonAdmin && (<button className="btn-danger" onClick={() => removeInvite(invite.id)} style={{ padding: '4px 10px', fontSize: '0.75rem' }}>Cancel</button>)}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                    {user?.isSalonAdmin && (
                        <div className="glass-card" style={{ padding: 24, maxWidth: 480 }}>
                            <h3 style={{ fontWeight: 700, marginBottom: 8, fontSize: '1rem' }}>Invite New Staff</h3>
                            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 18 }}>Send an SMS invite to a stylist.</p>
                            <form onSubmit={addStaff}>
                                <div style={{ marginBottom: 16 }}>
                                    <label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Stylist Phone Number</label>
                                    <input type="tel" className="input-field" value={newStaff.phone} onChange={e => setNewStaff(s => ({ ...s, phone: e.target.value }))} placeholder="+91..." required />
                                </div>
                                <button type="submit" className="btn-primary" disabled={staffSaving} style={{ width: '100%' }}>{staffSaving ? 'Sending...' : 'Send SMS Invite'}</button>
                                {staffMsg && <p style={{ marginTop: 12, color: staffMsg.includes('success') || staffMsg.includes('sent') ? 'var(--success)' : 'var(--danger)', fontSize: '0.85rem' }}>{staffMsg}</p>}
                            </form>
                        </div>
                    )}
                </div>
            )}

            {/* Subscription Tab */}
            {activeTab === 'subscription' && user?.isSalonAdmin && (
                <div className="fade-in">
                    <div className="section-heading">Subscription Plan</div>

                    {/* Current plan */}
                    {subscription && (
                        <div className="glass-card" style={{ padding: 24, marginBottom: 24, borderLeft: `4px solid ${subscription.status === 'ACTIVE' ? '#16A34A' : subscription.status === 'TRIAL' ? '#D97706' : '#DC2626'}` }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                                <div>
                                    <h3 style={{ fontWeight: 700, fontSize: '1.1rem' }}>{subscription.plan} Plan</h3>
                                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: 4 }}>
                                        Status: <strong style={{ color: subscription.status === 'ACTIVE' ? '#16A34A' : subscription.status === 'TRIAL' ? '#D97706' : '#DC2626' }}>{subscription.status}</strong>
                                        {daysLeft !== null && <> · {daysLeft} day{daysLeft !== 1 ? 's' : ''} remaining</>}
                                    </p>
                                </div>
                                {subscription.isFeatured && <span style={{ background: 'linear-gradient(135deg, #F59E0B, #EF4444)', color: 'white', padding: '4px 12px', borderRadius: 20, fontSize: '0.75rem', fontWeight: 700 }}>⭐ Featured</span>}
                            </div>
                        </div>
                    )}

                    {/* Available plans */}
                    <div className="section-heading" style={{ marginTop: 8 }}>Available Plans</div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16 }}>
                        {plans.map((plan: any) => {
                            const isCurrent = subscription?.plan === plan.id;
                            return (
                                <div key={plan.id} className="glass-card" style={{
                                    padding: 24, textAlign: 'center', position: 'relative', overflow: 'hidden',
                                    border: isCurrent ? '2px solid var(--accent-primary)' : undefined,
                                }}>
                                    {plan.highlight && (
                                        <div style={{
                                            position: 'absolute', top: 12, right: -28, background: 'var(--accent-primary)',
                                            color: 'white', padding: '4px 36px', fontSize: '0.65rem', fontWeight: 700,
                                            transform: 'rotate(45deg)', letterSpacing: '0.5px',
                                        }}>{plan.highlight}</div>
                                    )}
                                    <h3 style={{ fontWeight: 700, fontSize: '1.15rem', marginBottom: 6 }}>{plan.name}</h3>
                                    <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-primary)', marginBottom: 4 }}>₹{plan.price}<span style={{ fontSize: '0.85rem', fontWeight: 400, color: 'var(--text-muted)' }}>/mo</span></div>
                                    <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: 16, minHeight: 40 }}>{plan.description}</p>
                                    <div style={{ textAlign: 'left', marginBottom: 18 }}>
                                        {Object.entries(plan.features).map(([key, val]) => (
                                            <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', color: val ? 'var(--text-secondary)' : 'var(--text-muted)', marginBottom: 6 }}>
                                                <span style={{ color: val ? '#16A34A' : '#A8A29E' }}>{val ? '✓' : '✗'}</span>
                                                {key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase())}
                                            </div>
                                        ))}
                                    </div>
                                    {isCurrent ? (
                                        <button className="btn-secondary" disabled style={{ width: '100%', cursor: 'default' }}>Current Plan</button>
                                    ) : (
                                        <button className="btn-primary" onClick={() => handleUpgradePlan(plan.id)} disabled={subLoading} style={{ width: '100%' }}>
                                            {subLoading ? 'Processing...' : `Upgrade to ${plan.name}`}
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Analytics Tab */}
            {activeTab === 'analytics' && user?.isSalonAdmin && (
                <div className="fade-in">
                    <div className="section-heading">Analytics & Reports</div>
                    {subscription?.features?.customerAnalytics || ['PREMIUM', 'FEATURED'].includes(subscription?.plan) ? (
                        <AnalyticsView />
                    ) : (
                        <div className="glass-card" style={{ padding: 32, textAlign: 'center', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
                            <div style={{ background: 'var(--bg-primary)', display: 'inline-flex', padding: 16, borderRadius: '50%', marginBottom: 16, color: 'var(--text-muted)' }}>
                                <ChartIcon />
                            </div>
                            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: 8 }}>Unlock Advanced Analytics</h2>
                            <p style={{ color: 'var(--text-secondary)', marginBottom: 24, maxWidth: 400, margin: '0 auto 24px' }}>
                                Upgrade to the Premium or Featured plan to view detailed revenue trends, repeat customer history, and peak business hours.
                            </p>
                            <button className="btn-primary" onClick={() => setActiveTab('subscription')}>
                                View Upgrade Options
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
