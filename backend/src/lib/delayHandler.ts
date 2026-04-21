/**
 * Delay Handler — auto-shifts subsequent bookings when a service overruns.
 *
 * When a stylist reports that the current service is running late:
 *   1. Updates the overrunning booking's endTime
 *   2. Finds all subsequent bookings for the same stylist on the same date
 *   3. Cascades the delay forward, shifting each booking by the delay amount + buffer
 *   4. Marks affected bookings as RESCHEDULED
 *   5. Returns the list of affected bookings (for SSE notification)
 */
import { PrismaClient } from '@prisma/client';
import { notifyCustomer, notifyStylist } from './sse';

const prisma = new PrismaClient();

function timeToMinutes(time: string): number {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
}

function minutesToTime(mins: number): string {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

export interface AffectedBooking {
    bookingId: string;
    customerId: string;
    customerName?: string;
    oldStartTime: string;
    oldEndTime: string;
    newStartTime: string;
    newEndTime: string;
    status: string;
}

/**
 * Handle a service delay and auto-shift subsequent bookings.
 *
 * @param bookingId         - ID of the booking that is running late
 * @param newExpectedEndTime - New expected end time for the delayed booking (e.g. "10:45")
 * @returns List of affected (shifted) bookings
 */
export async function handleServiceDelay(
    bookingId: string,
    newExpectedEndTime: string
): Promise<AffectedBooking[]> {
    const affectedBookings: AffectedBooking[] = [];

    // 1. Get the delayed booking
    const delayedBooking = await prisma.booking.findUnique({
        where: { id: bookingId },
        include: {
            stylist: true,
            customer: { select: { name: true } },
        },
    });

    if (!delayedBooking) {
        throw new Error('Booking not found');
    }

    const originalEndMins = timeToMinutes(delayedBooking.endTime);
    const newEndMins = timeToMinutes(newExpectedEndTime);
    const delayMins = newEndMins - originalEndMins;

    if (delayMins <= 0) {
        // No delay or finishing early — nothing to shift
        return affectedBookings;
    }

    const bufferTime = delayedBooking.bufferTime ?? delayedBooking.stylist?.bufferTimeMins ?? 5;

    // 2. Update the delayed booking itself
    await prisma.booking.update({
        where: { id: bookingId },
        data: {
            endTime: newExpectedEndTime,
            status: 'DELAYED',
        },
    });

    // 3. Find subsequent bookings for the same stylist on the same date
    const subsequentBookings = await prisma.booking.findMany({
        where: {
            stylistId: delayedBooking.stylistId,
            date: delayedBooking.date,
            status: { in: ['CONFIRMED'] },
            startTime: { gte: delayedBooking.endTime }, // Original end time
        },
        include: {
            customer: { select: { id: true, name: true } },
        },
        orderBy: { startTime: 'asc' },
    });

    // 4. Cascade the delay forward
    let currentShift = delayMins; // Running shift amount in minutes

    for (const booking of subsequentBookings) {
        const oldStartMins = timeToMinutes(booking.startTime);
        const oldEndMins = timeToMinutes(booking.endTime);
        const serviceDur = oldEndMins - oldStartMins;

        // New start is after the new end of the previous booking + buffer
        const newStartMins = oldStartMins + currentShift;
        const newEndMins = newStartMins + serviceDur;

        const newStartTime = minutesToTime(newStartMins);
        const newEndTime = minutesToTime(newEndMins);

        // Update the booking
        await prisma.booking.update({
            where: { id: booking.id },
            data: {
                startTime: newStartTime,
                endTime: newEndTime,
                status: 'RESCHEDULED',
            },
        });

        // Create notification for the customer
        await prisma.notification.create({
            data: {
                userId: booking.customerId,
                message: `Your booking on ${booking.date} has been rescheduled from ${booking.startTime} to ${newStartTime} due to a delay.`,
            },
        });

        // Send real-time SSE notification to customer
        notifyCustomer(booking.customerId, 'bookingUpdate', {
            type: 'RESCHEDULED',
            bookingId: booking.id,
            oldStartTime: booking.startTime,
            oldEndTime: booking.endTime,
            newStartTime,
            newEndTime,
            message: `Your appointment has been shifted to ${newStartTime} – ${newEndTime}`,
        });

        affectedBookings.push({
            bookingId: booking.id,
            customerId: booking.customerId,
            customerName: booking.customer?.name,
            oldStartTime: booking.startTime,
            oldEndTime: booking.endTime,
            newStartTime,
            newEndTime,
            status: 'RESCHEDULED',
        });
    }

    // 5. Notify the stylist's dashboard
    notifyStylist(delayedBooking.stylistId, 'dashboardUpdate', {
        type: 'DELAY_PROCESSED',
        delayedBookingId: bookingId,
        affectedCount: affectedBookings.length,
    });

    return affectedBookings;
}
