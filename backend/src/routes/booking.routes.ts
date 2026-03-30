import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest, authenticateToken, requireRole } from '../middleware/auth';
import { generateSlots } from '../lib/slots';
import { notifyStylist, addCustomerSSEClient } from '../lib/sse';

const prisma = new PrismaClient();
const router = Router();

// GET /api/bookings/stream — real-time updates for customers
router.get('/stream', authenticateToken, requireRole('CUSTOMER'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.flushHeaders();

        res.write(`data: ${JSON.stringify({ message: 'Connected' })}\n\n`);

        addCustomerSSEClient(req.user!.id, res);
    } catch (error) {
        console.error('SSE connection error:', error);
        res.status(500).end();
    }
});

// GET /api/bookings/slots — get available slots for a stylist on a date
router.get('/slots', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { stylistId, date, serviceDuration } = req.query;

        if (!stylistId || !date) {
            res.status(400).json({ error: 'stylistId and date are required' });
            return;
        }

        const stylist = await prisma.stylist.findUnique({
            where: { id: stylistId as string },
        });

        if (!stylist) {
            res.status(404).json({ error: 'Stylist not found' });
            return;
        }

        const duration = serviceDuration ? parseInt(serviceDuration as string) : stylist.slotDurationMins;

        // Get existing confirmed bookings for this stylist on this date
        const existingBookings = await prisma.booking.findMany({
            where: {
                stylistId: stylistId as string,
                date: date as string,
                status: { in: ['CONFIRMED', 'WALKIN'] },
            },
            select: { startTime: true, endTime: true },
        });

        const slots = generateSlots(
            stylist.workStartTime,
            stylist.workEndTime,
            duration,
            existingBookings,
            stylist.slotDurationMins,
            date as string
        );

        res.json({ slots, stylist: { workStartTime: stylist.workStartTime, workEndTime: stylist.workEndTime } });
    } catch (error) {
        console.error('Slots error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/bookings — create a booking (transactional, prevents double booking)
router.post('/', authenticateToken, requireRole('CUSTOMER'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { stylistId, serviceId, salonId, date, startTime, endTime, paymentMethod, razorpayPaymentId } = req.body;

        if (!stylistId || !serviceId || !salonId || !date || !startTime || !endTime) {
            res.status(400).json({ error: 'All booking fields are required' });
            return;
        }

        const method = paymentMethod || 'CASH';
        const service = await prisma.service.findUnique({ where: { id: serviceId } });
        if (!service) {
            res.status(404).json({ error: 'Service not found' });
            return;
        }

        const basePrice = service.price;
        const platformFee = 10;
        const pgFee = (basePrice + platformFee) * 0.02;
        const gst = (platformFee + pgFee) * 0.18;
        const totalPrice = Math.round(basePrice + platformFee + pgFee + gst);

        // Reject bookings for slots that have already passed
        const slotDate = new Date(`${date}T${startTime}:00+05:30`); // IST
        const now = new Date();
        if (slotDate.getTime() <= now.getTime()) {
            res.status(400).json({ error: 'Cannot book a slot that has already passed' });
            return;
        }

        // Cancellation deadline: 2 hours before slot
        // If booked within the 2-hour window (slot is soon), fall back to 30 min before slot.
        // If booked within 30 min of the slot, allow cancellation up to 5 min before.
        // The deadline is always guaranteed to be in the future at creation time.
        const cancHours = 2;
        let cancellationDeadlineTime = slotDate.getTime() - cancHours * 60 * 60 * 1000;

        if (cancellationDeadlineTime <= now.getTime()) {
            // Slot is within 2 hours — use 30 min before as deadline
            const thirtyMinBefore = slotDate.getTime() - 30 * 60 * 1000;
            if (thirtyMinBefore > now.getTime()) {
                cancellationDeadlineTime = thirtyMinBefore;
            } else {
                // Within 30 min of slot — give at least 5 min window (or until 1 min before slot)
                const fiveMinBefore = slotDate.getTime() - 5 * 60 * 1000;
                const oneMinBefore  = slotDate.getTime() - 1 * 60 * 1000;
                cancellationDeadlineTime = Math.min(
                    Math.max(fiveMinBefore, now.getTime() + 60 * 1000), // at least 1 min from now
                    oneMinBefore // never past the slot itself
                );
            }
        }
        const cancellationDeadline = new Date(cancellationDeadlineTime);

        // Use transaction to prevent double booking
        const booking = await prisma.$transaction(async (tx) => {
            // Check for conflicting bookings
            const conflict = await tx.booking.findFirst({
                where: {
                    stylistId,
                    date,
                    status: { in: ['CONFIRMED', 'WALKIN'] },
                    OR: [
                        {
                            AND: [
                                { startTime: { lt: endTime } },
                                { endTime: { gt: startTime } },
                            ],
                        },
                    ],
                },
            });

            if (conflict) {
                throw new Error('SLOT_CONFLICT');
            }

            return tx.booking.create({
                data: {
                    customerId: req.user!.id,
                    stylistId,
                    serviceId,
                    salonId,
                    date,
                    startTime,
                    endTime,
                    paymentMethod: method,
                    razorpayPaymentId,
                    status: 'CONFIRMED',
                    totalPrice,
                    cancellationDeadline,
                },
                include: {
                    service: true,
                    stylist: { include: { user: { select: { name: true } } } },
                    salon: { select: { name: true } },
                },
            });
        });

        // Create notification for stylist
        const stylist = await prisma.stylist.findUnique({ where: { id: stylistId } });
        if (stylist) {
            await prisma.notification.create({
                data: {
                    userId: stylist.userId,
                    message: `New booking on ${date} at ${startTime} by ${req.user!.name}`,
                },
            });
        }

        notifyStylist(stylistId, 'dashboardUpdate', { type: 'NEW_BOOKING', bookingId: booking.id });
        res.status(201).json({ booking });
    } catch (error: any) {
        if (error.message === 'SLOT_CONFLICT') {
            res.status(409).json({ error: 'This time slot is already booked. Please choose another.' });
            return;
        }
        console.error('Booking error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/bookings/my — customer's bookings
router.get('/my', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const bookings = await prisma.booking.findMany({
            where: { customerId: req.user!.id },
            include: {
                service: true,
                stylist: { include: { user: { select: { id: true, name: true } } } },
                salon: { select: { name: true, address: true } },
                ratings: true,
            },
            orderBy: { date: 'desc' },
        });

        res.json({ bookings });
    } catch (error) {
        console.error('My bookings error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PATCH /api/bookings/:id/cancel — cancel a booking
router.patch('/:id/cancel', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const booking = await prisma.booking.findUnique({
            where: { id: req.params.id },
        });

        if (!booking) {
            res.status(404).json({ error: 'Booking not found' });
            return;
        }

        if (booking.customerId !== req.user!.id) {
            res.status(403).json({ error: 'Not authorized to cancel this booking' });
            return;
        }

        if (booking.status !== 'CONFIRMED') {
            res.status(400).json({ error: 'Only confirmed bookings can be cancelled' });
            return;
        }

        // Check cancellation deadline
        if (booking.cancellationDeadline && new Date() > booking.cancellationDeadline) {
            res.status(400).json({ error: 'Cancellation deadline has passed' });
            return;
        }

        const updated = await prisma.booking.update({
            where: { id: req.params.id },
            data: { status: 'CANCELLED' },
        });

        // Notify stylist
        const stylist = await prisma.stylist.findUnique({ where: { id: booking.stylistId } });
        if (stylist) {
            await prisma.notification.create({
                data: {
                    userId: stylist.userId,
                    message: `Booking on ${booking.date} at ${booking.startTime} was cancelled by customer`,
                },
            });
        }

        // Notify customer
        await prisma.notification.create({
            data: {
                userId: req.user!.id,
                message: `Your booking on ${booking.date} at ${booking.startTime} has been cancelled`,
            },
        });

        notifyStylist(booking.stylistId, 'dashboardUpdate', { type: 'BOOKING_CANCELLED', bookingId: updated.id });
        res.json({ booking: updated });
    } catch (error) {
        console.error('Cancel error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export { router as bookingRouter };
