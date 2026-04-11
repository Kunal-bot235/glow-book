'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api, apiFetch } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { RatingDialog } from '@/components/RatingDialog';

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
const WalkIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="5" r="1" /><path d="M9 20l1.5-7.5L12 15l2.5-4L16 20" />
        <path d="M6.5 12.5L9 20" /><path d="M17.5 12.5L15 20" />
        <path d="M9 11l-2.5 1.5m7.5-1.5l2.5 1.5" />
    </svg>
);
const LayoutIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" /><line x1="3" y1="9" x2="21" y2="9" /><line x1="9" y1="21" x2="9" y2="9" />
    </svg>
);
const BankCardIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="1" y="5" width="22" height="14" rx="2" /><line x1="1" y1="10" x2="23" y2="10" />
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
    const [activeTab, setActiveTab] = useState<'overview' | 'services' | 'hours' | 'staff' | 'bank'>('overview');
    const [ratingBooking, setRatingBooking] = useState<any>(null);

    const [hours, setHours] = useState({ workStartTime: '09:00', workEndTime: '18:00', slotDurationMins: 30 as number | string });
    const [hoursSaving, setHoursSaving] = useState(false);
    const [hoursMsg, setHoursMsg] = useState('');
    const [newService, setNewService] = useState({ name: '', durationMins: 30 as number | string, price: '' as number | string, category: 'MEN' });
    const [serviceSaving, setServiceSaving] = useState(false);
    const [newStaff, setNewStaff] = useState({ phone: '' });
    const [staffSaving, setStaffSaving] = useState(false);
    const [staffMsg, setStaffMsg] = useState('');

    // Bank details state
    const [bankDetails, setBankDetails] = useState<any>(null);
    const [bankLoading, setBankLoading] = useState(false);
    const [bankEditing, setBankEditing] = useState(false);
    const [bankForm, setBankForm] = useState({ accountHolderName: '', accountNumber: '', ifscCode: '', bankName: '' });
    const [bankSaving, setBankSaving] = useState(false);
    const [bankMsg, setBankMsg] = useState('');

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
            if (dashData.stylist) setHours({ workStartTime: dashData.stylist.workStartTime, workEndTime: dashData.stylist.workEndTime, slotDurationMins: dashData.stylist.slotDurationMins });
            try {
                const token = localStorage.getItem('token');
                if (token) {
                    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/stylist/staff`, { headers: { Authorization: `Bearer ${token}` } });
                    if (res.ok) { const d = await res.json(); setStaff(d.staff); setInvites(d.invites || []); }
                }
            } catch (e) { console.error('Failed to load staff', e); }
            // Load bank details
            try {
                const bankData = await api.getBankDetails();
                setBankDetails(bankData.bankDetails);
            } catch (e) { console.error('Failed to load bank details', e); }
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    const loadBankDetails = async () => {
        setBankLoading(true);
        try {
            const data = await api.getBankDetails();
            setBankDetails(data.bankDetails);
        } catch (e) { console.error('Failed to load bank details', e); }
        finally { setBankLoading(false); }
    };

    const saveBankDetails = async (e: React.FormEvent) => {
        e.preventDefault();
        setBankSaving(true); setBankMsg('');
        try {
            const data = await api.updateBankDetails(bankForm);
            setBankDetails(data.bankDetails);
            setBankEditing(false);
            setBankMsg('Bank details updated successfully!');
        } catch (err: any) { setBankMsg(err.message || 'Failed to update bank details'); }
        finally { setBankSaving(false); }
    };

    const saveHours = async () => {
        const duration = Number(hours.slotDurationMins);
        if (isNaN(duration) || duration < 10) {
            setHoursMsg('Slot duration must be at least 10 minutes');
            return;
        }
        setHoursSaving(true); setHoursMsg('');
        try { await api.updateHours({ ...hours, slotDurationMins: duration }); setHoursMsg('Hours updated successfully!'); }
        catch (err: any) { setHoursMsg(err.message || 'Failed to update'); }
        finally { setHoursSaving(false); }
    };
    const addService = async (e: React.FormEvent) => {
        e.preventDefault(); 
        const numericPrice = Number(newService.price);
        const numericDuration = Number(newService.durationMins);
        if (isNaN(numericPrice) || numericPrice <= 0) {
            alert('Price must be greater than 0');
            return;
        }
        if (isNaN(numericDuration) || numericDuration <= 0) {
            alert('Duration must be greater than 0');
            return;
        }
        setServiceSaving(true);
        try { const d = await api.addService({...newService, price: numericPrice, durationMins: numericDuration}); setServices(p => [...p, d.service]); setNewService({ name: '', durationMins: 30, price: '', category: 'MEN' }); }
        catch (err: any) { alert(err.message || 'Failed'); }
        finally { setServiceSaving(false); }
    };
    const handleRemoveService = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!confirm('Are you sure you want to remove this service?')) return;
        try {
            await api.removeService(id);
            setServices(p => p.filter(s => s.id !== id));
        } catch (err: any) { alert(err.message || 'Failed to remove service'); }
    };
    const cancelBooking = async (id: string) => {
        if (!confirm('Cancel this booking?')) return;
        try { await api.cancelStylistBooking(id); loadDashboard(); } catch (err: any) { alert(err.message || 'Failed'); }
    };
    const completeBooking = async (b: any) => {
        try { 
            await api.completeStylistBooking(b.id); 
            if (b.status !== 'WALKIN' && b.customer?.id !== user?.id && b.status !== 'CANCELLED') {
                setRatingBooking(b);
            }
            loadDashboard(); 
        } catch (err: any) { alert(err.message || 'Failed'); }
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
        try {
            await apiFetch(`/stylist/staff/${id}`, { method: 'DELETE' });
            loadDashboard();
        } catch (err: any) { alert(err.message || 'Failed'); }
    };
    const removeInvite = async (id: string) => {
        if (!confirm('Cancel this invite?')) return;
        try {
            await apiFetch(`/stylist/invites/${id}`, { method: 'DELETE' });
            loadDashboard();
        } catch (err: any) { alert(err.message || 'Failed'); }
    };

    const statusColor: Record<string, string> = { CONFIRMED: 'badge-success', CANCELLED: 'badge-danger', COMPLETED: 'badge-blue', WALKIN: 'badge-warning' };

    if (authLoading || loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>;
    if (!dashboard) return <div className="container" style={{ paddingTop: 40 }}>Unable to load dashboard.</div>;

    const { stats, todayBookings, upcomingBookings } = dashboard;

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
        { id: 'hours', label: 'Hours', icon: <ClockIcon /> },
        { id: 'staff', label: 'Staff', icon: <UsersIcon /> },
        ...(user?.isSalonAdmin ? [{ id: 'bank' as const, label: 'Bank', icon: <BankCardIcon /> }] : []),
    ] as const;

    return (
        <div className="container" style={{ paddingTop: 32, paddingBottom: 48 }}>
            {ratingBooking && (
                <RatingDialog
                    bookingId={ratingBooking.id}
                    toUserId={ratingBooking.customer?.id}
                    toUserName={ratingBooking.customer?.name}
                    isStylistRatingCustomer={true}
                    onClose={() => setRatingBooking(null)}
                    onSuccess={() => {
                        loadDashboard();
                        setRatingBooking(null);
                    }}
                />
            )}
            <div className="fade-in" style={{ marginBottom: 28 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <h1 style={{ fontSize: 'clamp(1.4rem,3vw,1.9rem)', fontWeight: 800 }}>
                        {dashboard?.salon?.name ? `${dashboard.salon.name}` : `Stylist Dashboard`}
                    </h1>
                    {user?.isSalonAdmin && <span className="badge badge-purple" style={{ fontSize: '0.78rem' }}>Salon Admin</span>}
                </div>
                <p style={{ color: 'var(--text-secondary)', marginTop: 6, fontSize: '0.92rem' }}>
                    Welcome back, <strong style={{ color: 'var(--text-primary)' }}>{user?.name}</strong>. Manage your schedule and bookings below.
                </p>
            </div>

            {/* Stat Cards */}
            <div className="fade-in" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px,1fr))', gap: 14, marginBottom: 28 }}>
                {statCards.map((s, i) => (
                    <div key={i} className="stat-card">
                        <div className="stat-icon" style={{ background: s.iconBg, color: s.iconColor }}>
                            {s.icon}
                        </div>
                        <div className="stat-value">{s.value}</div>
                        <div className="stat-label">{s.label}</div>
                    </div>
                ))}
            </div>

            {/* Tabs */}
            <div style={{ position: 'relative', marginBottom: 24 }}>
                <div className="hide-scrollbar" style={{ display: 'flex', gap: 2, overflowX: 'auto', borderBottom: '2px solid var(--border-color)', paddingBottom: 0, paddingRight: 32 }}>
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            style={{
                                padding: '8px 12px',
                                border: 'none',
                                background: 'transparent',
                                color: activeTab === tab.id ? 'var(--accent-primary)' : 'var(--text-secondary)',
                                fontWeight: activeTab === tab.id ? 700 : 500,
                                fontSize: '0.82rem',
                                cursor: 'pointer',
                                fontFamily: 'inherit',
                                display: 'flex', alignItems: 'center', gap: 5,
                                borderBottom: activeTab === tab.id ? '2px solid var(--accent-primary)' : '2px solid transparent',
                                marginBottom: '-2px',
                                transition: 'all 0.2s',
                                whiteSpace: 'nowrap',
                                flexShrink: 0,
                            }}
                        >
                            <span style={{ opacity: activeTab === tab.id ? 1 : 0.6 }}>{tab.icon}</span>
                            {tab.label}
                        </button>
                    ))}
                </div>
                {/* Scroll hint gradient on the right */}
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
                                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                            <span className={`badge ${statusColor[b.status]}`}>{b.status}</span>
                                            <span style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>₹{b.service?.price}</span>
                                            {b.status === 'CONFIRMED' && (() => {
                                                const slotEndTime = new Date(`${b.date}T${b.endTime}:00+05:30`);
                                                const isPast = new Date() >= slotEndTime;
                                                return (
                                                    <>
                                                        <button 
                                                            className={isPast ? "btn-success" : "btn-secondary"} 
                                                            onClick={() => isPast && completeBooking(b)} 
                                                            disabled={!isPast}
                                                            style={{ padding: '5px 12px', fontSize: '0.78rem', opacity: isPast ? 1 : 0.5, cursor: isPast ? 'pointer' : 'not-allowed' }}
                                                            title={isPast ? "Mark Completed" : "Booking hasn't ended yet"}
                                                        >
                                                            Done
                                                        </button>
                                                        <button className="btn-danger" onClick={() => cancelBooking(b.id)} style={{ padding: '5px 12px', fontSize: '0.78rem' }}>Cancel</button>
                                                    </>
                                                );
                                            })()}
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
                                            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                                <span className={`badge ${statusColor[b.status]}`}>{b.status}</span>
                                                <button className="btn-danger" onClick={() => cancelBooking(b.id)} style={{ padding: '5px 12px', fontSize: '0.78rem' }}>Cancel</button>
                                            </div>
                                        </div>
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
                                <div key={svc.id} className="glass-card" style={{ padding: 18 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                        <h3 style={{ fontWeight: 600, fontSize: '0.95rem' }}>{svc.name}</h3>
                                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                            <span className={`badge badge-${svc.category === 'MEN' ? 'blue' : svc.category === 'WOMEN' ? 'purple' : 'warning'}`}>{svc.category}</span>
                                            <button onClick={(e) => handleRemoveService(svc.id, e)} style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: 2 }} title="Remove Service">
                                                <XCircleIcon />
                                            </button>
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: '0.85rem' }}>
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
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px,1fr))', gap: 12, marginBottom: 16 }}>
                                <div>
                                    <label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Service Name</label>
                                    <input className="input-field" value={newService.name} onChange={e => setNewService(s => ({ ...s, name: e.target.value }))} placeholder="e.g. Hair Spa" required />
                                </div>
                                <div>
                                    <label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Category</label>
                                    <select className="select-field" value={newService.category} onChange={e => setNewService(s => ({ ...s, category: e.target.value }))}>
                                        <option value="MEN">Men</option>
                                        <option value="WOMEN">Women</option>
                                        <option value="KIDS">Kids</option>
                                    </select>
                                </div>
                                <div>
                                    <label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Duration (mins)</label>
                                    <input type="text" inputMode="numeric" pattern="[0-9]*" className="input-field" value={newService.durationMins} onChange={e => {
                                        const v = e.target.value;
                                        if (v === '' || /^\d+$/.test(v)) setNewService(s => ({ ...s, durationMins: v === '' ? '' : v }));
                                    }} />
                                </div>
                                <div>
                                    <label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Price (₹)</label>
                                    <input type="text" inputMode="numeric" pattern="[0-9]*" className="input-field" value={newService.price} onChange={e => {
                                        const v = e.target.value;
                                        if (v === '' || /^\d+$/.test(v)) setNewService(s => ({ ...s, price: v === '' ? '' : v }));
                                    }} />
                                </div>
                            </div>
                            <button type="submit" className="btn-primary" disabled={serviceSaving}>
                                {serviceSaving ? 'Adding...' : '+ Add Service'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Hours Tab */}
            {activeTab === 'hours' && (
                <div className="fade-in">
                    <div className="glass-card" style={{ padding: 28, maxWidth: 480 }}>
                        <div className="section-heading">Working Hours</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Start Time</label>
                                <input type="time" className="input-field" value={hours.workStartTime} onChange={e => setHours(h => ({ ...h, workStartTime: e.target.value }))} />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>End Time</label>
                                <input type="time" className="input-field" value={hours.workEndTime} onChange={e => setHours(h => ({ ...h, workEndTime: e.target.value }))} />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Slot Duration (mins)</label>
                                <input type="text" inputMode="numeric" pattern="[0-9]*" className="input-field" value={hours.slotDurationMins} onChange={e => {
                                    const v = e.target.value;
                                    if (v === '' || /^\d+$/.test(v)) setHours(h => ({ ...h, slotDurationMins: v === '' ? '' : v }));
                                }} />
                            </div>
                            <button className="btn-primary" onClick={saveHours} disabled={hoursSaving}>
                                {hoursSaving ? 'Saving...' : 'Save Hours'}
                            </button>
                            {hoursMsg && <p style={{ color: hoursMsg.includes('success') ? 'var(--success)' : 'var(--danger)', fontSize: '0.85rem' }}>{hoursMsg}</p>}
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
                                    <div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                                            <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', flexShrink: 0 }}>
                                                <UserIcon />
                                            </div>
                                            <div>
                                                <h3 style={{ fontWeight: 600, fontSize: '0.9rem' }}>{member.user.name}</h3>
                                                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{member.user.email}</span>
                                            </div>
                                        </div>
                                    </div>
                                    {member.isSalonAdmin ? (
                                        <span className="badge badge-purple">Admin</span>
                                    ) : user?.isSalonAdmin ? (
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
                                        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
                                            <PhoneIcon /> {invite.phone}
                                        </span>
                                    </div>
                                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                        <span className="badge badge-warning">Code: {invite.otp}</span>
                                        {user?.isSalonAdmin && (
                                            <button className="btn-danger" onClick={() => removeInvite(invite.id)} style={{ padding: '4px 10px', fontSize: '0.75rem' }}>Cancel</button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {user?.isSalonAdmin && (
                        <div className="glass-card" style={{ padding: 24, maxWidth: 480 }}>
                            <h3 style={{ fontWeight: 700, marginBottom: 8, fontSize: '1rem' }}>Invite New Staff</h3>
                            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 18 }}>
                                Send an SMS invite to a stylist. They can use the code to join {dashboard?.salon?.name || 'your salon'}.
                            </p>
                            <form onSubmit={addStaff}>
                                <div style={{ marginBottom: 16 }}>
                                    <label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Stylist Phone Number</label>
                                    <input type="tel" className="input-field" value={newStaff.phone} onChange={e => setNewStaff(s => ({ ...s, phone: e.target.value }))} placeholder="+91..." required />
                                </div>
                                <button type="submit" className="btn-primary" disabled={staffSaving} style={{ width: '100%' }}>
                                    {staffSaving ? 'Sending...' : 'Send SMS Invite'}
                                </button>
                                {staffMsg && <p style={{ marginTop: 12, color: staffMsg.includes('success') || staffMsg.includes('sent') ? 'var(--success)' : 'var(--danger)', fontSize: '0.85rem' }}>{staffMsg}</p>}
                            </form>
                        </div>
                    )}
                </div>
            )}

            {/* Bank Details Tab */}
            {activeTab === 'bank' && user?.isSalonAdmin && (
                <div className="fade-in">
                    <div className="section-heading">Bank Account Details</div>
                    <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: 20, lineHeight: 1.5 }}>
                        Payments from customers will be routed to this bank account after deducting a flat <strong style={{ color: 'var(--text-primary)' }}>₹10 platform fee</strong> per booking.
                    </p>

                    {bankDetails && !bankEditing ? (
                        <div className="glass-card" style={{ padding: 24, maxWidth: 520 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <div style={{
                                        width: 40, height: 40, borderRadius: 10,
                                        background: 'var(--success-light)', display: 'flex',
                                        alignItems: 'center', justifyContent: 'center',
                                        color: 'var(--success)',
                                    }}>
                                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h3 style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)' }}>Bank Account Linked</h3>
                                        <p style={{ fontSize: '0.8rem', color: 'var(--success)' }}>Active</p>
                                    </div>
                                </div>
                                <button
                                    className="btn-secondary"
                                    onClick={() => {
                                        setBankEditing(true);
                                        setBankForm({
                                            accountHolderName: bankDetails.accountHolderName || '',
                                            accountNumber: '',
                                            ifscCode: bankDetails.ifscCode || '',
                                            bankName: bankDetails.bankName || '',
                                        });
                                        setBankMsg('');
                                    }}
                                    style={{ padding: '7px 16px', fontSize: '0.82rem' }}
                                >
                                    Edit
                                </button>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                                {[
                                    { label: 'Account Holder', value: bankDetails.accountHolderName },
                                    { label: 'Account Number', value: bankDetails.accountNumber },
                                    { label: 'IFSC Code', value: bankDetails.ifscCode },
                                    { label: 'Bank Name', value: bankDetails.bankName },
                                ].map((item) => (
                                    <div key={item.label}>
                                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>{item.label}</div>
                                        <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)' }}>{item.value || '—'}</div>
                                    </div>
                                ))}
                            </div>

                            {bankMsg && (
                                <p style={{ marginTop: 16, fontSize: '0.85rem', color: bankMsg.includes('success') ? 'var(--success)' : 'var(--danger)' }}>{bankMsg}</p>
                            )}
                        </div>
                    ) : (
                        <div className="glass-card" style={{ padding: 24, maxWidth: 520 }}>
                            <h3 style={{ fontWeight: 700, marginBottom: 18, fontSize: '1rem' }}>
                                {bankDetails ? 'Update Bank Details' : 'Add Bank Details'}
                            </h3>
                            <form onSubmit={saveBankDetails}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 18 }}>
                                    <div>
                                        <label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Account Holder Name</label>
                                        <input className="input-field" value={bankForm.accountHolderName} onChange={e => setBankForm(f => ({ ...f, accountHolderName: e.target.value }))} placeholder="As per bank records" required />
                                    </div>
                                    <div>
                                        <label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Account Number</label>
                                        <input className="input-field" value={bankForm.accountNumber} onChange={e => setBankForm(f => ({ ...f, accountNumber: e.target.value }))} placeholder="Enter full account number" required />
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                                        <div>
                                            <label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>IFSC Code</label>
                                            <input className="input-field" value={bankForm.ifscCode} onChange={e => setBankForm(f => ({ ...f, ifscCode: e.target.value.toUpperCase() }))} placeholder="e.g. SBIN0001234" maxLength={11} required style={{ textTransform: 'uppercase' }} />
                                            {bankForm.ifscCode && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(bankForm.ifscCode.toUpperCase()) && bankForm.ifscCode.length >= 4 && (
                                                <p style={{ marginTop: 4, fontSize: '0.76rem', color: 'var(--warning)' }}>Format: 4 letters + 0 + 6 chars</p>
                                            )}
                                        </div>
                                        <div>
                                            <label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Bank Name</label>
                                            <input className="input-field" value={bankForm.bankName} onChange={e => setBankForm(f => ({ ...f, bankName: e.target.value }))} placeholder="e.g. State Bank" required />
                                        </div>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', gap: 10 }}>
                                    <button type="submit" className="btn-primary" disabled={bankSaving}>
                                        {bankSaving ? 'Saving...' : 'Save Bank Details'}
                                    </button>
                                    {bankEditing && (
                                        <button type="button" className="btn-secondary" onClick={() => { setBankEditing(false); setBankMsg(''); }}>
                                            Cancel
                                        </button>
                                    )}
                                </div>
                                {bankMsg && (
                                    <p style={{ marginTop: 12, fontSize: '0.85rem', color: bankMsg.includes('success') ? 'var(--success)' : 'var(--danger)' }}>{bankMsg}</p>
                                )}
                            </form>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
