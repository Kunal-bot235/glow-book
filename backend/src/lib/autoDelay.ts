import { PrismaClient } from '@prisma/client';
import { notifyStylist, notifyCustomer } from './sse';

const prisma = new PrismaClient();

export async function processLapsedBookings(userId: string, role: 'STYLIST' | 'CUSTOMER') {
    try {
        const now = new Date();
        const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);
        
        let bookings;
        if (role === 'STYLIST') {
            const stylist = await prisma.stylist.findUnique({ where: { userId } });
            if (!stylist) return;
            bookings = await prisma.booking.findMany({
                where: { stylistId: stylist.id, status: 'CONFIRMED', date: todayStr }
            });
        } else {
            bookings = await prisma.booking.findMany({
                where: { customerId: userId, status: 'CONFIRMED', date: todayStr },
                include: { stylist: true } // Include to grab stylist ID for JIT notifications
            });
        }

        const delayedIds: string[] = [];
        
        for (const b of bookings) {
            // Compute end time using IST mapping as per app standard
            const endDateTime = new Date(`${b.date}T${b.endTime}:00+05:30`);
            
            // Add a 3-minute grace period before aggressively marking as delayed
            const gracePeriodEnds = new Date(endDateTime.getTime() + 3 * 60000);
            
            if (now > gracePeriodEnds) {
                delayedIds.push(b.id);
            }
        }

        if (delayedIds.length > 0) {
            await prisma.booking.updateMany({
                where: { id: { in: delayedIds } },
                data: { status: 'DELAYED' }
            });

            // Dispatch JIT updates via SSE
            for (const b of bookings.filter(bk => delayedIds.includes(bk.id))) {
                if (role === 'STYLIST') {
                    notifyStylist(b.stylistId, 'dashboardUpdate', { type: 'AUTO_DELAY_WARNING', message: 'A booking passed its end time. Marked as Delayed.' });
                    notifyCustomer(b.customerId, 'bookingUpdate', { type: 'AUTO_DELAY_WARNING' });
                } else {
                    notifyCustomer(b.customerId, 'bookingUpdate', { type: 'AUTO_DELAY_WARNING' });
                    if (b.stylistId) {
                         notifyStylist(b.stylistId, 'dashboardUpdate', { type: 'AUTO_DELAY_WARNING', message: 'A booking passed its end time. Marked as Delayed.' });
                    }
                }
            }
            console.log(`[JIT] Auto-delayed ${delayedIds.length} lapsed booking(s) for ${role} ${userId}`);
        }
    } catch (e: any) {
        console.error('[JIT] Auto delay check failed:', e.message);
    }
}
