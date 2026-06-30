import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest, authenticateToken, requireRole } from '../middleware/auth';
import { generateDynamicSlots } from '../lib/dynamicSlots';
import { calculateBookingFee } from '../lib/feeCalculator';
import { handleServiceDelay } from '../lib/delayHandler';
import { notifyStylist, addCustomerSSEClient, notifyCustomer } from '../lib/sse';
import { processLapsedBookings } from '../lib/autoDelay';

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

// GET /api/bookings/fee-check — check if user needs to pay a convenience fee
router.get('/fee-check', authenticateToken, requireRole('CUSTOMER'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const feeResult = await calculateBookingFee(req.user!.id);
        res.json(feeResult);
    } catch (error) {
        console.error('Fee check error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/bookings/slots — get available slots (dynamic generation)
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
        const bufferTime = stylist.bufferTimeMins;

        // Get existing bookings for this stylist on this date (with scheduling fields)
        const existingBookings = await prisma.booking.findMany({
            where: {
                stylistId: stylistId as string,
                date: date as string,
                status: { in: ['CONFIRMED', 'DELAYED', 'RESCHEDULED'] },
            },
            select: {
                startTime: true,
                endTime: true,
                serviceDuration: true,
                bufferTime: true,
                status: true,
            },
        });

        // Use dynamic slot generation with buffer time
        const slots = generateDynamicSlots(
            stylist.workStartTime,
            stylist.workEndTime,
            duration,
            bufferTime,
            existingBookings,
            date as string
        );

        res.json({
            slots,
            stylist: {
                workStartTime: stylist.workStartTime,
                workEndTime: stylist.workEndTime,
                bufferTimeMins: stylist.bufferTimeMins,
            },
        });
    } catch (error) {
        console.error('Slots error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/bookings — create a booking (SaaS model: no platform fee on service price)
router.post('/', authenticateToken, requireRole('CUSTOMER'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { stylistId, serviceId, salonId, date, startTime, endTime, razorpayPaymentId, preferredSlots } = req.body;

        if (!stylistId || !serviceId || !salonId || !date || !startTime || !endTime) {
            res.status(400).json({ error: 'All booking fields are required' });
            return;
        }

        // Fetch service details
        const service = await prisma.service.findUnique({ where: { id: serviceId } });
        if (!service) {
            res.status(404).json({ error: 'Service not found' });
            return;
        }

        // Fetch stylist for buffer time
        const stylist = await prisma.stylist.findUnique({ where: { id: stylistId } });
        if (!stylist) {
            res.status(404).json({ error: 'Stylist not found' });
            return;
        }

        // ─── Convenience fee calculation ───
        // In the SaaS model, the totalPrice is the SERVICE PRICE only (paid directly at salon).
        // The convenience fee (if any) is a separate small charge collected online.
        const feeResult = await calculateBookingFee(req.user!.id);

        // If fee is required but no Razorpay payment was provided, reject
        if (feeResult.feeRequired && feeResult.feeAmount > 0 && !razorpayPaymentId) {
            res.status(400).json({
                error: 'Convenience fee payment is required. Please complete payment first.',
                feeRequired: true,
                feeAmount: feeResult.feeAmount,
            });
            return;
        }

        const totalPrice = service.price; // Service price — paid at salon

        const slotDate = new Date(`${date}T${startTime}:00+05:30`);
        const now = new Date();

        // Check if this slot rolls over midnight
        const { timeToMinutes } = await import('../lib/dynamicSlots');
        const stylistWorkStartMin = timeToMinutes(stylist.workStartTime);
        const stylistWorkEndMin = timeToMinutes(stylist.workEndTime);
        const isOvernight = stylistWorkEndMin <= stylistWorkStartMin;
        const bookingStartMin = timeToMinutes(startTime);

        if (isOvernight && bookingStartMin < stylistWorkStartMin) {
            // It's the morning of the overnight shift, push the date forward 1 day
            slotDate.setDate(slotDate.getDate() + 1);
        }

        if (slotDate.getTime() <= now.getTime()) {
            res.status(400).json({ error: 'Cannot book a slot that has already passed' });
            return;
        }

        // ─── Cancellation deadline logic ───
        const cancHours = 2;
        let cancellationDeadlineTime = slotDate.getTime() - cancHours * 60 * 60 * 1000;

        if (cancellationDeadlineTime <= now.getTime()) {
            const thirtyMinBefore = slotDate.getTime() - 30 * 60 * 1000;
            if (thirtyMinBefore > now.getTime()) {
                cancellationDeadlineTime = thirtyMinBefore;
            } else {
                const fiveMinBefore = slotDate.getTime() - 5 * 60 * 1000;
                const oneMinBefore = slotDate.getTime() - 1 * 60 * 1000;
                cancellationDeadlineTime = Math.min(
                    Math.max(fiveMinBefore, now.getTime() + 60 * 1000),
                    oneMinBefore
                );
            }
        }
        const cancellationDeadline = new Date(cancellationDeadlineTime);

        // ─── Create booking in transaction (prevents double booking) ───
        const booking = await prisma.$transaction(async (tx) => {
            if (!preferredSlots) {
                // Check for conflicting bookings
                const conflict = await tx.booking.findFirst({
                    where: {
                        stylistId,
                        date,
                        status: { in: ['CONFIRMED', 'DELAYED', 'RESCHEDULED'] },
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
                    // ─── SaaS pricing ───
                    paymentMethod: feeResult.feeRequired ? 'ONLINE' : 'DIRECT',
                    paymentMode: 'DIRECT', // Service is always paid at salon
                    totalPrice,
                    bookingFeePaid: feeResult.feeRequired && !!razorpayPaymentId,
                    bookingFeeAmount: feeResult.feeRequired ? feeResult.feeAmount : 0,
                    feeWaivedDuringPromo: !feeResult.feeRequired,
                    razorpayPaymentId: razorpayPaymentId || null,
                    // ─── Scheduling ───
                    serviceDuration: service.durationMins,
                    bufferTime: stylist.bufferTimeMins,
                    status: preferredSlots ? 'PENDING_APPROVAL' : 'CONFIRMED',
                    preferredSlots: preferredSlots || null,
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
        await processLapsedBookings(req.user!.id, 'CUSTOMER');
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
        notifyCustomer(req.user!.id, 'bookingUpdate', { type: 'CANCELLED', bookingId: updated.id });
        res.json({ booking: updated });
    } catch (error) {
        console.error('Cancel error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PATCH /api/bookings/:id/delay — report a delay (stylist endpoint)
router.patch('/:id/delay', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { newEndTime } = req.body;
        if (!newEndTime) {
            res.status(400).json({ error: 'newEndTime is required (HH:MM format)' });
            return;
        }

        // Verify the stylist owns this booking
        const stylist = await prisma.stylist.findUnique({ where: { userId: req.user!.id } });
        if (!stylist) {
            res.status(404).json({ error: 'Stylist profile not found' });
            return;
        }

        const booking = await prisma.booking.findUnique({ where: { id: req.params.id } });
        if (!booking || booking.stylistId !== stylist.id) {
            res.status(404).json({ error: 'Booking not found' });
            return;
        }

        // Process delay and auto-shift subsequent bookings
        const affectedBookings = await handleServiceDelay(req.params.id, newEndTime);

        res.json({
            message: `Delay processed. ${affectedBookings.length} subsequent booking(s) rescheduled.`,
            affectedBookings,
        });
    } catch (error: any) {
        console.error('Delay error:', error);
        res.status(500).json({ error: error.message || 'Internal server error' });
    }
});

// PATCH /api/bookings/:id/approve — approve or reschedule a requested slot (stylist/admin endpoint)
router.patch('/:id/approve', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { date, startTime, endTime, adminNotes } = req.body;

        const stylist = await prisma.stylist.findUnique({ where: { userId: req.user!.id } });
        if (!stylist) {
            res.status(404).json({ error: 'Stylist profile not found' });
            return;
        }

        const booking = await prisma.booking.findUnique({ where: { id: req.params.id } });
        if (!booking || booking.stylistId !== stylist.id) {
            res.status(404).json({ error: 'Booking not found' });
            return;
        }

        // Verify there is no conflict for the selected final slot
        const conflict = await prisma.booking.findFirst({
            where: {
                id: { not: booking.id },
                stylistId: booking.stylistId,
                date: date || booking.date,
                status: { in: ['CONFIRMED', 'DELAYED', 'RESCHEDULED'] },
                OR: [
                    {
                        AND: [
                            { startTime: { lt: endTime || booking.endTime } },
                            { endTime: { gt: startTime || booking.startTime } },
                        ],
                    },
                ],
            },
        });

        if (conflict) {
            res.status(409).json({ error: 'The selected slot conflicts with another confirmed booking.' });
            return;
        }

        const updated = await prisma.booking.update({
            where: { id: req.params.id },
            data: {
                status: 'CONFIRMED',
                date: date || booking.date,
                startTime: startTime || booking.startTime,
                endTime: endTime || booking.endTime,
                adminNotes: adminNotes || null,
            },
        });

        // Notify customer of confirmation
        await prisma.notification.create({
            data: {
                userId: booking.customerId,
                message: `Your booking request has been confirmed for ${updated.date} at ${updated.startTime}.`,
            },
        });

        notifyCustomer(booking.customerId, 'bookingUpdate', { type: 'CONFIRMED', bookingId: updated.id });
        res.json({ booking: updated, message: 'Booking confirmed successfully.' });
    } catch (error) {
        console.error('Approve error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export { router as bookingRouter };
