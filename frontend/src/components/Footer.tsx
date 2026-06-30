'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

// SVG Icons
const ScissorsIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/>
        <line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/>
        <line x1="8.12" y1="8.12" x2="12" y2="12"/>
    </svg>
);

export default function Footer() {
    const { user } = useAuth();
    const pathname = usePathname();

    // Hide footer on login and registration pages
    if (pathname === '/login' || pathname === '/register' || pathname === '/reset-password') {
        return null;
    }

    return (
        <footer style={{
            background: '#1C1917',
            color: '#F5F5F4',
            borderTop: '1px solid #2E2A27',
            padding: '56px 20px 28px',
            fontSize: '0.85rem',
        }}>
            <div className="container" style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 40,
                marginBottom: 48,
            }}>
                {/* Brand & Description */}
                <div>
                    <Link
                        href={!user ? '/login' : user.role === 'ADMIN' ? '/admin' : user.role === 'CUSTOMER' ? '/salons' : '/dashboard'}
                        style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 16 }}
                    >
                        <div style={{
                            width: 28, height: 28, background: 'var(--accent-primary)',
                            borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center',
                            color: 'white',
                        }}>
                            <ScissorsIcon />
                        </div>
                        <span style={{
                            fontSize: '1.1rem',
                            fontWeight: 800,
                            color: 'white',
                            letterSpacing: '-0.3px',
                        }}>
                            <span style={{ color: 'var(--accent-primary)' }}>K</span>ut
                        </span>
                    </Link>
                    <p style={{ color: '#A8A29E', lineHeight: 1.6, maxWidth: 280, fontSize: '0.82rem' }}>
                        Premium hyperlocal salon and beauty booking network. Book your perfect cut and look in just a few taps.
                    </p>
                </div>

                {/* Quick Links */}
                {user && (
                    <div>
                        <h4 style={{ color: 'white', fontWeight: 600, fontSize: '0.9rem', marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.6px' }}>
                            Quick Links
                        </h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {user.role === 'CUSTOMER' ? (
                                <>
                                    <Link href="/salons" style={{ color: '#A8A29E', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={e => e.currentTarget.style.color = 'white'} onMouseLeave={e => e.currentTarget.style.color = '#A8A29E'}>Browse Salons</Link>
                                    <Link href="/bookings" style={{ color: '#A8A29E', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={e => e.currentTarget.style.color = 'white'} onMouseLeave={e => e.currentTarget.style.color = '#A8A29E'}>My Appointments</Link>
                                </>
                            ) : user.role === 'ADMIN' ? (
                                <>
                                    <Link href="/admin" style={{ color: '#A8A29E', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={e => e.currentTarget.style.color = 'white'} onMouseLeave={e => e.currentTarget.style.color = '#A8A29E'}>Admin Control Panel</Link>
                                </>
                            ) : (
                                <>
                                    <Link href="/dashboard" style={{ color: '#A8A29E', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={e => e.currentTarget.style.color = 'white'} onMouseLeave={e => e.currentTarget.style.color = '#A8A29E'}>Staff Dashboard</Link>
                                </>
                            )}
                        </div>
                    </div>
                )}

                {/* Legal & Policy */}
                <div>
                    <h4 style={{ color: 'white', fontWeight: 600, fontSize: '0.9rem', marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.6px' }}>
                        Legal & Policies
                    </h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <a href="#" style={{ color: '#A8A29E', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={e => e.currentTarget.style.color = 'white'} onMouseLeave={e => e.currentTarget.style.color = '#A8A29E'}>Privacy Policy</a>
                        <a href="#" style={{ color: '#A8A29E', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={e => e.currentTarget.style.color = 'white'} onMouseLeave={e => e.currentTarget.style.color = '#A8A29E'}>Terms of Service</a>
                        <a href="#" style={{ color: '#A8A29E', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={e => e.currentTarget.style.color = 'white'} onMouseLeave={e => e.currentTarget.style.color = '#A8A29E'}>Refund Policy</a>
                        <a href="#" style={{ color: '#A8A29E', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={e => e.currentTarget.style.color = 'white'} onMouseLeave={e => e.currentTarget.style.color = '#A8A29E'}>Contact Support</a>
                    </div>
                </div>
            </div>

            {/* Bottom Footer Section */}
            <div className="container" style={{
                borderTop: '1px solid #2E2A27',
                paddingTop: 24,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 16,
                color: '#A8A29E',
                fontSize: '0.78rem',
            }}>
                <div>
                    &copy; {new Date().getFullYear()} Kut. All rights reserved.
                </div>
                <div style={{ display: 'flex', gap: 16 }}>
                    <span>Made for premium styling services.</span>
                </div>
            </div>
        </footer>
    );
}
