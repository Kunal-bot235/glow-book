'use client';

import { useState } from 'react';
import { useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const MapPinIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
    </svg>
);

const BankIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="1" y="5" width="22" height="14" rx="2" /><line x1="1" y1="10" x2="23" y2="10" />
    </svg>
);

export default function RegisterPage() {
    const { register, user } = useAuth();
    const router = useRouter();
    const [form, setForm] = useState({
        name: '', email: '', password: '', role: 'CUSTOMER', city: 'Mumbai',
        phone: '', salonName: '', salonAddress: '', otp: '', salonCode: '',
        forMen: true, forWomen: true, forKids: false,
        // Bank details
        bankAccountHolder: '', bankAccountNumber: '', bankAccountNumberConfirm: '',
        bankIfsc: '', bankName: '',
    });
    const [hasInvite, setHasInvite] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (user) { router.push(user.role === 'CUSTOMER' ? '/salons' : '/dashboard'); }
    }, [user, router]);

    useEffect(() => {
        if (hasInvite) { setForm(f => ({ ...f, salonName: '', salonAddress: '' })); }
        else { setForm(f => ({ ...f, otp: '', salonCode: '' })); }
    }, [hasInvite]);

    const isValidIFSC = (ifsc: string) => /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc.toUpperCase());
    const isCreatingNewSalon = form.role === 'STYLIST' && !hasInvite;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        // Validate bank details for new salon creation
        if (isCreatingNewSalon) {
            if (!form.bankAccountHolder.trim()) {
                setError('Account holder name is required'); return;
            }
            if (!form.bankAccountNumber.trim()) {
                setError('Account number is required'); return;
            }
            if (form.bankAccountNumber !== form.bankAccountNumberConfirm) {
                setError('Account numbers do not match'); return;
            }
            if (!form.bankIfsc.trim()) {
                setError('IFSC code is required'); return;
            }
            if (!isValidIFSC(form.bankIfsc)) {
                setError('Invalid IFSC code. Expected format: 4 letters + 0 + 6 alphanumeric (e.g., SBIN0001234)'); return;
            }
            if (!form.bankName.trim()) {
                setError('Bank name is required'); return;
            }
        }

        setLoading(true);
        try {
            const payload: any = { ...form };
            // Remove confirm field
            delete payload.bankAccountNumberConfirm;

            if (payload.role === 'CUSTOMER') {
                payload.salonName = ''; payload.salonAddress = ''; payload.otp = '';
                delete payload.bankAccountHolder; delete payload.bankAccountNumber;
                delete payload.bankIfsc; delete payload.bankName;
            }
            else if (payload.role === 'STYLIST') {
                if (hasInvite) {
                    payload.salonName = ''; payload.salonAddress = '';
                    // No bank details for invite-joined stylists
                    delete payload.bankAccountHolder; delete payload.bankAccountNumber;
                    delete payload.bankIfsc; delete payload.bankName;
                }
                else { payload.otp = ''; }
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
        if (!navigator.geolocation) { alert('Geolocation is not supported by your browser'); return; }
        navigator.geolocation.getCurrentPosition(async (pos) => {
            try {
                const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`);
                if (res.ok) { const data = await res.json(); setForm(f => ({ ...f, salonAddress: data.display_name })); }
                else { alert('Could not resolve address. Please enter manually.'); }
            } catch { alert('Network error. Please enter manually.'); }
        }, () => { alert('Location access denied. Please enter manually.'); });
    };

    return (
        <div style={{ minHeight: '100vh', display: 'flex', background: 'var(--bg-primary)' }}>
            {/* Left image panel */}
            <div className="reg-hero-panel" style={{
                flex: 1,
                background: `linear-gradient(160deg, rgba(181,72,91,0.85) 0%, rgba(100,30,44,0.9) 100%), url('https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=900&auto=format&fit=crop') center/cover no-repeat`,
                display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: '48px', color: 'white',
            }}>
                <div style={{ maxWidth: 380 }}>
                    <h2 style={{ fontSize: '1.9rem', fontWeight: 800, lineHeight: 1.25, marginBottom: 12 }}>
                        Join India&apos;s fastest growing salon network
                    </h2>
                    <p style={{ opacity: 0.85, lineHeight: 1.6 }}>
                        Whether you&apos;re a customer or a salon owner, GlowBook makes beauty effortless.
                    </p>
                </div>
            </div>

            {/* Right form panel */}
            <div style={{
                width: '100%', maxWidth: 520, display: 'flex',
                alignItems: 'flex-start', justifyContent: 'center',
                padding: 'clamp(24px,5vw,48px)', background: 'white', overflowY: 'auto',
            }}>
                <div style={{ width: '100%', maxWidth: 420, paddingTop: 24, paddingBottom: 24 }}>
                    <h1 style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 4 }}>
                        Create your account
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: 28, fontSize: '0.95rem' }}>
                        Get started with GlowBook today
                    </p>

                    <form onSubmit={handleSubmit}>
                        {error && (
                            <div style={{
                                background: 'var(--danger-light)', border: '1px solid rgba(220,38,38,0.2)',
                                borderRadius: 8, padding: '10px 14px', marginBottom: 16,
                                color: 'var(--danger)', fontSize: '0.85rem',
                            }}>{error}</div>
                        )}

                        {/* Role Selection */}
                        <div style={{ marginBottom: 20 }}>
                            <label style={{ display: 'block', marginBottom: 8, fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>I am a...</label>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                                {(['CUSTOMER', 'STYLIST'] as const).map(role => (
                                    <button
                                        key={role}
                                        type="button"
                                        onClick={() => { setForm(f => ({ ...f, role })); setHasInvite(false); }}
                                        style={{
                                            padding: '13px 16px', borderRadius: 10,
                                            border: form.role === role ? '2px solid var(--accent-primary)' : '1.5px solid var(--border-color)',
                                            background: form.role === role ? 'var(--accent-light)' : 'white',
                                            color: form.role === role ? 'var(--accent-primary)' : 'var(--text-secondary)',
                                            cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem',
                                            transition: 'all 0.2s', fontFamily: 'inherit',
                                        }}
                                    >
                                        {role === 'CUSTOMER' ? 'Customer' : 'Salon / Stylist'}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div style={{ marginBottom: 14 }}>
                            <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Full Name</label>
                            <input className="input-field" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="John Doe" required />
                        </div>
                        <div style={{ marginBottom: 14 }}>
                            <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Email</label>
                            <input type="email" className="input-field" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="you@example.com" required />
                        </div>
                        <div style={{ marginBottom: 14, position: 'relative' }}>
                            <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Password</label>
                            <input type={showPassword ? "text" : "password"} className="input-field" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} placeholder="Min 6 characters" minLength={6} required style={{ paddingRight: 40 }} />
                            <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: 12, bottom: 12, background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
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

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>City</label>
                                <select className="select-field" value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))}>
                                    <option value="Mumbai">Mumbai</option>
                                    <option value="Delhi">Delhi</option>
                                    <option value="Bangalore">Bangalore</option>
                                    <option value="Chennai">Chennai</option>
                                    <option value="Hyderabad">Hyderabad</option>
                                </select>
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                                    Phone {form.role === 'STYLIST' && hasInvite ? '*' : '(optional)'}
                                </label>
                                <input type="tel" className="input-field" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+91..." required={form.role === 'STYLIST' && hasInvite} />
                            </div>
                        </div>

                        {form.role === 'STYLIST' && (
                            <div style={{ marginBottom: 20, padding: 16, background: 'var(--bg-secondary)', borderRadius: 12, border: '1px solid var(--border-color)' }}>
                                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', marginBottom: hasInvite ? 16 : 0 }}>
                                    <input
                                        type="checkbox" id="hasInvite" checked={hasInvite}
                                        onChange={e => setHasInvite(e.target.checked)}
                                        style={{ width: 16, height: 16, accentColor: 'var(--accent-primary)' }}
                                    />
                                    <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                                        I have an invite code from a salon
                                    </span>
                                </label>

                                {hasInvite ? (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                                        <div>
                                            <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Salon Join Code</label>
                                            <input className="input-field" value={form.salonCode} onChange={e => setForm(f => ({ ...f, salonCode: e.target.value }))} placeholder="Enter Salon Code" required />
                                        </div>
                                        <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem' }}>—  —</div>
                                        <div>
                                            <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Re-Enter Salon Join Code</label>
                                            <input className="input-field" value={form.otp} onChange={e => setForm(f => ({ ...f, otp: e.target.value }))} placeholder="Re-Enter Salon Code" maxLength={6} />
                                            <p style={{ marginTop: 6, fontSize: '0.78rem', color: 'var(--text-muted)' }}>* Phone number above must match if using SMS code.</p>
                                        </div>
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                                        <div>
                                            <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>New Salon Name</label>
                                            <input className="input-field" value={form.salonName} onChange={e => setForm(f => ({ ...f, salonName: e.target.value }))} placeholder="e.g. Glow Up Salon" required={!hasInvite} />
                                        </div>
                                        <div style={{ position: 'relative' }}>
                                            <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Salon Address</label>
                                            <input className="input-field" value={form.salonAddress} onChange={e => setForm(f => ({ ...f, salonAddress: e.target.value }))} placeholder="e.g. 123 MG Road, Bangalore" required={!hasInvite} style={{ paddingRight: 42 }} />
                                            <button type="button" onClick={fetchLocation} title="Detect my location" style={{
                                                position: 'absolute', right: 10, top: 34, background: 'transparent',
                                                border: 'none', cursor: 'pointer', padding: 4, color: 'var(--accent-primary)',
                                                display: 'flex', alignItems: 'center',
                                            }}>
                                                <MapPinIcon />
                                            </button>
                                        </div>
                                        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>* You will be the Salon Admin for this new salon.</p>

                                        {/* Category Selection */}
                                        <div>
                                            <label style={{ display: 'block', marginBottom: 8, fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Salon Categories</label>
                                            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                                                {([{ key: 'forMen', label: 'Men' }, { key: 'forWomen', label: 'Women' }, { key: 'forKids', label: 'Kids' }] as const).map(cat => (
                                                    <label key={cat.key} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-primary)' }}>
                                                        <input
                                                            type="checkbox"
                                                            checked={(form as any)[cat.key]}
                                                            onChange={e => setForm(f => ({ ...f, [cat.key]: e.target.checked }))}
                                                            style={{ width: 16, height: 16, accentColor: 'var(--accent-primary)' }}
                                                        />
                                                        {cat.label}
                                                    </label>
                                                ))}
                                            </div>
                                            <p style={{ marginTop: 6, fontSize: '0.78rem', color: 'var(--text-muted)' }}>Select which categories your salon serves.</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Bank Details Section - Only shown when creating a new salon */}
                        {isCreatingNewSalon && (
                            <div style={{
                                marginBottom: 20, padding: 16,
                                background: 'linear-gradient(135deg, #FEFCE8 0%, #FFF7ED 100%)',
                                borderRadius: 12, border: '1px solid #FDE68A',
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                                    <div style={{
                                        width: 36, height: 36, borderRadius: 10,
                                        background: 'white', display: 'flex',
                                        alignItems: 'center', justifyContent: 'center',
                                        border: '1px solid #FDE68A',
                                        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                                    }}>
                                        <BankIcon />
                                    </div>
                                    <div>
                                        <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                                            Bank Account Details
                                        </h4>
                                        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>
                                            Required for receiving payments (₹10 platform fee per booking)
                                        </p>
                                    </div>
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                                    <div>
                                        <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                                            Account Holder Name *
                                        </label>
                                        <input
                                            className="input-field"
                                            value={form.bankAccountHolder}
                                            onChange={e => setForm(f => ({ ...f, bankAccountHolder: e.target.value }))}
                                            placeholder="As per bank records"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                                            Account Number *
                                        </label>
                                        <input
                                            type="password"
                                            className="input-field"
                                            value={form.bankAccountNumber}
                                            onChange={e => setForm(f => ({ ...f, bankAccountNumber: e.target.value }))}
                                            placeholder="Enter account number"
                                            required
                                            autoComplete="off"
                                        />
                                    </div>

                                    <div>
                                        <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                                            Confirm Account Number *
                                        </label>
                                        <input
                                            className="input-field"
                                            value={form.bankAccountNumberConfirm}
                                            onChange={e => setForm(f => ({ ...f, bankAccountNumberConfirm: e.target.value }))}
                                            placeholder="Re-enter account number"
                                            required
                                            autoComplete="off"
                                        />
                                        {form.bankAccountNumberConfirm && form.bankAccountNumber !== form.bankAccountNumberConfirm && (
                                            <p style={{ marginTop: 5, fontSize: '0.8rem', color: 'var(--danger)' }}>
                                                Account numbers do not match
                                            </p>
                                        )}
                                        {form.bankAccountNumberConfirm && form.bankAccountNumber === form.bankAccountNumberConfirm && (
                                            <p style={{ marginTop: 5, fontSize: '0.8rem', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: 4 }}>
                                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12" /></svg>
                                                Account numbers match
                                            </p>
                                        )}
                                    </div>

                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                                        <div>
                                            <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                                                IFSC Code *
                                            </label>
                                            <input
                                                className="input-field"
                                                value={form.bankIfsc}
                                                onChange={e => setForm(f => ({ ...f, bankIfsc: e.target.value.toUpperCase() }))}
                                                placeholder="e.g. SBIN0001234"
                                                maxLength={11}
                                                required
                                                style={{ textTransform: 'uppercase' }}
                                            />
                                            {form.bankIfsc && !isValidIFSC(form.bankIfsc) && form.bankIfsc.length >= 4 && (
                                                <p style={{ marginTop: 5, fontSize: '0.76rem', color: 'var(--warning)' }}>
                                                    Format: 4 letters + 0 + 6 chars
                                                </p>
                                            )}
                                            {form.bankIfsc && isValidIFSC(form.bankIfsc) && (
                                                <p style={{ marginTop: 5, fontSize: '0.76rem', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: 3 }}>
                                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12" /></svg>
                                                    Valid IFSC
                                                </p>
                                            )}
                                        </div>
                                        <div>
                                            <label style={{ display: 'block', marginBottom: 6, fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-secondary)' }}>
                                                Bank Name *
                                            </label>
                                            <input
                                                className="input-field"
                                                value={form.bankName}
                                                onChange={e => setForm(f => ({ ...f, bankName: e.target.value }))}
                                                placeholder="e.g. State Bank"
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div style={{
                                        padding: '10px 12px', background: 'white', borderRadius: 8,
                                        border: '1px solid #FDE68A', fontSize: '0.78rem', color: 'var(--text-muted)',
                                        lineHeight: 1.5, display: 'flex', alignItems: 'flex-start', gap: 6,
                                    }}>
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" strokeWidth="2" strokeLinecap="round" style={{ flexShrink: 0, marginTop: 1 }}>
                                            <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
                                            <line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                                        </svg>
                                        <span>A flat <strong>₹10 platform fee</strong> will be deducted per booking. The remaining amount will be credited to this account.</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        <button type="submit" className="btn-primary" disabled={loading} style={{ width: '100%', padding: '13px 24px', fontSize: '1rem' }}>
                            {loading ? 'Creating Account...' : 'Create Account'}
                        </button>
                    </form>

                    <div style={{ textAlign: 'center', marginTop: 20 }}>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.87rem' }}>
                            Already have an account?{' '}
                            <Link href="/login" style={{ color: 'var(--accent-primary)', textDecoration: 'none', fontWeight: 600 }}>Sign In</Link>
                        </span>
                    </div>
                </div>
            </div>

            <style jsx>{`
                @media (max-width: 768px) { .reg-hero-panel { display: none !important; } }
            `}</style>
        </div>
    );
}
