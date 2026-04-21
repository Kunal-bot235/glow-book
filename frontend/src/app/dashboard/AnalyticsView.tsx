'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export function AnalyticsView() {
    const [overview, setOverview] = useState<any>(null);
    const [repeatCustomers, setRepeatCustomers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchAnalytics = async () => {
            try {
                const [overviewData, customersData] = await Promise.all([
                    api.getAnalyticsOverview(),
                    api.getRepeatCustomers()
                ]);
                setOverview(overviewData);
                setRepeatCustomers(customersData.repeatCustomers || []);
            } catch (err: any) {
                setError(err.message || 'Failed to load analytics.');
            } finally {
                setLoading(false);
            }
        };
        fetchAnalytics();
    }, []);

    if (loading) return <div style={{ padding: 40, textAlign: 'center' }}><div className="spinner" /></div>;
    if (error) return <div style={{ padding: 40, color: 'var(--danger)', textAlign: 'center' }}>{error}</div>;
    if (!overview) return null;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {/* KPI Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
                <div className="glass-card" style={{ padding: 24 }}>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 8, fontWeight: 600 }}>Total Revenue (30d)</p>
                    <h3 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-primary)' }}>
                        ₹{overview.totalRevenue30d}
                    </h3>
                </div>
                <div className="glass-card" style={{ padding: 24 }}>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 8, fontWeight: 600 }}>Total Bookings (30d)</p>
                    <h3 style={{ fontSize: '2rem', fontWeight: 800, color: '#16A34A' }}>
                        {overview.totalBookings30d}
                    </h3>
                </div>
                <div className="glass-card" style={{ padding: 24 }}>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 8, fontWeight: 600 }}>Unique Customers</p>
                    <h3 style={{ fontSize: '2rem', fontWeight: 800, color: '#2563EB' }}>
                        {overview.uniqueCustomers30d}
                    </h3>
                </div>
            </div>

            {/* Revenue Trend Chart */}
            <div className="glass-card" style={{ padding: 24 }}>
                <h3 style={{ fontWeight: 700, marginBottom: 16, fontSize: '1.1rem' }}>Revenue Trends (Last 30 Days)</h3>
                <div style={{ height: 300, width: '100%' }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={overview.trends}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                            <XAxis
                                dataKey="date"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: '#6b7280', fontSize: 12 }}
                                dy={10}
                            />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: '#6b7280', fontSize: 12 }}
                                tickFormatter={(val) => `₹${val}`}
                                dx={-10}
                            />
                            <Tooltip
                                cursor={{ stroke: '#B5485B', strokeWidth: 1, strokeDasharray: '4 4' }}
                                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}
                                // formatter={(value) => [`₹${Number(value)}`, 'Revenue']}
                                formatter={(value) => [`₹${Number(value ?? 0)}`, 'Revenue']}
                            />
                            <Line
                                type="monotone"
                                dataKey="revenue"
                                stroke="#B5485B"
                                strokeWidth={3}
                                dot={{ fill: '#B5485B', strokeWidth: 2, r: 4 }}
                                activeDot={{ r: 6, strokeWidth: 0 }}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Repeat Customers Table */}
            <div className="glass-card" style={{ padding: 24 }}>
                <h3 style={{ fontWeight: 700, marginBottom: 16, fontSize: '1.1rem' }}>Loyal Customers (2+ Visits)</h3>
                {repeatCustomers.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)' }}>No repeat customers yet. Keep delivering great service!</p>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead>
                                <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                                    <th style={{ padding: '12px 16px', fontWeight: 600 }}>Customer Info</th>
                                    <th style={{ padding: '12px 16px', fontWeight: 600 }}>Total Visits</th>
                                    <th style={{ padding: '12px 16px', fontWeight: 600 }}>Total Spent</th>
                                </tr>
                            </thead>
                            <tbody>
                                {repeatCustomers.map((c) => (
                                    <tr key={c.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                        <td style={{ padding: '16px' }}>
                                            <div style={{ fontWeight: 600 }}>{c.name}</div>
                                            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{c.phone}</div>
                                        </td>
                                        <td style={{ padding: '16px' }}>
                                            <span style={{ background: '#EFF6FF', color: '#2563EB', padding: '4px 10px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 700 }}>
                                                {c.totalVisits} Visits
                                            </span>
                                        </td>
                                        <td style={{ padding: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>
                                            ₹{c.totalSpent}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
