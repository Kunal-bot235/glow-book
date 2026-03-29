import { Response } from 'express';

// Map IDs to their connected SSE responses
const stylistClients = new Map<string, Set<Response>>();
const customerClients = new Map<string, Set<Response>>();

export const addSSEClient = (stylistId: string, res: Response) => {
    if (!stylistClients.has(stylistId)) {
        stylistClients.set(stylistId, new Set());
    }
    stylistClients.get(stylistId)!.add(res);

    res.on('close', () => {
        stylistClients.get(stylistId)?.delete(res);
        if (stylistClients.get(stylistId)?.size === 0) {
            stylistClients.delete(stylistId);
        }
    });
};

export const notifyStylist = (stylistId: string, event: string, data: any) => {
    const clients = stylistClients.get(stylistId);
    if (clients) {
        clients.forEach(res => {
            res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
        });
    }
};

export const addCustomerSSEClient = (customerId: string, res: Response) => {
    if (!customerClients.has(customerId)) {
        customerClients.set(customerId, new Set());
    }
    customerClients.get(customerId)!.add(res);

    res.on('close', () => {
        customerClients.get(customerId)?.delete(res);
        if (customerClients.get(customerId)?.size === 0) {
            customerClients.delete(customerId);
        }
    });
};

export const notifyCustomer = (customerId: string, event: string, data: any) => {
    const clients = customerClients.get(customerId);
    if (clients) {
        clients.forEach(res => {
            res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
        });
    }
};
