'use client';

import { useEffect, useState } from 'react';

const formatDateInput = (value: string | null | undefined) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';

// SVG Icons
const SettingsIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
);
const UsersIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
);
const BarChartIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="20" x2="12" y2="10" /><line x1="18" y1="20" x2="18" y2="4" /><line x1="6" y1="20" x2="6" y2="16" />
    </svg>
);
const StarIcon = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
);

export default function AdminPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const [activeTab, setActiveTab] = useState<'settings' | 'subscriptions' | 'stats'>('stats');
    const [settings, setSettings] = useState<any>(null);
    const [salons, setSalons] = useState<any[]>([]);
    const [stats, setStats] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saveMsg, setSaveMsg] = useState('');
    const [expiryDrafts, setExpiryDrafts] = useState<Record<string, string>>({});
    const [updatingExpiryId, setUpdatingExpiryId] = useState<string | null>(null);

    // Editable settings form
    const [form, setForm] = useState({
        userBookingFeeEnabled: false,
        convenienceFeeAmount: 5,
        promotionalFreePeriodDays: 30,
        starterPlanPrice: 99,
        basicPlanPrice: 299,
        premiumPlanPrice: 699,
        featuredPlanPrice: 1499,
        defaultBufferTimeMins: 5,
    });

    useEffect(() => {
        if (authLoading) return;
        if (!user) { router.push('/login'); return; }
        if (user.role !== 'ADMIN') { router.push('/salons'); return; }
        loadAll();
    }, [user, authLoading]);

    const loadAll = async () => {
        setLoading(true);
        try {
            const [settingsData, salonsData, statsData] = await Promise.all([
                api.getAdminSettings(),
                api.getAdminSubscriptions(),
                api.getAdminStats(),
            ]);
            setSettings(settingsData.settings);
            setSalons(salonsData.salons);
            setStats(statsData.stats);
            setExpiryDrafts(salonsData.salons.reduce((acc: Record<string, string>, salon: any) => {
                acc[salon.id] = formatDateInput(salon.subscriptionEndDate);
                return acc;
            }, {}));
            if (settingsData.settings) {
                setForm({
                    userBookingFeeEnabled: settingsData.settings.userBookingFeeEnabled,
                    convenienceFeeAmount: settingsData.settings.convenienceFeeAmount,
                    promotionalFreePeriodDays: settingsData.settings.promotionalFreePeriodDays,
                    starterPlanPrice: settingsData.settings.starterPlanPrice,
                    basicPlanPrice: settingsData.settings.basicPlanPrice,
                    premiumPlanPrice: settingsData.settings.premiumPlanPrice,
                    featuredPlanPrice: settingsData.settings.featuredPlanPrice,
                    defaultBufferTimeMins: settingsData.settings.defaultBufferTimeMins,
                });
            }
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    const saveSettings = async () => {
        setSaving(true); setSaveMsg('');
        try {
            await api.updateAdminSettings(form);
            setSaveMsg('Settings saved successfully!');
            loadAll();
        } catch (err: any) { setSaveMsg(err.message || 'Failed to save'); }
        finally { setSaving(false); }
    };

    const toggleFeatured = async (salonId: string) => {
        try {
            await api.toggleFeatured(salonId);
            loadAll();
        } catch (err: any) { alert(err.message || 'Failed'); }
    };

    const updateSalonExpiry = async (salonId: string) => {
        try {
            setUpdatingExpiryId(salonId);
            await api.updateSalonSubscription(salonId, { subscriptionEndDate: expiryDrafts[salonId] || null });
            await loadAll();
        } catch (err: any) { alert(err.message || 'Failed to update expiry'); }
        finally { setUpdatingExpiryId(null); }
    };

    if (authLoading || loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>;

    const tabs = [
        { id: 'stats', label: 'Dashboard', icon: <BarChartIcon /> },
        { id: 'settings', label: 'Settings', icon: <SettingsIcon /> },
        { id: 'subscriptions', label: 'Salons', icon: <UsersIcon /> },
    ] as const;

    return (
        <div className="container" style={{ paddingTop: 32, paddingBottom: 48 }}>
            <div className="fade-in" style={{ marginBottom: 28 }}>
                <h1 style={{ fontSize: 'clamp(1.4rem,3vw,1.9rem)', fontWeight: 800 }}>Admin Dashboard</h1>
                <p style={{ color: 'var(--text-secondary)', marginTop: 6, fontSize: '0.92rem' }}>
                    Platform management and controls
                </p>
            </div>

            {/* Tabs */}
            <div style={{ position: 'relative', marginBottom: 24 }}>
                <div className="hide-scrollbar" style={{ display: 'flex', gap: 2, overflowX: 'auto', borderBottom: '2px solid var(--border-color)', paddingBottom: 0 }}>
                    {tabs.map(tab => (
                        <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                            style={{
                                padding: '8px 14px', border: 'none', background: 'transparent',
                                color: activeTab === tab.id ? 'var(--accent-primary)' : 'var(--text-secondary)',
                                fontWeight: activeTab === tab.id ? 700 : 500, fontSize: '0.85rem',
                                cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 6,
                                borderBottom: activeTab === tab.id ? '2px solid var(--accent-primary)' : '2px solid transparent',
                                marginBottom: '-2px', transition: 'all 0.2s', whiteSpace: 'nowrap',
                            }}>
                            <span style={{ opacity: activeTab === tab.id ? 1 : 0.6 }}>{tab.icon}</span>{tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Stats Tab */}
            {activeTab === 'stats' && stats && (
                <div className="fade-in">
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px,1fr))', gap: 16, marginBottom: 32 }}>
                        {[
                            { label: 'Total Salons', value: stats.totalSalons, bg: '#EFF6FF', color: '#2563EB' },
                            { label: 'Active Salons', value: stats.activeSalons, bg: '#F0FDF4', color: '#16A34A' },
                            { label: 'Total Customers', value: stats.totalUsers, bg: '#FAF0F2', color: '#B5485B' },
                            { label: 'Total Bookings', value: stats.totalBookings, bg: '#FFFBEB', color: '#D97706' },
                            { label: 'Completed', value: stats.completedBookings, bg: '#F0FDF4', color: '#16A34A' },
                            { label: 'Fees Collected', value: `₹${stats.totalFeesCollected}`, bg: '#F5F3FF', color: '#7C3AED' },
                        ].map((s, i) => (
                            <div key={i} className="stat-card">
                                <div className="stat-icon" style={{ background: s.bg, color: s.color }}>
                                    <BarChartIcon />
                                </div>
                                <div className="stat-value">{s.value}</div>
                                <div className="stat-label">{s.label}</div>
                            </div>
                        ))}
                    </div>

                    {/* Plan breakdown */}
                    <div className="section-heading">Plan Distribution</div>
                    <div className="glass-card" style={{ padding: 24 }}>
                        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
                            {Object.entries(stats.planBreakdown || {}).map(([plan, count]: [string, any]) => (
                                <div key={plan} style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--accent-primary)' }}>{count}</div>
                                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 500 }}>{plan}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Settings Tab */}
            {activeTab === 'settings' && (
                <div className="fade-in">
                    <div className="glass-card" style={{ padding: 28, maxWidth: 600 }}>
                        <div className="section-heading">Platform Settings</div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                            {/* Fee Toggle */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: 'var(--bg-secondary)', borderRadius: 10 }}>
                                <div>
                                    <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>User Convenience Fee</div>
                                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Charge users a small online fee per booking</div>
                                </div>
                                <button onClick={() => setForm(f => ({ ...f, userBookingFeeEnabled: !f.userBookingFeeEnabled }))}
                                    style={{
                                        width: 52, height: 28, borderRadius: 14, border: 'none', cursor: 'pointer',
                                        background: form.userBookingFeeEnabled ? '#16A34A' : '#D4D4D4',
                                        position: 'relative', transition: 'background 0.2s',
                                    }}>
                                    <div style={{
                                        width: 22, height: 22, borderRadius: '50%', background: 'white',
                                        position: 'absolute', top: 3, left: form.userBookingFeeEnabled ? 27 : 3,
                                        transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                                    }} />
                                </button>
                            </div>

                            {/* Fee Amount */}
                            <div>
                                <label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Convenience Fee Amount (₹5–₹10)</label>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                    <input type="range" min="5" max="10" step="1" value={form.convenienceFeeAmount}
                                        onChange={e => setForm(f => ({ ...f, convenienceFeeAmount: Number(e.target.value) }))}
                                        style={{ flex: 1 }} />
                                    <span style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--accent-primary)', minWidth: 40, textAlign: 'center' }}>₹{form.convenienceFeeAmount}</span>
                                </div>
                            </div>

                            {/* Promo Period */}
                            <div>
                                <label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Promotional Free Period (days)</label>
                                <input type="number" className="input-field" value={form.promotionalFreePeriodDays}
                                    onChange={e => setForm(f => ({ ...f, promotionalFreePeriodDays: Number(e.target.value) }))} min="0" max="365" />
                                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4 }}>Users won&apos;t be charged convenience fees during this period (from their registration date).</p>
                            </div>

                            {/* Buffer Time */}
                            <div>
                                <label style={{ display: 'block', marginBottom: 6, fontSize: '0.83rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Default Buffer Time (mins)</label>
                                <input type="number" className="input-field" value={form.defaultBufferTimeMins}
                                    onChange={e => setForm(f => ({ ...f, defaultBufferTimeMins: Number(e.target.value) }))} min="0" max="30" />
                            </div>

                            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 20 }}>
                                <div className="section-heading" style={{ marginBottom: 14 }}>Subscription Plan Pricing</div>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px,1fr))', gap: 12 }}>
                                    {(['starterPlanPrice', 'basicPlanPrice', 'premiumPlanPrice', 'featuredPlanPrice'] as const).map(key => (
                                        <div key={key}>
                                            <label style={{ display: 'block', marginBottom: 4, fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                                                {key.replace('PlanPrice', '')}
                                            </label>
                                            <input type="number" className="input-field" value={form[key]}
                                                onChange={e => setForm(f => ({ ...f, [key]: Number(e.target.value) }))} min="0" />
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <button className="btn-primary" onClick={saveSettings} disabled={saving} style={{ marginTop: 8 }}>
                                {saving ? 'Saving...' : 'Save Settings'}
                            </button>
                            {saveMsg && <p style={{ color: saveMsg.includes('success') ? 'var(--success)' : 'var(--danger)', fontSize: '0.85rem' }}>{saveMsg}</p>}
                        </div>
                    </div>
                </div>
            )}

            {/* Subscriptions / Salons Tab */}
            {activeTab === 'subscriptions' && (
                <div className="fade-in">
                    <div className="section-heading">All Salons ({salons.length})</div>
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                            <thead>
                                <tr style={{ borderBottom: '2px solid var(--border-color)', textAlign: 'left' }}>
                                    <th style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-muted)', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Salon</th>
                                    <th style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-muted)', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>City</th>
                                    <th style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-muted)', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Plan</th>
                                    <th style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-muted)', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Status</th>
                                    <th style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-muted)', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Expires</th>
                                    <th style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-muted)', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Bookings</th>
                                    <th style={{ padding: '10px 12px', fontWeight: 600, color: 'var(--text-muted)', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Featured</th>
                                </tr>
                            </thead>
                            <tbody>
                                {salons.map((salon: any) => {
                                    const statusColors: Record<string, string> = { ACTIVE: '#16A34A', TRIAL: '#D97706', EXPIRED: '#DC2626' };
                                    return (
                                        <tr key={salon.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                                            <td style={{ padding: '12px', fontWeight: 600 }}>{salon.name}</td>
                                            <td style={{ padding: '12px', color: 'var(--text-muted)' }}>{salon.city}</td>
                                            <td style={{ padding: '12px' }}>
                                                <span className="badge badge-blue" style={{ fontSize: '0.72rem' }}>{salon.subscriptionPlan}</span>
                                            </td>
                                            <td style={{ padding: '12px' }}>
                                                <span style={{ color: statusColors[salon.subscriptionStatus] || 'var(--text-muted)', fontWeight: 600, fontSize: '0.82rem' }}>
                                                    {salon.subscriptionStatus}
                                                </span>
                                            </td>
                                            <td style={{ padding: '12px', color: 'var(--text-muted)', fontSize: '0.82rem', minWidth: 220 }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                                    <input
                                                        type="date"
                                                        className="input-field"
                                                        value={expiryDrafts[salon.id] || ''}
                                                        onChange={(e) => setExpiryDrafts(d => ({ ...d, [salon.id]: e.target.value }))}
                                                        style={{ minWidth: 140, padding: '6px 10px' }}
                                                    />
                                                    <button
                                                        onClick={() => updateSalonExpiry(salon.id)}
                                                        disabled={updatingExpiryId === salon.id}
                                                        style={{ padding: '6px 10px', borderRadius: 6, border: 'none', cursor: 'pointer', background: 'var(--accent-primary)', color: 'white', fontSize: '0.75rem', fontWeight: 600 }}>
                                                        {updatingExpiryId === salon.id ? 'Saving...' : 'Save'}
                                                    </button>
                                                </div>
                                            </td>
                                            <td style={{ padding: '12px', textAlign: 'center', fontWeight: 600 }}>{salon._count?.bookings || 0}</td>
                                            <td style={{ padding: '12px', textAlign: 'center' }}>
                                                <button onClick={() => toggleFeatured(salon.id)}
                                                    style={{
                                                        background: salon.isFeatured ? 'linear-gradient(135deg, #F59E0B, #EF4444)' : 'var(--bg-secondary)',
                                                        color: salon.isFeatured ? 'white' : 'var(--text-muted)',
                                                        border: 'none', borderRadius: 6, padding: '4px 10px', cursor: 'pointer',
                                                        fontSize: '0.75rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4,
                                                    }}>
                                                    <StarIcon /> {salon.isFeatured ? 'Featured' : 'Feature'}
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
