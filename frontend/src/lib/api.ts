const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

interface FetchOptions extends RequestInit {
    token?: string;
}

export async function apiFetch<T = any>(
    endpoint: string,
    options: FetchOptions = {}
): Promise<T> {
    const { token, headers, ...rest } = options;

    const authHeaders: Record<string, string> = {};
    const storedToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
    if (storedToken) {
        authHeaders['Authorization'] = `Bearer ${storedToken}`;
    }

    const res = await fetch(`${API_BASE}${endpoint}`, {
        headers: {
            'Content-Type': 'application/json',
            ...authHeaders,
            ...headers,
        },
        ...rest,
    });

    const data = await res.json();
    if (!res.ok) {
        throw new Error(data.error || `Request failed with status ${res.status}`);
    }

    return data;
}

export const api = {
    // Auth
    register: (body: any) => apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
    login: (body: any) => apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
    me: () => apiFetch('/auth/me'),
    forgotPassword: (email: string) => apiFetch('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
    resetPassword: (token: string, newPassword: string) => apiFetch('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, newPassword }) }),

    // Salons
    getSalons: (params?: string) => apiFetch(`/salons${params ? `?${params}` : ''}`),
    getSalon: (id: string) => apiFetch(`/salons/${id}`),

    // Bookings
    getSlots: (params: string) => apiFetch(`/bookings/slots?${params}&_t=${Date.now()}`),
    createBooking: (body: any) => apiFetch('/bookings', { method: 'POST', body: JSON.stringify(body) }),
    getMyBookings: () => apiFetch('/bookings/my'),
    cancelBooking: (id: string) => apiFetch(`/bookings/${id}/cancel`, { method: 'PATCH' }),

    // Stylist
    getDashboard: () => apiFetch('/stylist/dashboard'),
    updateHours: (body: any) => apiFetch('/stylist/hours', { method: 'PATCH', body: JSON.stringify(body) }),
    getStylistServices: () => apiFetch('/stylist/services'),
    addService: (body: any) => apiFetch('/stylist/services', { method: 'POST', body: JSON.stringify(body) }),
    removeService: (id: string) => apiFetch(`/stylist/services/${id}`, { method: 'DELETE' }),
    cancelStylistBooking: (id: string) => apiFetch(`/stylist/bookings/${id}/cancel`, { method: 'PATCH' }),
    completeStylistBooking: (id: string) => apiFetch(`/stylist/bookings/${id}/complete`, { method: 'PATCH' }),

    // Bank Details
    getBankDetails: () => apiFetch('/stylist/bank-details'),
    updateBankDetails: (body: any) => apiFetch('/stylist/bank-details', { method: 'PATCH', body: JSON.stringify(body) }),

    // Notifications
    getNotifications: () => apiFetch('/notifications'),
    markRead: (id: string) => apiFetch(`/notifications/${id}/read`, { method: 'PATCH' }),
    markAllRead: () => apiFetch('/notifications/read-all', { method: 'PATCH' }),
};
