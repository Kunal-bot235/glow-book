'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';

export default function DashboardPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const [dashboard, setDashboard] = useState<any>(null);
    const [services, setServices] = useState<any[]>([]);
    const [staff, setStaff] = useState<any[]>([]);
    const [invites, setInvites] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'overview' | 'services' | 'hours' | 'walkin' | 'staff'>('overview');

    // Hours form
    const [hours, setHours] = useState({ workStartTime: '09:00', workEndTime: '18:00', slotDurationMins: 30 });
    const [hoursSaving, setHoursSaving] = useState(false);
    const [hoursMsg, setHoursMsg] = useState('');

    // New service form
    const [newService, setNewService] = useState({ name: '', durationMins: 30, price: 0, category: 'MEN' });
    const [serviceSaving, setServiceSaving] = useState(false);

    // Walk-in form
    const [walkin, setWalkin] = useState({ serviceId: '', date: new Date().toISOString().split('T')[0], startTime: '10:00', endTime: '10:30', customerName: 'Walk-in Customer' });
    const [walkinSaving, setWalkinSaving] = useState(false);
    const [walkinMsg, setWalkinMsg] = useState('');

    // New staff form
    const [newStaff, setNewStaff] = useState({ phone: '' });
    const [staffSaving, setStaffSaving] = useState(false);
    const [staffMsg, setStaffMsg] = useState('');

    useEffect(() => {
        if (authLoading) return;
        if (!user) { router.push('/login'); return; }
        if (user.role !== 'STYLIST') { router.push('/salons'); return; }
        loadDashboard();

        // Setup SSE for real-time updates
        const token = localStorage.getItem('token');
        let eventSource: EventSource | null = null;
        if (token) {
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
            eventSource = new EventSource(`${apiUrl}/stylist/dashboard/stream?token=${token}`);

            eventSource.addEventListener('dashboardUpdate', (e) => {
                console.log('Real-time dashboard update received:', e.data);
                loadDashboard();
            });

            eventSource.onerror = (err) => {
                console.error('SSE Error:', err);
            };
        }

        return () => {
            if (eventSource) {
                eventSource.close();
            }
        };
    }, [user, authLoading]);
    const loadDashboard = async () => {
        try {
            const [dashData, svcData] = await Promise.all([
                api.getDashboard(),
                api.getStylistServices(),
            ]);
            setDashboard(dashData);
            setServices(svcData.services);
            if (dashData.stylist) {
                setHours({
                    workStartTime: dashData.stylist.workStartTime,
                    workEndTime: dashData.stylist.workEndTime,
                    slotDurationMins: dashData.stylist.slotDurationMins,
                });
            }
            if (svcData.services.length > 0) {
                setWalkin(w => ({ ...w, serviceId: svcData.services[0].id }));
            }
            try {
                const token = localStorage.getItem('token');
                if (token) {
                    const res = await fetch('http://localhost:3001/api/stylist/staff', {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                    if (res.ok) {
                        const data = await res.json();
                        setStaff(data.staff);
                        setInvites(data.invites || []);
                    }
                }
            } catch (e) {
                console.error('Failed to load staff', e);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const saveHours = async () => {
        setHoursSaving(true);
        setHoursMsg('');
        try {
            await api.updateHours(hours);
            setHoursMsg('Hours updated successfully!');
        } catch (err: any) {
            setHoursMsg(err.message || 'Failed to update');
        } finally {
            setHoursSaving(false);
        }
    };

    const addService = async (e: React.FormEvent) => {
        e.preventDefault();
        setServiceSaving(true);
        try {
            const data = await api.addService(newService);
            setServices(prev => [...prev, data.service]);
            setNewService({ name: '', durationMins: 30, price: 0, category: 'MEN' });
        } catch (err: any) {
            alert(err.message || 'Failed to add service');
        } finally {
            setServiceSaving(false);
        }
    };

    const addWalkin = async (e: React.FormEvent) => {
        e.preventDefault();
        setWalkinSaving(true);
        setWalkinMsg('');
        try {
            await api.addWalkin(walkin);
            setWalkinMsg('Walk-in booking added!');
            loadDashboard();
        } catch (err: any) {
            setWalkinMsg(err.message || 'Failed to add walk-in');
        } finally {
            setWalkinSaving(false);
        }
    };

    const cancelBooking = async (id: string) => {
        if (!confirm('Cancel this booking?')) return;
        try {
            await api.cancelStylistBooking(id);
            loadDashboard();
        } catch (err: any) {
            alert(err.message || 'Failed to cancel');
        }
    };

    const completeBooking = async (id: string) => {
        try {
            await api.completeStylistBooking(id);
            loadDashboard();
        } catch (err: any) {
            alert(err.message || 'Failed');
        }
    };

    const addStaff = async (e: React.FormEvent) => {
        e.preventDefault();
        setStaffSaving(true);
        setStaffMsg('');
        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:3001/api/stylist/staff', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify(newStaff)
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to send invite');

            setStaffMsg('Invite sent successfully! They can register using the Salon Code: ' + data.invite.otp);
            setNewStaff({ phone: '' });
            loadDashboard();
        } catch (err: any) {
            setStaffMsg(err.message || 'Failed to send invite');
        } finally {
            setStaffSaving(false);
        }
    };

    const removeStaff = async (id: string) => {
        if (!confirm('Are you sure you want to remove this staff member?')) return;
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`http://localhost:3001/api/stylist/staff/${id}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to remove staff');
            loadDashboard();
        } catch (err: any) {
            alert(err.message || 'Failed to remove staff');
        }
    };

    const removeInvite = async (id: string) => {
        if (!confirm('Are you sure you want to cancel this invite?')) return;
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`http://localhost:3001/api/stylist/invites/${id}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to cancel invite');
            loadDashboard();
        } catch (err: any) {
            alert(err.message || 'Failed to cancel invite');
        }
    };

    const statusColor: Record<string, string> = {
        CONFIRMED: 'badge-success',
        CANCELLED: 'badge-danger',
        COMPLETED: 'badge-blue',
        WALKIN: 'badge-warning',
    };

    if (authLoading || loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>;
    if (!dashboard) return <div className="container" style={{ paddingTop: 40 }}>Unable to load dashboard.</div>;

    const { stats, todayBookings, upcomingBookings } = dashboard;

    return (
        <div className="container" style={{ paddingTop: 32, paddingBottom: 40 }}>
            <div className="fade-in" style={{ marginBottom: 28 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>
                        {dashboard?.salon?.name ? `${dashboard.salon.name} Stylist Dashboard` : `Stylist Dashboard`}
                    </h1>
                    {user?.isSalonAdmin && <span className="badge badge-purple" style={{ fontSize: '0.85rem' }}>Salon Admin</span>}
                </div>
                <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>Welcome back, <strong style={{ color: 'var(--text-primary)' }}>{user?.name}</strong>. Manage your schedule and salon bookings below.</p>
            </div>

            {/* Stats */}
            <div className="fade-in" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 14, marginBottom: 28 }}>
                {[
                    { label: "Today's Bookings", value: stats.todayTotal, emoji: '📅' },
                    { label: 'Confirmed', value: stats.todayConfirmed, emoji: '✅' },
                    { label: 'Completed', value: stats.todayCompleted, emoji: '🏆' },
                    { label: 'Cancelled', value: stats.todayCancelled, emoji: '❌' },
                    { label: 'Upcoming', value: stats.upcomingCount, emoji: '🔮' },
                    { label: 'Total Earnings', value: `₹${stats.upcomingEarnings || 0.00}`, emoji: '💰' },
                ].map((s, i) => (
                    <div key={i} className="glass-card" style={{ padding: 8, textAlign: 'center' }}>
                        <div style={{ fontSize: 24, marginBottom: 6 }}>{s.emoji}</div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--accent-primary)' }}>{s.value}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>{s.label}</div>
                    </div>
                ))}
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: 0, marginBottom: 24, flexWrap: 'wrap' }}>
                {([
                    'overview',
                    'services',
                    'hours',
                    'walkin',
                    'staff'
                ] as const).map(tab => (
                    <button
                        key={tab}
                        className={`filter-chip ${activeTab === tab ? 'active' : ''}`}
                        onClick={() => setActiveTab(tab as any)}
                    >
                        {tab === 'overview' ? '📋 Overview'
                            : tab === 'services' ? '✂️ Services'
                                : tab === 'hours' ? '🕐 Hours'
                                    : tab === 'staff' ? '👥 Staff Management'
                                        : '🚶 Walk-in'}
                    </button>
                ))}
            </div>

            {/* Overview Tab */}
            {activeTab === 'overview' && (
                <div className="fade-in">
                    <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 16 }}>Today&apos;s Schedule</h2>
                    {todayBookings.length === 0 ? (
                        <div className="glass-card" style={{ padding: 30, textAlign: 'center' }}>
                            <p style={{ color: 'var(--text-muted)' }}>No bookings today. Enjoy your free time! 🌴</p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 28 }}>
                            {todayBookings.map((b: any) => (
                                <div key={b.id} className="glass-card" style={{ padding: 16 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                                        <div>
                                            <span style={{ fontWeight: 600 }}>{b.startTime} - {b.endTime}</span>
                                            <span style={{ color: 'var(--text-secondary)', marginLeft: 12 }}>{b.service?.name}</span>
                                            <span style={{ color: 'var(--text-muted)', marginLeft: 12, fontSize: '0.85rem' }}>
                                                👤 {b.customer?.name}
                                            </span>
                                        </div>
                                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                            <span className={`badge ${statusColor[b.status]}`}>{b.status}</span>
                                            <span style={{ fontWeight: 600, color: 'var(--accent-primary)' }}>₹{b.service?.price}</span>
                                            {b.status === 'CONFIRMED' && (
                                                <>
                                                    <button className="btn-success" onClick={() => completeBooking(b.id)} style={{ padding: '6px 12px', fontSize: '0.75rem' }}>
                                                        Done
                                                    </button>
                                                    <button className="btn-danger" onClick={() => cancelBooking(b.id)} style={{ padding: '6px 12px', fontSize: '0.75rem' }}>
                                                        Cancel
                                                    </button>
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
                            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 16 }}>Upcoming Bookings</h2>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                                {upcomingBookings.map((b: any) => (
                                    <div key={b.id} className="glass-card" style={{ padding: 16 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                                            <div>
                                                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{b.date}</span>
                                                <span style={{ fontWeight: 600, marginLeft: 12 }}>{b.startTime} - {b.endTime}</span>
                                                <span style={{ color: 'var(--text-secondary)', marginLeft: 12 }}>{b.service?.name}</span>
                                                <span style={{ color: 'var(--text-muted)', marginLeft: 12, fontSize: '0.85rem' }}>👤 {b.customer?.name}</span>
                                            </div>
                                            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                                <span className={`badge ${statusColor[b.status]}`}>{b.status}</span>
                                                <button className="btn-danger" onClick={() => cancelBooking(b.id)} style={{ padding: '6px 12px', fontSize: '0.75rem' }}>
                                                    Cancel
                                                </button>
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
                    <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 16 }}>My Services</h2>

                    {services.length > 0 && (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14, marginBottom: 24 }}>
                            {services.map(svc => (
                                <div key={svc.id} className="glass-card" style={{ padding: 18 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                        <h3 style={{ fontWeight: 600, fontSize: '0.95rem' }}>{svc.name}</h3>
                                        <span className={`badge badge-${svc.category === 'MEN' ? 'blue' : svc.category === 'WOMEN' ? 'purple' : 'warning'}`}>
                                            {svc.category}
                                        </span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                                        <span>⏱ {svc.durationMins} min</span>
                                        <span style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>₹{svc.price}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Add Service Form */}
                    <div className="glass-card" style={{ padding: 24 }}>
                        <h3 style={{ fontWeight: 700, marginBottom: 16 }}>Add New Service</h3>
                        <form onSubmit={addService}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 16 }}>
                                <div>
                                    <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Service Name</label>
                                    <input className="input-field" value={newService.name} onChange={e => setNewService(s => ({ ...s, name: e.target.value }))} placeholder="e.g. Hair Spa" required />
                                </div>
                                <div>
                                    <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Category</label>
                                    <select className="select-field" value={newService.category} onChange={e => setNewService(s => ({ ...s, category: e.target.value }))}>
                                        <option value="MEN">Men</option>
                                        <option value="WOMEN">Women</option>
                                        <option value="KIDS">Kids</option>
                                    </select>
                                </div>
                                <div>
                                    <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Duration (mins)</label>
                                    <input type="number" className="input-field" value={newService.durationMins} onChange={e => setNewService(s => ({ ...s, durationMins: parseInt(e.target.value) || 30 }))} min={10} />
                                </div>
                                <div>
                                    <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Price (₹)</label>
                                    <input type="number" className="input-field" value={newService.price} onChange={e => setNewService(s => ({ ...s, price: parseFloat(e.target.value) || 0 }))} min={0} />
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
                    <div className="glass-card" style={{ padding: 24, maxWidth: 500 }}>
                        <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 20 }}>Working Hours</h2>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Start Time</label>
                                <input type="time" className="input-field" value={hours.workStartTime} onChange={e => setHours(h => ({ ...h, workStartTime: e.target.value }))} />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>End Time</label>
                                <input type="time" className="input-field" value={hours.workEndTime} onChange={e => setHours(h => ({ ...h, workEndTime: e.target.value }))} />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Slot Duration (mins)</label>
                                <input type="number" className="input-field" value={hours.slotDurationMins} onChange={e => setHours(h => ({ ...h, slotDurationMins: parseInt(e.target.value) || 30 }))} min={10} />
                            </div>
                            <button className="btn-primary" onClick={saveHours} disabled={hoursSaving}>
                                {hoursSaving ? 'Saving...' : 'Save Hours'}
                            </button>
                            {hoursMsg && <p style={{ color: hoursMsg.includes('success') ? 'var(--success)' : 'var(--danger)', fontSize: '0.85rem' }}>{hoursMsg}</p>}
                        </div>
                    </div>
                </div>
            )}

            {/* Walk-in Tab */}
            {activeTab === 'walkin' && (
                <div className="fade-in">
                    <div className="glass-card" style={{ padding: 24, maxWidth: 500 }}>
                        <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 20 }}>Add Walk-in Booking</h2>
                        <form onSubmit={addWalkin}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                <div>
                                    <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Service</label>
                                    <select className="select-field" value={walkin.serviceId} onChange={e => setWalkin(w => ({ ...w, serviceId: e.target.value }))}>
                                        {services.map(s => <option key={s.id} value={s.id}>{s.name} — ₹{s.price}</option>)}
                                    </select>
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 12 }}>
                                    <div>
                                        <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Date</label>
                                        <input type="date" className="input-field" value={walkin.date} onChange={e => setWalkin(w => ({ ...w, date: e.target.value }))} />
                                    </div>
                                    <div>
                                        <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Start</label>
                                        <input type="time" className="input-field" value={walkin.startTime} onChange={e => setWalkin(w => ({ ...w, startTime: e.target.value }))} />
                                    </div>
                                    <div>
                                        <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>End</label>
                                        <input type="time" className="input-field" value={walkin.endTime} onChange={e => setWalkin(w => ({ ...w, endTime: e.target.value }))} />
                                    </div>
                                </div>
                                <button type="submit" className="btn-primary" disabled={walkinSaving}>
                                    {walkinSaving ? 'Adding...' : '🚶 Add Walk-in'}
                                </button>
                                {walkinMsg && <p style={{ color: walkinMsg.includes('added') ? 'var(--success)' : 'var(--danger)', fontSize: '0.85rem' }}>{walkinMsg}</p>}
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Staff Management Tab */}
            {activeTab === 'staff' && (
                <div className="fade-in">
                    <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 16 }}>Manage Staff</h2>

                    {/* Existing Staff and Invites */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14, marginBottom: 24 }}>
                        {staff.map(member => (
                            <div key={member.id} className="glass-card" style={{ padding: 18 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                    <div>
                                        <h3 style={{ fontWeight: 600, fontSize: '0.95rem' }}>{member.user.name}</h3>
                                        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{member.user.email}</span>
                                    </div>
                                    {member.isSalonAdmin ? (
                                        <span className="badge badge-purple">Admin</span>
                                    ) : (
                                        // only salon admins can remove other staff members
                                        user?.isSalonAdmin ? (
                                            <button className="btn-danger" onClick={() => removeStaff(member.id)} style={{ padding: '4px 10px', fontSize: '0.75rem' }}>
                                                Remove
                                            </button>
                                        ) : null
                                    )}
                                </div>
                            </div>
                        ))}

                        {invites.map(invite => (
                            <div key={invite.id} className="glass-card" style={{ padding: 18, borderStyle: 'dashed' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                    <div>
                                        <h3 style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-secondary)' }}>Pending Invite</h3>
                                        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>📞 {invite.phone}</span>
                                    </div>
                                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                        <span className="badge badge-warning">Code: {invite.otp}</span>
                                        {user?.isSalonAdmin && (
                                            <button className="btn-danger" onClick={() => removeInvite(invite.id)} style={{ padding: '4px 10px', fontSize: '0.75rem' }}>
                                                Cancel
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Add Staff Form - Admin Only */}
                    {user?.isSalonAdmin && (
                        <div className="glass-card" style={{ padding: 24, maxWidth: 500 }}>
                            <h3 style={{ fontWeight: 700, marginBottom: 16 }}>Invite New Staff</h3>
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 16 }}>
                                Send an SMS invite code to a stylist. They can use this code to register their account and securely join {dashboard?.salon?.name || 'your salon'}.
                            </p>
                            <form onSubmit={addStaff}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 16 }}>
                                    <div>
                                        <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Stylist Phone Number</label>
                                        <input type="tel" className="input-field" value={newStaff.phone} onChange={e => setNewStaff(s => ({ ...s, phone: e.target.value }))} placeholder="+91..." required />
                                    </div>
                                </div>
                                <button type="submit" className="btn-primary" disabled={staffSaving} style={{ width: '100%' }}>
                                    {staffSaving ? 'Sending Invite...' : 'Send SMS Invite'}
                                </button>
                                {staffMsg && <p style={{ marginTop: 12, color: staffMsg.includes('success') ? 'var(--success)' : 'var(--danger)', fontSize: '0.85rem' }}>{staffMsg}</p>}
                            </form>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
