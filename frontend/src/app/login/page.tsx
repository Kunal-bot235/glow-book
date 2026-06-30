'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';

const ScissorsLogo = () => (
    <div style={{
        width: 52, height: 52, background: 'var(--accent-primary)',
        borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center',
        margin: '0 auto 16px', boxShadow: '0 4px 14px rgba(181,72,91,0.3)',
    }}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" />
            <line x1="20" y1="4" x2="8.12" y2="15.88" /><line x1="14.47" y1="14.48" x2="20" y2="20" />
            <line x1="8.12" y1="8.12" x2="12" y2="12" />
        </svg>
    </div>
);

export default function LoginPage() {
    const { login, user } = useAuth();
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    // Forgot password modal state
    const [showForgotModal, setShowForgotModal] = useState(false);
    const [forgotEmail, setForgotEmail] = useState('');
    const [forgotLoading, setForgotLoading] = useState(false);
    const [forgotMessage, setForgotMessage] = useState('');
    const [forgotError, setForgotError] = useState('');
    const [shouldRegister, setShouldRegister] = useState(false);

    useEffect(() => {
        if (user) {
            router.push(user.role === 'CUSTOMER' ? '/salons' : '/dashboard');
        }
    }, [user, router]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await login(email, password);
            router.push('/');
        } catch (err: any) {
            setError(err.message || 'Login failed');
        } finally {
            setLoading(false);
        }
    };

    const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    const handleForgotPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setForgotError('');
        setForgotMessage('');
        setShouldRegister(false);

        if (!forgotEmail.trim()) {
            setForgotError('Please enter your email address');
            return;
        }

        if (!isValidEmail(forgotEmail)) {
            setForgotError('Please enter a valid email address');
            return;
        }

        setForgotLoading(true);
        try {
            const res = await api.forgotPassword(forgotEmail);
            setForgotMessage(res.message);
        } catch (err: any) {
            if (err.message?.includes('register') || err.message?.includes('No account')) {
                setShouldRegister(true);
                setForgotError(err.message);
            } else {
                setForgotError(err.message || 'Something went wrong. Please try again.');
            }
        } finally {
            setForgotLoading(false);
        }
    };

    const openForgotModal = () => {
        setShowForgotModal(true);
        setForgotEmail(email); // Pre-fill with login email if entered
        setForgotError('');
        setForgotMessage('');
        setShouldRegister(false);
    };

    return (
        <div style={{ minHeight: '100vh', display: 'flex', background: 'var(--bg-primary)' }}>
            {/* Left panel — salon image */}
            <div className="login-hero-panel" style={{
                flex: 1,
                background: `linear-gradient(160deg, rgba(181,72,91,0.85) 0%, rgba(100,30,44,0.9) 100%), url('https://images.unsplash.com/photo-1600948836101-f9ffda59d250?w=900&auto=format&fit=crop') center/cover no-repeat`,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                padding: '48px',
                color: 'white',
            }}>
                <div style={{ maxWidth: 420 }}>
                    <div style={{ marginBottom: 16 }}>
                        <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" />
                            <line x1="20" y1="4" x2="8.12" y2="15.88" /><line x1="14.47" y1="14.48" x2="20" y2="20" />
                            <line x1="8.12" y1="8.12" x2="12" y2="12" />
                        </svg>
                    </div>
                    <h2 style={{ fontSize: '2rem', fontWeight: 800, lineHeight: 1.2, marginBottom: 12 }}>
                        Book your perfect salon experience
                    </h2>
                    <p style={{ fontSize: '1rem', opacity: 0.85, lineHeight: 1.6 }}>
                        Discover top salons and parlours near you. Book in seconds, look your best.
                    </p>
                    <div style={{ display: 'flex', gap: 20, marginTop: 32, flexWrap: 'wrap' }}>
                        {[['500+', 'Salons'], ['50K+', 'Bookings'], ['4.8', 'Avg Rating']].map(([val, lbl]) => (
                            <div key={lbl}>
                                <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{val}</div>
                                <div style={{ fontSize: '0.8rem', opacity: 0.75 }}>{lbl}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Right panel — login form */}
            <div style={{
                width: '100%',
                maxWidth: 480,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 'clamp(24px, 5vw, 56px)',
                background: 'white',
            }}>
                <div style={{ width: '100%', maxWidth: 380 }}>
                    <div className="login-hero-hide">
                        <ScissorsLogo />
                    </div>
                    <div style={{ display: 'none' }} className="login-branding-show">
                        <div style={{ marginBottom: 8 }}>
                            <span style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                                <span style={{ color: 'var(--accent-primary)' }}>K</span>ut
                            </span>
                        </div>
                    </div>

                    <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 6 }}>
                        Welcome back
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: 28, fontSize: '0.95rem' }}>
                        Sign in to your Kut account
                    </p>

                    <form onSubmit={handleSubmit}>
                        {error && (
                            <div style={{
                                background: 'var(--danger-light)', border: '1px solid rgba(220,38,38,0.2)',
                                borderRadius: 8, padding: '10px 14px', marginBottom: 16,
                                color: 'var(--danger)', fontSize: '0.85rem',
                            }}>
                                {error}
                            </div>
                        )}

                        <div style={{ marginBottom: 16 }}>
                            <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                                Email address
                            </label>
                            <input
                                type="email"
                                className="input-field"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                required
                            />
                        </div>

                        <div style={{ marginBottom: 8, position: 'relative' }}>
                            <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                                Password
                            </label>
                            <input
                                type={showPassword ? "text" : "password"}
                                className="input-field"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                placeholder="Enter your password"
                                required
                                style={{ paddingRight: 40 }}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                style={{
                                    position: 'absolute',
                                    right: 12,
                                    bottom: 12,
                                    background: 'transparent',
                                    border: 'none',
                                    cursor: 'pointer',
                                    color: 'var(--text-muted)'
                                }}
                            >
                                {showPassword ? (
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                                        <line x1="1" y1="1" x2="23" y2="23"></line>
                                    </svg>
                                ) : (
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                                        <circle cx="12" cy="12" r="3"></circle>
                                    </svg>
                                )}
                            </button>
                        </div>

                        {/* Forgot Password Link */}
                        <div style={{ textAlign: 'right', marginBottom: 20 }}>
                            <button
                                type="button"
                                onClick={openForgotModal}
                                style={{
                                    background: 'none', border: 'none', cursor: 'pointer',
                                    color: 'var(--accent-primary)', fontSize: '0.84rem', fontWeight: 600,
                                    fontFamily: 'inherit', padding: 0,
                                    transition: 'opacity 0.2s',
                                }}
                                onMouseEnter={e => (e.currentTarget.style.opacity = '0.8')}
                                onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
                            >
                                Forgot Password?
                            </button>
                        </div>

                        <button type="submit" className="btn-primary" disabled={loading} style={{ width: '100%', padding: '13px 24px', fontSize: '1rem' }}>
                            {loading ? 'Signing in...' : 'Sign In'}
                        </button>
                    </form>

                    <div style={{ textAlign: 'center', marginTop: 20 }}>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.87rem' }}>
                            Don&apos;t have an account?{' '}
                            <Link href="/register" style={{ color: 'var(--accent-primary)', textDecoration: 'none', fontWeight: 600 }}>Create account</Link>
                        </span>
                    </div>

                    <div style={{
                        marginTop: 28, padding: '14px 16px',
                        background: 'var(--bg-secondary)', borderRadius: 10,
                        border: '1px solid var(--border-color)',
                    }}>
                        <p style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Demo Accounts</p>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                            <div>Customer: <code style={{ background: 'white', padding: '1px 6px', borderRadius: 4, border: '1px solid var(--border-color)' }}>priya@example.com</code></div>
                            <div>Stylist: <code style={{ background: 'white', padding: '1px 6px', borderRadius: 4, border: '1px solid var(--border-color)' }}>vikram@example.com</code></div>
                            <div>Admin: <code style={{ background: 'white', padding: '1px 6px', borderRadius: 4, border: '1px solid var(--border-color)' }}>admin@kut.in</code></div>
                            <div>Password: <code style={{ background: 'white', padding: '1px 6px', borderRadius: 4, border: '1px solid var(--border-color)' }}>password123</code> (admin123 for Admin)</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Forgot Password Modal */}
            {showForgotModal && (
                <div style={{
                    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    zIndex: 1000, backdropFilter: 'blur(4px)',
                    animation: 'fadeIn 0.2s ease',
                }} onClick={() => setShowForgotModal(false)}>
                    <div
                        style={{
                            background: 'white', borderRadius: 16, padding: '32px 28px',
                            width: '100%', maxWidth: 420, margin: '0 16px',
                            boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
                            animation: 'fadeIn 0.3s ease',
                        }}
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Modal Header */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
                            <div>
                                <div style={{
                                    width: 44, height: 44, borderRadius: 12,
                                    background: 'var(--accent-light)', display: 'flex',
                                    alignItems: 'center', justifyContent: 'center', marginBottom: 14,
                                }}>
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                        <path d="m7 11V7a5 5 0 0 1 10 0v4" />
                                    </svg>
                                </div>
                                <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
                                    Forgot Password?
                                </h3>
                                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                                    Enter your email and we&apos;ll send you a reset link.
                                </p>
                            </div>
                            <button
                                onClick={() => setShowForgotModal(false)}
                                style={{
                                    background: 'var(--bg-secondary)', border: 'none', width: 32, height: 32,
                                    borderRadius: 8, cursor: 'pointer', display: 'flex',
                                    alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)',
                                    flexShrink: 0, marginLeft: 12,
                                }}
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                                    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                                </svg>
                            </button>
                        </div>

                        <form onSubmit={handleForgotPassword}>
                            {/* Success message */}
                            {forgotMessage && (
                                <div style={{
                                    background: 'var(--success-light)', border: '1px solid rgba(22,163,74,0.2)',
                                    borderRadius: 8, padding: '12px 14px', marginBottom: 16,
                                    color: 'var(--success)', fontSize: '0.85rem', lineHeight: 1.5,
                                    display: 'flex', alignItems: 'flex-start', gap: 8,
                                }}>
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 1 }}>
                                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                                        <polyline points="22 4 12 14.01 9 11.01" />
                                    </svg>
                                    <span>{forgotMessage}</span>
                                </div>
                            )}

                            {/* Error message */}
                            {forgotError && (
                                <div style={{
                                    background: shouldRegister ? 'var(--info-light)' : 'var(--danger-light)',
                                    border: `1px solid ${shouldRegister ? 'rgba(37,99,235,0.2)' : 'rgba(220,38,38,0.2)'}`,
                                    borderRadius: 8, padding: '12px 14px', marginBottom: 16,
                                    color: shouldRegister ? 'var(--info)' : 'var(--danger)',
                                    fontSize: '0.85rem', lineHeight: 1.5,
                                }}>
                                    <div>{forgotError}</div>
                                    {shouldRegister && (
                                        <Link
                                            href="/register"
                                            style={{
                                                display: 'inline-block', marginTop: 8,
                                                color: 'var(--accent-primary)', fontWeight: 600,
                                                fontSize: '0.88rem', textDecoration: 'none',
                                            }}
                                        >
                                            Create an account →
                                        </Link>
                                    )}
                                </div>
                            )}

                            {!forgotMessage && (
                                <>
                                    <div style={{ marginBottom: 18 }}>
                                        <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                                            Email address
                                        </label>
                                        <input
                                            type="email"
                                            className="input-field"
                                            value={forgotEmail}
                                            onChange={e => { setForgotEmail(e.target.value); setForgotError(''); setShouldRegister(false); }}
                                            placeholder="you@example.com"
                                            autoFocus
                                            required
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        className="btn-primary"
                                        disabled={forgotLoading}
                                        style={{ width: '100%', padding: '12px 24px', fontSize: '0.95rem' }}
                                    >
                                        {forgotLoading ? (
                                            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                                                <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />
                                                Sending...
                                            </span>
                                        ) : 'Send Reset Link'}
                                    </button>
                                </>
                            )}

                            {forgotMessage && (
                                <button
                                    type="button"
                                    onClick={() => setShowForgotModal(false)}
                                    className="btn-primary"
                                    style={{ width: '100%', padding: '12px 24px', fontSize: '0.95rem' }}
                                >
                                    Back to Login
                                </button>
                            )}
                        </form>
                    </div>
                </div>
            )}

            <style jsx>{`
                @media (max-width: 768px) {
                    .login-hero-panel { display: none !important; }
                    .login-hero-hide { display: block !important; }
                    .login-branding-show { display: block !important; }
                }
                @media (min-width: 769px) {
                    .login-hero-hide { display: none !important; }
                }
            `}</style>
        </div>
    );
}
