'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { RatingDisplay } from '@/components/RatingDisplay';

// SVG Icons
const SearchIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
);
const MapPinIcon = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
    </svg>
);
const UserIcon = () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
    </svg>
);
const ScissorsIcon = () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" />
        <line x1="20" y1="4" x2="8.12" y2="15.88" /><line x1="14.47" y1="14.48" x2="20" y2="20" />
        <line x1="8.12" y1="8.12" x2="12" y2="12" />
    </svg>
);
const StarIcon = () => (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
);

// Salon cover images (open-source Unsplash)
const SALON_IMAGES = [
    'https://images.unsplash.com/photo-1600948836101-f9ffda59d250?w=600&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=600&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1562322140-8baeececf3df?w=600&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=600&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?w=600&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1470259078422-826894b933aa?w=600&auto=format&fit=crop',
];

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
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    const toggleFilter = (key: 'forMen' | 'forWomen' | 'forKids') => setFilters(f => ({ ...f, [key]: !f[key] }));

    useEffect(() => { if (!authLoading && user) fetchSalons(); }, [filters]);

    if (authLoading || !user) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>;

    return (
        <div>
            {/* Hero Banner */}
            <div style={{
                background: `linear-gradient(160deg, rgba(181,72,91,0.88) 0%, rgba(100,30,44,0.92) 100%), url('https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=1400&auto=format&fit=crop') center/cover no-repeat`,
                padding: '52px 20px',
                color: 'white',
                textAlign: 'center',
            }}>
                <h1 style={{ fontSize: 'clamp(1.6rem, 4vw, 2.4rem)', fontWeight: 800, marginBottom: 10, letterSpacing: '-0.5px' }}>
                    Discover Top Salons Near You
                </h1>
                <p style={{ fontSize: '1rem', opacity: 0.88, marginBottom: 28 }}>
                    Book your next beauty appointment in seconds
                </p>

                {/* Search bar */}
                <div style={{
                    maxWidth: 640, margin: '0 auto',
                    display: 'flex', gap: 10, alignItems: 'stretch', flexWrap: 'wrap',
                }}>
                    <div style={{ flex: 1, minWidth: 200, position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <div style={{ position: 'absolute', left: 12, color: '#999', pointerEvents: 'none', display: 'flex', alignItems: 'center' }}>
                            <SearchIcon />
                        </div>
                        <input
                            className="input-field"
                            style={{ paddingLeft: 40, background: 'white' }}
                            placeholder="Search salons by name..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && fetchSalons()}
                        />
                    </div>
                    <select
                        className="select-field"
                        style={{ width: 148, background: 'white' }}
                        value={city}
                        onChange={e => { setCity(e.target.value); fetchSalons(e.target.value); }}
                    >
                        <option value="">All Cities</option>
                        <option value="Mumbai">Mumbai</option>
                        <option value="Delhi">Delhi</option>
                        <option value="Bangalore">Bangalore</option>
                        <option value="Chennai">Chennai</option>
                        <option value="Hyderabad">Hyderabad</option>
                    </select>
                    <button className="btn-primary" onClick={() => fetchSalons()} style={{ padding: '11px 22px', whiteSpace: 'nowrap' }}>
                        Search
                    </button>
                </div>
            </div>

            <div className="container" style={{ paddingTop: 28, paddingBottom: 48 }}>
                {/* Filter Chips */}
                <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 500, marginRight: 4 }}>Filter:</span>
                    <button className={`filter-chip ${filters.forMen ? 'active' : ''}`} onClick={() => toggleFilter('forMen')}>Men</button>
                    <button className={`filter-chip ${filters.forWomen ? 'active' : ''}`} onClick={() => toggleFilter('forWomen')}>Women</button>
                    <button className={`filter-chip ${filters.forKids ? 'active' : ''}`} onClick={() => toggleFilter('forKids')}>Kids</button>
                    {salons.length > 0 && !loading && (
                        <span style={{ marginLeft: 'auto', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                            {salons.length} salon{salons.length !== 1 ? 's' : ''} found
                        </span>
                    )}
                </div>

                {/* Salon Cards Grid */}
                {loading ? (
                    <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>
                ) : salons.length === 0 ? (
                    <div className="glass-card" style={{ padding: 56, textAlign: 'center' }}>
                        <div style={{ marginBottom: 16, color: 'var(--text-muted)', display: 'flex', justifyContent: 'center' }}>
                            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                            </svg>
                        </div>
                        <p style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6 }}>No salons found</p>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Try adjusting your filters or search terms.</p>
                    </div>
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: 20 }}>
                        {salons.map((salon, i) => (
                            <Link key={salon.id} href={`/salons/${salon.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                                <div className="glass-card fade-in" style={{ padding: 0, overflow: 'hidden', animationDelay: `${i * 0.04}s`, cursor: 'pointer' }}>
                                    {/* Salon image */}
                                    <div style={{
                                        height: 160,
                                        background: `url('${SALON_IMAGES[i % SALON_IMAGES.length]}') center/cover no-repeat`,
                                        position: 'relative',
                                    }}>
                                        <div style={{
                                            position: 'absolute', inset: 0,
                                            background: 'linear-gradient(to top, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.1) 60%, transparent 100%)',
                                        }} />
                                        <div style={{ position: 'absolute', top: 12, right: 12, display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                                            {salon.isFeatured && (
                                                <span style={{
                                                    background: 'linear-gradient(135deg, #F59E0B, #EF4444)',
                                                    color: 'white', padding: '3px 10px', borderRadius: 20,
                                                    fontSize: '0.7rem', fontWeight: 700, display: 'inline-flex',
                                                    alignItems: 'center', gap: 3,
                                                }}>
                                                    <StarIcon /> Featured
                                                </span>
                                            )}
                                            {salon.forMen && <span className="badge badge-blue">Men</span>}
                                            {salon.forWomen && <span className="badge badge-purple">Women</span>}
                                            {salon.forKids && <span className="badge badge-warning">Kids</span>}
                                        </div>
                                        <h2 style={{
                                            position: 'absolute', bottom: 12, left: 16,
                                            fontSize: '1.15rem', fontWeight: 700, color: 'white',
                                            textShadow: '0 1px 4px rgba(0,0,0,0.4)',
                                        }}>{salon.name}</h2>
                                    </div>

                                    {/* Content */}
                                    <div style={{ padding: '14px 16px 18px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                                            <RatingDisplay rating={salon.rating || 0} count={salon.totalReviews || 0} size="sm" />
                                        </div>

                                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--text-secondary)', fontSize: '0.83rem', marginBottom: 12 }}>
                                            <span style={{ color: 'var(--text-muted)' }}><MapPinIcon /></span>
                                            {salon.address}, {salon.city}
                                        </div>

                                        <div style={{ display: 'flex', gap: 16, fontSize: '0.8rem', color: 'var(--text-muted)', paddingTop: 10, borderTop: '1px solid var(--border-light)' }}>
                                            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                                <UserIcon /> {salon.stylists.length} Stylists
                                            </span>
                                            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                                <ScissorsIcon /> {salon.services.length} Services
                                            </span>
                                            {salon.services.length > 0 && (
                                                <span style={{ display: 'flex', alignItems: 'center', gap: 4, marginLeft: 'auto', color: 'var(--accent-primary)', fontWeight: 600 }}>
                                                    From ₹{Math.min(...salon.services.map((s: any) => s.price))}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
