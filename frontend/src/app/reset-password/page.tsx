'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';

function ResetPasswordForm() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const token = searchParams.get('token');

    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    useEffect(() => {
        if (!token) {
            setError('Invalid reset link. No token provided.');
        }
    }, [token]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (newPassword.length < 6) {
            setError('Password must be at least 6 characters');
            return;
        }

        if (newPassword !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        setLoading(true);
        try {
            await api.resetPassword(token!, newPassword);
            setSuccess(true);
        } catch (err: any) {
            setError(err.message || 'Failed to reset password');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ minHeight: '100vh', display: 'flex', background: 'var(--bg-primary)' }}>
            {/* Left panel */}
            <div className="reset-hero-panel" style={{
                flex: 1,
                background: `linear-gradient(160deg, rgba(181,72,91,0.85) 0%, rgba(100,30,44,0.9) 100%), url('https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=900&auto=format&fit=crop') center/cover no-repeat`,
                display: 'flex', flexDirection: 'column', justifyContent: 'flex-end',
                padding: '48px', color: 'white',
            }}>
                <div style={{ maxWidth: 380 }}>
                    <div style={{ marginBottom: 16 }}>
                        <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                            <path d="m7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                    </div>
                    <h2 style={{ fontSize: '1.9rem', fontWeight: 800, lineHeight: 1.25, marginBottom: 12 }}>
                        Reset your password
                    </h2>
                    <p style={{ opacity: 0.85, lineHeight: 1.6 }}>
                        Choose a strong password to keep your GlowBook account secure.
                    </p>
                </div>
            </div>

            {/* Right panel — form */}
            <div style={{
                width: '100%', maxWidth: 480, display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                padding: 'clamp(24px, 5vw, 56px)', background: 'white',
            }}>
                <div style={{ width: '100%', maxWidth: 380 }}>
                    {/* Mobile branding */}
                    <div className="reset-mobile-branding" style={{ display: 'none' }}>
                        <div style={{
                            width: 48, height: 48, background: 'var(--accent-primary)',
                            borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center',
                            margin: '0 auto 20px', boxShadow: '0 4px 14px rgba(181,72,91,0.3)',
                        }}>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                <path d="m7 11V7a5 5 0 0 1 10 0v4" />
                            </svg>
                        </div>
                    </div>

                    {success ? (
                        /* Success State */
                        <div style={{ textAlign: 'center' }}>
                            <div style={{
                                width: 64, height: 64, borderRadius: '50%',
                                background: 'var(--success-light)', display: 'flex',
                                alignItems: 'center', justifyContent: 'center',
                                margin: '0 auto 20px',
                            }}>
                                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="20 6 9 17 4 12" />
                                </svg>
                            </div>
                            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 8 }}>
                                Password Reset!
                            </h1>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: 28, lineHeight: 1.5 }}>
                                Your password has been reset successfully. You can now sign in with your new password.
                            </p>
                            <Link
                                href="/login"
                                className="btn-primary"
                                style={{
                                    display: 'inline-block', padding: '13px 36px',
                                    fontSize: '1rem', textDecoration: 'none', borderRadius: 8,
                                }}
                            >
                                Go to Login
                            </Link>
                        </div>
                    ) : (
                        /* Reset Form */
                        <>
                            <h1 style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 6 }}>
                                Set new password
                            </h1>
                            <p style={{ color: 'var(--text-secondary)', marginBottom: 28, fontSize: '0.95rem' }}>
                                Your new password must be at least 6 characters long.
                            </p>

                            <form onSubmit={handleSubmit}>
                                {error && (
                                    <div style={{
                                        background: 'var(--danger-light)', border: '1px solid rgba(220,38,38,0.2)',
                                        borderRadius: 8, padding: '12px 14px', marginBottom: 16,
                                        color: 'var(--danger)', fontSize: '0.85rem', lineHeight: 1.5,
                                    }}>
                                        {error}
                                        {error.includes('expired') && (
                                            <div style={{ marginTop: 6 }}>
                                                <Link
                                                    href="/login"
                                                    style={{ color: 'var(--accent-primary)', fontWeight: 600, textDecoration: 'none' }}
                                                >
                                                    Go back and request a new link →
                                                </Link>
                                            </div>
                                        )}
                                    </div>
                                )}

                                <div style={{ marginBottom: 16, position: 'relative' }}>
                                    <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                                        New Password
                                    </label>
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        className="input-field"
                                        value={newPassword}
                                        onChange={e => setNewPassword(e.target.value)}
                                        placeholder="Min 6 characters"
                                        minLength={6}
                                        required
                                        disabled={!token}
                                        style={{ paddingRight: 40 }}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        style={{
                                            position: 'absolute', right: 12, bottom: 12,
                                            background: 'transparent', border: 'none',
                                            cursor: 'pointer', color: 'var(--text-muted)',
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

                                <div style={{ marginBottom: 24 }}>
                                    <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                                        Confirm New Password
                                    </label>
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        className="input-field"
                                        value={confirmPassword}
                                        onChange={e => setConfirmPassword(e.target.value)}
                                        placeholder="Re-enter your password"
                                        minLength={6}
                                        required
                                        disabled={!token}
                                    />
                                    {confirmPassword && newPassword !== confirmPassword && (
                                        <p style={{ marginTop: 6, fontSize: '0.8rem', color: 'var(--danger)' }}>
                                            Passwords do not match
                                        </p>
                                    )}
                                    {confirmPassword && newPassword === confirmPassword && (
                                        <p style={{ marginTop: 6, fontSize: '0.8rem', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: 4 }}>
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12" /></svg>
                                            Passwords match
                                        </p>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    className="btn-primary"
                                    disabled={loading || !token}
                                    style={{ width: '100%', padding: '13px 24px', fontSize: '1rem' }}
                                >
                                    {loading ? 'Resetting...' : 'Reset Password'}
                                </button>
                            </form>

                            <div style={{ textAlign: 'center', marginTop: 20 }}>
                                <Link href="/login" style={{ color: 'var(--text-muted)', fontSize: '0.87rem', textDecoration: 'none' }}>
                                    ← Back to Login
                                </Link>
                            </div>
                        </>
                    )}
                </div>
            </div>

            <style jsx>{`
                @media (max-width: 768px) {
                    .reset-hero-panel { display: none !important; }
                    .reset-mobile-branding { display: block !important; }
                }
            `}</style>
        </div>
    );
}

export default function ResetPasswordPage() {
    return (
        <Suspense fallback={
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)' }}>
                <div className="spinner" />
            </div>
        }>
            <ResetPasswordForm />
        </Suspense>
    );
}
