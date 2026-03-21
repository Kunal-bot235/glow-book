'use client';

import { use, useState } from 'react';
import { useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function RegisterPage() {
    const { register, user } = useAuth();
    const router = useRouter();
    const [form, setForm] = useState({ name: '', email: '', password: '', role: 'CUSTOMER', city: 'Mumbai', phone: '', salonName: '', salonAddress: '', otp: '', salonCode: '' });
    const [hasInvite, setHasInvite] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (user) {
            router.push(user.role === 'CUSTOMER' ? '/salons' : '/dashboard');
        }
    }, [user, router]);

    // Clear conflicting fields when toggling invite mode
    useEffect(() => {
        if (hasInvite) {
            setForm(f => ({ ...f, salonName: '', salonAddress: '' }));
        } else {
            setForm(f => ({ ...f, otp: '', salonCode: '' }));
        }
    }, [hasInvite]);



    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            // Scrub the payload to prevent sending conflicting fields to backend
            const payload = { ...form };
            if (payload.role === 'CUSTOMER') {
                payload.salonName = '';
                payload.salonAddress = '';
                payload.otp = '';
            } else if (payload.role === 'STYLIST') {
                if (hasInvite) {
                    payload.salonName = '';
                    payload.salonAddress = '';
                } else {
                    payload.otp = '';
                }
            }

            await register(payload);
            router.push(form.role === 'CUSTOMER' ? '/salons' : '/dashboard');
        } catch (err: any) {
            setError(err.message || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    const fetchLocation = () => {
        if (!navigator.geolocation) {
            alert('Geolocation is not supported by your browser');
            return;
        }

        navigator.geolocation.getCurrentPosition(async (pos) => {
            try {
                const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`);
                if (res.ok) {
                    const data = await res.json();
                    setForm(f => ({ ...f, salonAddress: data.display_name }));
                } else {
                    alert('Could not resolve address details. Please enter manually.');
                }
            } catch (err) {
                alert('Network error while fetching address. Please enter manually.');
            }
        }, () => {
            alert('Location access denied. Please enter address manually.');
        });
    };

    return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'min(20px, 5vw)' }}>
            <div className="glass-card fade-in" style={{ width: '100%', maxWidth: 440, padding: 'clamp(24px, 5vw, 40px)' }}>
                <div style={{ textAlign: 'center', marginBottom: 32 }}>
                    <span style={{ fontSize: 40 }}>✨</span>
                    <h1 className="gradient-text" style={{ fontSize: '2rem', fontWeight: 800, marginTop: 8 }}>
                        Join GlowBook
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', marginTop: 8, fontSize: '0.9rem' }}>
                        Create your account to get started
                    </p>
                </div>

                <form onSubmit={handleSubmit}>
                    {error && (
                        <div style={{
                            background: 'rgba(239, 68, 68, 0.1)',
                            border: '1px solid rgba(239, 68, 68, 0.3)',
                            borderRadius: 8,
                            padding: '10px 14px',
                            marginBottom: 16,
                            color: '#ef4444',
                            fontSize: '0.85rem',
                        }}>
                            {error}
                        </div>
                    )}

                    {/* Role Selection */}
                    <div style={{ marginBottom: 20 }}>
                        <label style={{ display: 'block', marginBottom: 8, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>I am a...</label>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 12 }}>
                            {(['CUSTOMER', 'STYLIST'] as const).map(role => (
                                <button
                                    key={role}
                                    type="button"
                                    onClick={() => {
                                        setForm(f => ({ ...f, role }));
                                        setHasInvite(false); // Reset invite toggle when switching roles
                                    }}
                                    style={{
                                        padding: '14px 16px',
                                        borderRadius: 'var(--radius)',
                                        border: form.role === role ? '2px solid var(--accent-primary)' : '1px solid var(--border-color)',
                                        background: form.role === role ? 'rgba(168, 85, 247, 0.1)' : 'transparent',
                                        color: form.role === role ? 'var(--accent-primary)' : 'var(--text-secondary)',
                                        cursor: 'pointer',
                                        fontWeight: 600,
                                        fontSize: '0.9rem',
                                        transition: 'all 0.2s',
                                    }}
                                >
                                    {role === 'CUSTOMER' ? '👤 Customer' : '💇 Stylist'}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div style={{ marginBottom: 16 }}>
                        <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Full Name</label>
                        <input
                            className="input-field"
                            value={form.name}
                            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                            placeholder="John Doe"
                            required
                        />
                    </div>

                    <div style={{ marginBottom: 16 }}>
                        <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Email</label>
                        <input
                            type="email"
                            className="input-field"
                            value={form.email}
                            onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                            placeholder="you@example.com"
                            required
                        />
                    </div>

                    <div style={{ marginBottom: 16 }}>
                        <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Password</label>
                        <input
                            type="password"
                            className="input-field"
                            value={form.password}
                            onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                            placeholder="Min 6 characters"
                            minLength={6}
                            required
                        />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 24 }}>
                        <div>
                            <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>City</label>
                            <select
                                className="select-field"
                                value={form.city}
                                onChange={e => setForm(f => ({ ...f, city: e.target.value }))}
                            >
                                <option value="Mumbai">Mumbai</option>
                                <option value="Delhi">Delhi</option>
                                <option value="Bangalore">Bangalore</option>
                                <option value="Chennai">Chennai</option>
                                <option value="Hyderabad">Hyderabad</option>
                            </select>
                        </div>
                        <div>
                            <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                Phone {form.role === 'STYLIST' && hasInvite ? '*' : '(optional)'}
                            </label>
                            <input
                                type="tel"
                                className="input-field"
                                value={form.phone}
                                onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                                placeholder="+91..."
                                required={form.role === 'STYLIST' && hasInvite}
                            />
                        </div>
                    </div>

                    {form.role === 'STYLIST' && (
                        <div style={{ marginBottom: 24, padding: 16, background: 'rgba(255, 255, 255, 0.05)', borderRadius: 12 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                                <input
                                    type="checkbox"
                                    id="hasInvite"
                                    checked={hasInvite}
                                    onChange={(e) => setHasInvite(e.target.checked)}
                                    style={{ width: 16, height: 16, accentColor: 'var(--accent-primary)' }}
                                />
                                <label htmlFor="hasInvite" style={{ fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer' }}>
                                    I have an invite code from a salon admin
                                </label>
                            </div>

                            {hasInvite ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                    <div>
                                        <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Saloon Join Code</label>
                                        <input
                                            className="input-field"
                                            value={form.salonCode}
                                            onChange={e => setForm(f => ({ ...f, salonCode: e.target.value }))}
                                            placeholder="Enter Salon Code"
                                            required
                                        />
                                    </div>
                                    <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem' }}>— OR —</div>
                                    <div>
                                        <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>6-Digit SMS Code</label>
                                        <input
                                            className="input-field"
                                            value={form.otp}
                                            onChange={e => setForm(f => ({ ...f, otp: e.target.value }))}
                                            placeholder="Enter SMS Invite Code"
                                            maxLength={6}
                                        />
                                        <p style={{ marginTop: 8, fontSize: '0.8rem', color: 'var(--text-muted)' }}>* If using SMS code, ensure phone number above matches.</p>
                                    </div>
                                </div>
                            ) : (
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 12 }}>
                                    <div>
                                        <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>New Salon Name</label>
                                        <input
                                            className="input-field"
                                            value={form.salonName}
                                            onChange={e => setForm(f => ({ ...f, salonName: e.target.value }))}
                                            placeholder="e.g. Glow Up"
                                            required={!hasInvite}
                                        />
                                    </div>
                                    <div style={{ position: 'relative' }}>
                                        <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Salon Address</label>
                                        <input
                                            className="input-field"
                                            value={form.salonAddress}
                                            onChange={e => setForm(f => ({ ...f, salonAddress: e.target.value }))}
                                            placeholder="e.g. 123 Main St"
                                            required={!hasInvite}
                                            style={{ paddingRight: 40 }}
                                        />
                                        <button
                                            type="button"
                                            onClick={fetchLocation}
                                            title="Detect Location"
                                            style={{
                                                position: 'absolute', right: 10, top: 32, background: 'transparent',
                                                border: 'none', fontSize: '1.2rem', cursor: 'pointer', padding: 4
                                            }}
                                        >
                                            📍
                                        </button>
                                    </div>
                                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>* You will be the Salon Admin for this new salon.</p>
                                </div>
                            )}
                        </div>
                    )}

                    <button type="submit" className="btn-primary" disabled={loading} style={{ width: '100%' }}>
                        {loading ? 'Creating Account...' : 'Create Account'}
                    </button>
                </form>

                <div style={{ textAlign: 'center', marginTop: 24 }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                        Already have an account?{' '}
                        <Link href="/login" style={{ color: 'var(--accent-primary)', textDecoration: 'none' }}>Sign In</Link>
                    </span>
                </div>
            </div>
        </div>
    );
}


