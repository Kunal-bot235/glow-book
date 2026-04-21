'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { RatingDialog } from '@/components/RatingDialog';

interface User {
    id: string;
    email: string;
    name: string;
    role: 'CUSTOMER' | 'STYLIST' | 'ADMIN';
    city: string;
    isSalonAdmin?: boolean;
}

interface AuthContextType {
    user: User | null;
    token: string | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (data: any) => Promise<void>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    const [ratingBooking, setRatingBooking] = useState<any>(null);

    const loadUser = useCallback(async () => {
        const storedToken = localStorage.getItem('token');
        if (!storedToken) {
            setLoading(false);
            return;
        }
        setToken(storedToken);
        try {
            const data = await api.me();
            setUser(data.user);
        } catch {
            localStorage.removeItem('token');
            setToken(null);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadUser();
    }, [loadUser]);

    useEffect(() => {
        let eventSource: EventSource | null = null;
        if (token && user?.role === 'CUSTOMER' && typeof window !== 'undefined') {
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
            eventSource = new EventSource(`${apiUrl}/bookings/stream?token=${token}`);
            
            eventSource.addEventListener('bookingUpdate', (e: any) => {
                try {
                    const data = JSON.parse(e.data);
                    if (data.type === 'COMPLETED' && data.booking) {
                        setRatingBooking(data.booking);
                    }
                } catch (err) {
                    console.error('Failed to parse SSE', err);
                }
            });
            eventSource.onerror = () => console.error('Global Bookings SSE Error');
        }
        return () => {
            if (eventSource) eventSource.close();
        };
    }, [token, user?.role]);

    const login = async (email: string, password: string) => {
        const data = await api.login({ email, password });
        localStorage.setItem('token', data.token);
        setToken(data.token);
        setUser(data.user);
    };

    const register = async (body: any) => {
        const data = await api.register(body);
        localStorage.setItem('token', data.token);
        setToken(data.token);
        setUser(data.user);
    };

    const logout = () => {
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
            {children}
            {ratingBooking && (
                <RatingDialog
                    bookingId={ratingBooking.id}
                    toUserId={ratingBooking.stylist?.user?.id}
                    onClose={() => setRatingBooking(null)}
                    onSuccess={() => setRatingBooking(null)}
                />
            )}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);
