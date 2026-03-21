import { Response } from 'express';

// Map stylist ID to their connected SSE responses
const clients = new Map<string, Set<Response>>();

export const addSSEClient = (stylistId: string, res: Response) => {
    if (!clients.has(stylistId)) {
        clients.set(stylistId, new Set());
    }
    clients.get(stylistId)!.add(res);

    res.on('close', () => {
        clients.get(stylistId)?.delete(res);
        if (clients.get(stylistId)?.size === 0) {
            clients.delete(stylistId);
        }
    });
};

export const notifyStylist = (stylistId: string, event: string, data: any) => {
    const stylistClients = clients.get(stylistId);
    if (stylistClients) {
        stylistClients.forEach(res => {
            // Write SSE formatted message
            res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
        });
    }
};
