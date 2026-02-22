import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest, authenticateToken, requireRole } from '../middleware/auth';
import { generateSlots } from '../lib/slots';

const prisma = new PrismaClient();
const router = Router();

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
            30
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
        const { stylistId, serviceId, salonId, date, startTime, endTime, type } = req.body;

        if (!stylistId || !serviceId || !salonId || !date || !startTime || !endTime) {
            res.status(400).json({ error: 'All booking fields are required' });
            return;
        }

        const bookingType = type || 'STANDARD';
        const service = await prisma.service.findUnique({ where: { id: serviceId } });
        if (!service) {
            res.status(404).json({ error: 'Service not found' });
            return;
        }

        // Price multiplier based on booking type
        const priceMultiplier = bookingType === 'PRIORITY' ? 1.5 : bookingType === 'SAVER' ? 0.85 : 1.0;
        const totalPrice = Math.round(service.price * priceMultiplier * 100) / 100;

        // Cancellation deadline: 2 hours before slot for STANDARD/PRIORITY, 4 hours for SAVER
        const cancHours = bookingType === 'SAVER' ? 4 : 2;
        const [h, m] = startTime.split(':').map(Number);
        const slotDate = new Date(`${date}T${startTime}:00`);
        slotDate.setHours(slotDate.getHours() - cancHours);
        const cancellationDeadline = slotDate;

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
                    type: bookingType,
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
                    message: `New ${bookingType} booking on ${date} at ${startTime} by ${req.user!.name}`,
                },
            });
        }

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
                stylist: { include: { user: { select: { name: true } } } },
                salon: { select: { name: true, address: true } },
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

        res.json({ booking: updated });
    } catch (error) {
        console.error('Cancel error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export { router as bookingRouter };
