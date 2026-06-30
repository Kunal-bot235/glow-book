'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useEffect, useState, useRef } from 'react';
import { api } from '@/lib/api';

// SVG Icons
const ScissorsIcon = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" />
        <line x1="20" y1="4" x2="8.12" y2="15.88" /><line x1="14.47" y1="14.48" x2="20" y2="20" />
        <line x1="8.12" y1="8.12" x2="12" y2="12" />
    </svg>
);
const BellIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
);
const MenuIcon = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
    </svg>
);
const XIcon = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
);

export default function Navbar() {
    const { user, logout } = useAuth();
    const pathname = usePathname();
    const [unread, setUnread] = useState(0);
    const [showNotifs, setShowNotifs] = useState(false);
    const [notifications, setNotifications] = useState<any[]>([]);
    const [mobileOpen, setMobileOpen] = useState(false);

    const desktopNotifRef = useRef<HTMLDivElement>(null);
    const mobileNotifRef = useRef<HTMLDivElement>(null);

    // Close mobile menu & notifications on route change
    useEffect(() => {
        setMobileOpen(false);
        setShowNotifs(false);
    }, [pathname]);

    // Handle click outside notifications dropdown
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            const target = event.target as Node;
            const clickedDesktop = desktopNotifRef.current?.contains(target);
            const clickedMobile = mobileNotifRef.current?.contains(target);
            if (!clickedDesktop && !clickedMobile) {
                setShowNotifs(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    useEffect(() => {
        if (!user) return;
        api.getNotifications()
            .then(data => {
                setUnread(data.unreadCount);
                setNotifications(data.notifications.slice(0, 8));
            })
            .catch(() => { });
    }, [user]);

    const markAllRead = async () => {
        await api.markAllRead();
        setUnread(0);
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    };

    const dismissNotif = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        try {
            await api.deleteNotification(id);
            const dismissed = notifications.find(n => n.id === id);
            if (dismissed && !dismissed.read) {
                setUnread(prev => Math.max(0, prev - 1));
            }
            setNotifications(prev => prev.filter(n => n.id !== id));
        } catch (err) {
            console.error('Failed to delete notification', err);
        }
    };

    const clearAll = async () => {
        try {
            await api.clearAllNotifications();
            setNotifications([]);
            setUnread(0);
        } catch (err) {
            console.error('Failed to clear notifications', err);
        }
    };

    if (!user) return null;

    return (
        <nav style={{
            position: 'sticky',
            top: 0,
            zIndex: 100,
            background: 'white',
            borderBottom: '1px solid var(--border-color)',
            padding: '0 20px',
            boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
        }}>
            <div style={{
                maxWidth: 1200,
                margin: '0 auto',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                height: 62,
            }}>
                {/* Logo */}
                <Link
                    href={user.role === 'ADMIN' ? '/admin' : user.role === 'CUSTOMER' ? '/salons' : '/dashboard'}
                    style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 9 }}
                >
                    <div style={{
                        width: 34, height: 34, background: 'var(--accent-primary)',
                        borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: 'white', flexShrink: 0,
                    }}>
                        <ScissorsIcon />
                    </div>
                    <span style={{
                        fontSize: '1.2rem',
                        fontWeight: 800,
                        color: 'var(--text-primary)',
                        letterSpacing: '-0.5px',
                    }}>
                        <span style={{ color: 'var(--accent-primary)' }}>K</span>ut
                    </span>
                </Link>

                {/* Desktop Right Section */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }} className="desktop-nav-bar">
                    {user.role === 'CUSTOMER' ? (
                        <>
                            <Link href="/salons" className="nav-link">Salons</Link>
                            <Link href="/bookings" className="nav-link">My Bookings</Link>
                        </>
                    ) : user.role === 'ADMIN' ? (
                        <Link href="/admin" className="nav-link">Admin Panel</Link>
                    ) : (
                        <Link href="/dashboard" className="nav-link">Dashboard</Link>
                    )}

                    {/* Notifications */}
                    <div style={{ position: 'relative' }} ref={desktopNotifRef}>
                        <button
                            onClick={() => setShowNotifs(v => !v)}
                            style={{
                                background: 'transparent',
                                border: '1.5px solid var(--border-color)',
                                color: 'var(--text-secondary)',
                                cursor: 'pointer',
                                padding: '6px 8px',
                                borderRadius: 8,
                                position: 'relative',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginLeft: 4,
                            }}
                        >
                            <BellIcon />
                            {unread > 0 && <span className="notification-dot" />}
                        </button>

                        {showNotifs && (
                            <div style={{
                                position: 'absolute',
                                right: 0, top: 44,
                                width: 'min(90vw, 320px)',
                                maxHeight: 400,
                                overflow: 'auto',
                                background: 'white',
                                border: '1px solid var(--border-color)',
                                borderRadius: 12,
                                boxShadow: 'var(--shadow-lg)',
                                zIndex: 200,
                            }}>
                                <div style={{
                                    padding: '12px 16px',
                                    borderBottom: '1px solid var(--border-color)',
                                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                    gap: 10
                                }}>
                                    <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>Notifications</span>
                                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                                        {unread > 0 && (
                                            <button onClick={markAllRead} style={{
                                                background: 'none', border: 'none',
                                                color: 'var(--accent-primary)', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600
                                            }}>
                                                Mark read
                                            </button>
                                        )}
                                        {notifications.length > 0 && (
                                            <button onClick={clearAll} style={{
                                                background: 'none', border: 'none',
                                                color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 500
                                            }}>
                                                Clear all
                                            </button>
                                        )}
                                    </div>
                                </div>
                                {notifications.length === 0 ? (
                                    <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                                        No notifications yet
                                    </div>
                                ) : (
                                    notifications.map(n => (
                                        <div key={n.id} style={{
                                            padding: '10px 16px',
                                            borderBottom: '1px solid var(--border-light)',
                                            background: n.read ? 'transparent' : 'var(--accent-light)',
                                            fontSize: '0.85rem',
                                            color: n.read ? 'var(--text-muted)' : 'var(--text-primary)',
                                            position: 'relative',
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'flex-start',
                                            gap: 8,
                                        }}>
                                            <div style={{ flex: 1 }}>
                                                <div>{n.message}</div>
                                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 3 }}>
                                                    {new Date(n.createdAt).toLocaleString()}
                                                </div>
                                            </div>
                                            <button
                                                onClick={(e) => dismissNotif(n.id, e)}
                                                style={{
                                                    background: 'transparent',
                                                    border: 'none',
                                                    color: 'var(--text-muted)',
                                                    cursor: 'pointer',
                                                    fontSize: '1rem',
                                                    padding: '0 4px',
                                                    lineHeight: 1,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                }}
                                            >
                                                ×
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}
                    </div>

                    <div style={{ width: 1, height: 22, background: 'var(--border-color)', margin: '0 8px' }} />

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                            {user.name}
                        </span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                            {user.role}
                        </span>
                    </div>

                    <button onClick={logout} style={{
                        background: 'transparent',
                        border: '1.5px solid var(--border-color)',
                        color: 'var(--text-secondary)',
                        padding: '6px 14px',
                        borderRadius: 8,
                        cursor: 'pointer',
                        fontSize: '0.82rem',
                        fontWeight: 500,
                        fontFamily: 'inherit',
                        transition: 'all 0.2s',
                    }}
                        onMouseEnter={e => { (e.target as HTMLElement).style.borderColor = 'var(--danger)'; (e.target as HTMLElement).style.color = 'var(--danger)'; }}
                        onMouseLeave={e => { (e.target as HTMLElement).style.borderColor = 'var(--border-color)'; (e.target as HTMLElement).style.color = 'var(--text-secondary)'; }}
                    >
                        Sign out
                    </button>
                </div>

                {/* Mobile Right Controls */}
                <div className="mobile-menu-btn-bar" style={{ display: 'none', alignItems: 'center', gap: 8 }}>
                    {/* Mobile Notifications */}
                    <div style={{ position: 'relative' }} ref={mobileNotifRef}>
                        <button
                            onClick={() => setShowNotifs(v => !v)}
                            style={{
                                background: 'transparent',
                                border: '1.5px solid var(--border-color)',
                                color: 'var(--text-secondary)',
                                cursor: 'pointer',
                                padding: '6px 8px',
                                borderRadius: 8,
                                position: 'relative',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            <BellIcon />
                            {unread > 0 && <span className="notification-dot" />}
                        </button>

                        {showNotifs && (
                            <div style={{
                                position: 'absolute',
                                right: 0, top: 44,
                                width: 'min(90vw, 320px)',
                                maxHeight: 400,
                                overflow: 'auto',
                                background: 'white',
                                border: '1px solid var(--border-color)',
                                borderRadius: 12,
                                boxShadow: 'var(--shadow-lg)',
                                zIndex: 200,
                            }}>
                                <div style={{
                                    padding: '12px 16px',
                                    borderBottom: '1px solid var(--border-color)',
                                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                    gap: 10
                                }}>
                                    <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>Notifications</span>
                                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                                        {unread > 0 && (
                                            <button onClick={markAllRead} style={{
                                                background: 'none', border: 'none',
                                                color: 'var(--accent-primary)', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600
                                            }}>
                                                Mark read
                                            </button>
                                        )}
                                        {notifications.length > 0 && (
                                            <button onClick={clearAll} style={{
                                                background: 'none', border: 'none',
                                                color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 500
                                            }}>
                                                Clear all
                                            </button>
                                        )}
                                    </div>
                                </div>
                                {notifications.length === 0 ? (
                                    <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                                        No notifications yet
                                    </div>
                                ) : (
                                    notifications.map(n => (
                                        <div key={n.id} style={{
                                            padding: '10px 16px',
                                            borderBottom: '1px solid var(--border-light)',
                                            background: n.read ? 'transparent' : 'var(--accent-light)',
                                            fontSize: '0.85rem',
                                            color: n.read ? 'var(--text-muted)' : 'var(--text-primary)',
                                            position: 'relative',
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'flex-start',
                                            gap: 8,
                                        }}>
                                            <div style={{ flex: 1 }}>
                                                <div>{n.message}</div>
                                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 3 }}>
                                                    {new Date(n.createdAt).toLocaleString()}
                                                </div>
                                            </div>
                                            <button
                                                onClick={(e) => dismissNotif(n.id, e)}
                                                style={{
                                                    background: 'transparent',
                                                    border: 'none',
                                                    color: 'var(--text-muted)',
                                                    cursor: 'pointer',
                                                    fontSize: '1rem',
                                                    padding: '0 4px',
                                                    lineHeight: 1,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                }}
                                            >
                                                ×
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}
                    </div>

                    {/* Hamburger Toggle */}
                    <button
                        onClick={() => setMobileOpen(v => !v)}
                        style={{
                            background: 'transparent',
                            border: '1.5px solid var(--border-color)',
                            color: 'var(--text-primary)',
                            cursor: 'pointer',
                            padding: 6,
                            borderRadius: 8,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        {mobileOpen ? <XIcon /> : <MenuIcon />}
                    </button>
                </div>
            </div>

            {/* Mobile Menu */}
            {mobileOpen && (
                <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    padding: '12px 16px 16px',
                    borderTop: '1px solid var(--border-color)',
                    background: 'white',
                }}>
                    {user.role === 'CUSTOMER' ? (
                        <>
                            <Link href="/salons" onClick={() => setMobileOpen(false)} style={{ color: 'var(--text-secondary)', textDecoration: 'none', padding: '10px 12px', fontWeight: 500, borderRadius: 8, fontSize: '0.95rem' }}>Salons</Link>
                            <Link href="/bookings" onClick={() => setMobileOpen(false)} style={{ color: 'var(--text-secondary)', textDecoration: 'none', padding: '10px 12px', fontWeight: 500, borderRadius: 8, fontSize: '0.95rem' }}>My Bookings</Link>
                        </>
                    ) : user.role === 'ADMIN' ? (
                        <Link href="/admin" onClick={() => setMobileOpen(false)} style={{ color: 'var(--text-secondary)', textDecoration: 'none', padding: '10px 12px', fontWeight: 500, borderRadius: 8, fontSize: '0.95rem' }}>Admin Panel</Link>
                    ) : (
                        <Link href="/dashboard" onClick={() => setMobileOpen(false)} style={{ color: 'var(--text-secondary)', textDecoration: 'none', padding: '10px 12px', fontWeight: 500, borderRadius: 8, fontSize: '0.95rem' }}>Dashboard</Link>
                    )}

                    <div style={{ marginTop: 8, paddingTop: 12, borderTop: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div>
                            <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>{user.name}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.4px' }}>{user.role}</div>
                        </div>
                        <button onClick={logout} style={{
                            background: 'transparent', border: '1.5px solid var(--danger)',
                            color: 'var(--danger)', padding: '8px 18px', borderRadius: 8,
                            cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, fontFamily: 'inherit',
                        }}>
                            Sign out
                        </button>
                    </div>
                </div>
            )}

            <style jsx>{`
                @media (max-width: 768px) {
                    .desktop-nav-bar { display: none !important; }
                    .mobile-menu-btn-bar { display: flex !important; }
                }
            `}</style>
        </nav>
    );
}