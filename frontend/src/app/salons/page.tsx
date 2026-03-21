'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function SalonsPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();
    const [salons, setSalons] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [city, setCity] = useState('');
    const [search, setSearch] = useState('');
    const [filters, setFilters] = useState({ forMen: false, forWomen: false, forKids: false });

    useEffect(() => {
        if (authLoading) return;
        if (!user) { router.push('/login'); return; }
        fetchSalons();
    }, [user, authLoading]);

    const fetchSalons = async (overrideCity?: string) => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            const c = overrideCity !== undefined ? overrideCity : city;
            if (c) params.set('city', c);
            if (search) params.set('search', search);
            if (filters.forMen) params.set('forMen', 'true');
            if (filters.forWomen) params.set('forWomen', 'true');
            if (filters.forKids) params.set('forKids', 'true');
            const data = await api.getSalons(params.toString());
            setSalons(data.salons);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const toggleFilter = (key: 'forMen' | 'forWomen' | 'forKids') => {
        setFilters(f => ({ ...f, [key]: !f[key] }));
    };

    useEffect(() => {
        if (!authLoading && user) fetchSalons();
    }, [filters]);

    const renderStars = (rating: number) => {
        const full = Math.floor(rating);
        const half = rating % 1 >= 0.5;
        return '★'.repeat(full) + (half ? '½' : '') + '☆'.repeat(5 - full - (half ? 1 : 0));
    };

    if (authLoading || !user) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>;

    return (
        <div className="container" style={{ paddingTop: 32, paddingBottom: 40 }}>
            {/* Header */}
            <div className="fade-in" style={{ marginBottom: 32 }}>
                <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>
                    Discover <span className="gradient-text">Salons</span>
                </h1>
                <p style={{ color: 'var(--text-secondary)', marginTop: 6, fontSize: '0.95rem' }}>
                    Find and book the best beauty services near you
                </p>
            </div>

            {/* Search & Filters */}
            <div className="fade-in" style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 200 }}>
                    <input
                        className="input-field"
                        placeholder="Search salons..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && fetchSalons()}
                    />
                </div>
                <select
                    className="select-field"
                    style={{ width: 160 }}
                    value={city}
                    onChange={e => { setCity(e.target.value); fetchSalons(e.target.value); }}
                >
                    <option value="">All Cities</option>
                    <option value="Mumbai">Mumbai</option>
                    <option value="Delhi">Delhi</option>
                    <option value="Bangalore">Bangalore</option>
                </select>
                <button className="btn-primary" onClick={() => fetchSalons()} style={{ padding: '12px 20px' }}>
                    Search
                </button>
            </div>

            {/* Filter Chips */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 28 }}>
                <button className={`filter-chip ${filters.forMen ? 'active' : ''}`} onClick={() => toggleFilter('forMen')}>
                    🧔 Men
                </button>
                <button className={`filter-chip ${filters.forWomen ? 'active' : ''}`} onClick={() => toggleFilter('forWomen')}>
                    💅 Women
                </button>
                <button className={`filter-chip ${filters.forKids ? 'active' : ''}`} onClick={() => toggleFilter('forKids')}>
                    👶 Kids
                </button>
            </div>

            {/* Salon Cards Grid */}
            {loading ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>
            ) : salons.length === 0 ? (
                <div className="glass-card" style={{ padding: 40, textAlign: 'center' }}>
                    <p style={{ fontSize: 40, marginBottom: 12 }}>🔍</p>
                    <p style={{ color: 'var(--text-secondary)' }}>No salons found. Try adjusting your filters.</p>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: 20 }}>
                    {salons.map((salon, i) => (
                        <Link key={salon.id} href={`/salons/${salon.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                            <div
                                className="glass-card fade-in"
                                style={{ padding: 0, overflow: 'hidden', animationDelay: `${i * 0.05}s`, cursor: 'pointer' }}
                            >
                                {/* Gradient header */}
                                <div style={{
                                    height: 120,
                                    background: `linear-gradient(135deg, hsl(${(i * 60) % 360}, 60%, 30%), hsl(${(i * 60 + 40) % 360}, 50%, 20%))`,
                                    display: 'flex',
                                    alignItems: 'flex-end',
                                    padding: 20,
                                    position: 'relative',
                                }}>
                                    <div style={{
                                        position: 'absolute',
                                        top: 12,
                                        right: 12,
                                        display: 'flex',
                                        gap: 6,
                                    }}>
                                        {salon.forMen && <span className="badge badge-blue">Men</span>}
                                        {salon.forWomen && <span className="badge badge-purple">Women</span>}
                                        {salon.forKids && <span className="badge badge-warning">Kids</span>}
                                    </div>
                                    <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'white', textShadow: '0 2px 8px rgba(0,0,0,0.3)' }}>
                                        {salon.name}
                                    </h2>
                                </div>

                                {/* Content */}
                                <div style={{ padding: '16px 20px 20px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                                        <span className="stars">{renderStars(salon.rating)}</span>
                                        <span style={{ color: 'var(--accent-primary)', fontWeight: 700, fontSize: '0.95rem' }}>{salon.rating.toFixed(1)}</span>
                                    </div>

                                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: 12 }}>
                                        📍 {salon.address}, {salon.city}
                                    </p>

                                    <div style={{ display: 'flex', gap: 16, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                        <span>👤 {salon.stylists.length} Stylists</span>
                                        <span>✂️ {salon.services.length} Services</span>
                                        {salon.services.length > 0 && (
                                            <span>💰 From ₹{Math.min(...salon.services.map((s: any) => s.price))}</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}
