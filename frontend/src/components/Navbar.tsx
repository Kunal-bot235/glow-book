// 'use client';

// import Link from 'next/link';
// import { useAuth } from '@/context/AuthContext';
// import { useEffect, useState } from 'react';
// import { api } from '@/lib/api';

// export default function Navbar() {
//     const { user, logout } = useAuth();
//     const [unread, setUnread] = useState(0);
//     const [showNotifs, setShowNotifs] = useState(false);
//     const [notifications, setNotifications] = useState<any[]>([]);

//     useEffect(() => {
//         if (!user) return;
//         api.getNotifications().then(data => {
//             setUnread(data.unreadCount);
//             setNotifications(data.notifications.slice(0, 8));
//         }).catch(() => { });
//     }, [user]);

//     const markAllRead = async () => {
//         await api.markAllRead();
//         setUnread(0);
//         setNotifications(prev => prev.map(n => ({ ...n, read: true })));
//     };

//     if (!user) return null;

//     return (
//         <nav style={{
//             position: 'sticky',
//             top: 0,
//             zIndex: 100,
//             background: 'rgba(15, 13, 26, 0.85)',
//             backdropFilter: 'blur(20px)',
//             borderBottom: '1px solid var(--border-color)',
//             padding: '0 20px',
//         }}>
//             <div style={{
//                 maxWidth: 1200,
//                 margin: '0 auto',
//                 display: 'flex',
//                 alignItems: 'center',
//                 justifyContent: 'space-between',
//                 height: 64,
//             }}>
//                 <Link href={user.role === 'CUSTOMER' ? '/salons' : '/dashboard'} style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}>
//                     <span style={{ fontSize: 24 }}>✨</span>
//                     <span className="gradient-text" style={{ fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.5px' }}>
//                         GlowBook
//                     </span>
//                 </Link>

//                 <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
//                     {user.role === 'CUSTOMER' ? (
//                         <>
//                             <Link href="/salons" style={{ color: 'var(--text-secondary)', textDecoration: 'none', padding: '8px 16px', borderRadius: 8, fontSize: '0.9rem', transition: 'color 0.2s' }}>
//                                 Salons
//                             </Link>
//                             <Link href="/bookings" style={{ color: 'var(--text-secondary)', textDecoration: 'none', padding: '8px 16px', borderRadius: 8, fontSize: '0.9rem' }}>
//                                 My Bookings
//                             </Link>
//                         </>
//                     ) : (
//                         <Link href="/dashboard" style={{ color: 'var(--text-secondary)', textDecoration: 'none', padding: '8px 16px', borderRadius: 8, fontSize: '0.9rem' }}>
//                             Dashboard
//                         </Link>
//                     )}

//                     {/* Notifications */}
//                     <div style={{ position: 'relative' }}>
//                         <button
//                             onClick={() => setShowNotifs(v => !v)}
//                             style={{
//                                 background: 'transparent',
//                                 border: 'none',
//                                 color: 'var(--text-secondary)',
//                                 cursor: 'pointer',
//                                 padding: 8,
//                                 position: 'relative',
//                                 fontSize: 20,
//                             }}
//                         >
//                             🔔
//                             {unread > 0 && <span className="notification-dot" />}
//                         </button>

//                         {showNotifs && (
//                             <div style={{
//                                 position: 'absolute',
//                                 right: 0,
//                                 top: 40,
//                                 width: 320,
//                                 maxHeight: 400,
//                                 overflow: 'auto',
//                                 background: 'var(--bg-card)',
//                                 border: '1px solid var(--border-color)',
//                                 borderRadius: 12,
//                                 boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
//                                 zIndex: 200,
//                             }}>
//                                 <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
//                                     <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Notifications</span>
//                                     {unread > 0 && (
//                                         <button onClick={markAllRead} style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', cursor: 'pointer', fontSize: '0.8rem' }}>
//                                             Mark all read
//                                         </button>
//                                     )}
//                                 </div>
//                                 {notifications.length === 0 ? (
//                                     <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
//                                         No notifications
//                                     </div>
//                                 ) : (
//                                     notifications.map(n => (
//                                         <div key={n.id} style={{
//                                             padding: '10px 16px',
//                                             borderBottom: '1px solid var(--border-color)',
//                                             background: n.read ? 'transparent' : 'rgba(168, 85, 247, 0.05)',
//                                             fontSize: '0.85rem',
//                                             color: n.read ? 'var(--text-muted)' : 'var(--text-primary)',
//                                         }}>
//                                             {n.message}
//                                             <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
//                                                 {new Date(n.createdAt).toLocaleString()}
//                                             </div>
//                                         </div>
//                                     ))
//                                 )}
//                             </div>
//                         )}
//                     </div>

//                     <div style={{ width: 1, height: 24, background: 'var(--border-color)', margin: '0 4px' }} />

//                     <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
//                         {user.name}
//                     </span>
//                     <span className="badge badge-purple" style={{ fontSize: '0.65rem' }}>
//                         {user.role}
//                     </span>
//                     <button
//                         onClick={logout}
//                         style={{
//                             background: 'transparent',
//                             border: '1px solid var(--border-color)',
//                             color: 'var(--text-secondary)',
//                             padding: '6px 14px',
//                             borderRadius: 8,
//                             cursor: 'pointer',
//                             fontSize: '0.8rem',
//                             marginLeft: 4,
//                             transition: 'all 0.2s',
//                         }}
//                     >
//                         Logout
//                     </button>
//                 </div>
//             </div>
//         </nav>
//     );
// }
'use client';

import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function Navbar() {
    const { user, logout } = useAuth();
    const [unread, setUnread] = useState(0);
    const [showNotifs, setShowNotifs] = useState(false);
    const [notifications, setNotifications] = useState<any[]>([]);
    const [mobileOpen, setMobileOpen] = useState(false);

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

    if (!user) return null;

    return (
        <nav
            style={{
                position: 'sticky',
                top: 0,
                zIndex: 100,
                background: 'rgba(15, 13, 26, 0.9)',
                backdropFilter: 'blur(20px)',
                borderBottom: '1px solid var(--border-color)',
                padding: '0 16px',
            }}
        >
            <div
                style={{
                    maxWidth: 1200,
                    margin: '0 auto',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    height: 64,
                }}
            >
                {/* Logo */}
                <Link
                    href={user.role === 'CUSTOMER' ? '/salons' : '/dashboard'}
                    style={{
                        textDecoration: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10
                    }}
                >
                    <span style={{ fontSize: 24 }}>✨</span>
                    <span
                        className="gradient-text"
                        style={{
                            fontSize: '1.25rem',
                            fontWeight: 800,
                            letterSpacing: '-0.5px'
                        }}
                    >
                        GlowBook
                    </span>
                </Link>

                {/* Desktop Right Section */}
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                    }}
                    className="desktop-nav"
                >
                    {/* Role Links */}
                    {user.role === 'CUSTOMER' ? (
                        <>
                            <Link href="/salons" className="nav-link">Salons</Link>
                            <Link href="/bookings" className="nav-link">My Bookings</Link>
                        </>
                    ) : (
                        <Link href="/dashboard" className="nav-link">Dashboard</Link>
                    )}

                    {/* Notifications */}
                    <div style={{ position: 'relative' }}>
                        <button
                            onClick={() => setShowNotifs(v => !v)}
                            style={{
                                background: 'transparent',
                                border: 'none',
                                color: 'var(--text-secondary)',
                                cursor: 'pointer',
                                padding: 8,
                                position: 'relative',
                                fontSize: 20,
                            }}
                        >
                            🔔
                            {unread > 0 && <span className="notification-dot" />}
                        </button>

                        {showNotifs && (
                            <div
                                style={{
                                    position: 'absolute',
                                    right: 0,
                                    top: 40,
                                    width: 'min(90vw, 320px)',
                                    maxHeight: 400,
                                    overflow: 'auto',
                                    background: 'var(--bg-card)',
                                    border: '1px solid var(--border-color)',
                                    borderRadius: 12,
                                    boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
                                    zIndex: 200,
                                }}
                            >
                                <div
                                    style={{
                                        padding: '12px 16px',
                                        borderBottom: '1px solid var(--border-color)',
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center'
                                    }}
                                >
                                    <span style={{ fontWeight: 600 }}>Notifications</span>
                                    {unread > 0 && (
                                        <button
                                            onClick={markAllRead}
                                            style={{
                                                background: 'none',
                                                border: 'none',
                                                color: 'var(--accent-primary)',
                                                cursor: 'pointer',
                                                fontSize: '0.8rem'
                                            }}
                                        >
                                            Mark all read
                                        </button>
                                    )}
                                </div>

                                {notifications.length === 0 ? (
                                    <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)' }}>
                                        No notifications
                                    </div>
                                ) : (
                                    notifications.map(n => (
                                        <div
                                            key={n.id}
                                            style={{
                                                padding: '10px 16px',
                                                borderBottom: '1px solid var(--border-color)',
                                                background: n.read ? 'transparent' : 'rgba(168,85,247,0.05)',
                                                fontSize: '0.85rem'
                                            }}
                                        >
                                            {n.message}
                                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
                                                {new Date(n.createdAt).toLocaleString()}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}
                    </div>

                    <div style={{ width: 1, height: 24, background: 'var(--border-color)', margin: '0 6px' }} />

                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {user.name}
                    </span>

                    <span className="badge badge-purple" style={{ fontSize: '0.65rem' }}>
                        {user.role}
                    </span>

                    <button
                        onClick={logout}
                        className="logout-btn"
                    >
                        Logout
                    </button>
                </div>

                {/* Mobile Hamburger */}
                <button
                    onClick={() => setMobileOpen(v => !v)}
                    className="mobile-menu-btn"
                >
                    ☰
                </button>
            </div>

            {/* Mobile Menu */}
            {mobileOpen && (
                <div className="mobile-menu">
                    {user.role === 'CUSTOMER' ? (
                        <>
                            <Link href="/salons" onClick={() => setMobileOpen(false)}>Salons</Link>
                            <Link href="/bookings" onClick={() => setMobileOpen(false)}>My Bookings</Link>
                        </>
                    ) : (
                        <Link href="/dashboard" onClick={() => setMobileOpen(false)}>Dashboard</Link>
                    )}

                    <div style={{ marginTop: 12, borderTop: '1px solid var(--border-color)', paddingTop: 12 }}>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', borderBottom: '1px solid var(--border-color)', paddingBottom: 12 }}>
                            {user.name}
                        </div>
                        <button onClick={logout} className="logout-btn" style={{ marginTop: 8, border: '1px solid var(--border-color)' }}>
                            Logout
                        </button>
                    </div>
                </div>
            )}

            {/* Responsive CSS */}
            <style jsx>{`
                .nav-link {
                    color: var(--text-secondary);
                    text-decoration: none;
                    padding: 8px 14px;
                    border-radius: 8px;
                    font-size: 0.9rem;
                }

                .logout-btn {
                    background: transparent;
                    border: 1px solid var(--border-color);
                    color: var(--text-secondary);
                    padding: 6px 14px;
                    border-radius: 8px;
                    cursor: pointer;
                    font-size: 0.8rem;
                }

                .mobile-menu-btn {
                    display: none;
                    background: transparent;
                    border: none;
                    font-size: 24px;
                    color: var(--text-primary);
                    cursor: pointer;
                }

                .mobile-menu {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                    padding: 16px;
                    border-top: 1px solid var(--border-color);
                    background: rgba(15, 13, 26, 0.95);
                }

                @media (max-width: 768px) {
                    .desktop-nav {
                        display: none !important;
                    }
                    .mobile-menu-btn {
                        display: block;
                    }
                }
            `}</style>
        </nav>
    );
}