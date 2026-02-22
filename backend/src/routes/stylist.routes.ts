import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest, authenticateToken, requireRole } from '../middleware/auth';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();
const router = Router();

// GET /api/stylist/dashboard — stylist's bookings
router.get('/dashboard', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const stylist = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
        });

        if (!stylist) {
            res.status(404).json({ error: 'Stylist profile not found' });
            return;
        }

        const today = new Date().toISOString().split('T')[0];

        const todayBookings = await prisma.booking.findMany({
            where: { stylistId: stylist.id, date: today },
            include: {
                customer: { select: { name: true, phone: true } },
                service: true,
            },
            orderBy: { startTime: 'asc' },
        });

        const upcomingBookings = await prisma.booking.findMany({
            where: {
                stylistId: stylist.id,
                date: { gt: today },
                status: 'CONFIRMED',
            },
            include: {
                customer: { select: { name: true, phone: true } },
                service: true,
            },
            orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
            take: 20,
        });

        const stats = {
            todayTotal: todayBookings.length,
            todayConfirmed: todayBookings.filter(b => b.status === 'CONFIRMED').length,
            todayCompleted: todayBookings.filter(b => b.status === 'COMPLETED').length,
            todayCancelled: todayBookings.filter(b => b.status === 'CANCELLED').length,
            upcomingCount: upcomingBookings.length,
        };

        res.json({ stylist, todayBookings, upcomingBookings, stats });
    } catch (error) {
        console.error('Dashboard error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/stylist/staff — list salon staff
router.get('/staff', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const stylist = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
        });

        if (!stylist || !stylist.isSalonAdmin) {
            res.status(403).json({ error: 'Access denied. Must be a salon admin.' });
            return;
        }

        const staff = await prisma.stylist.findMany({
            where: { salonId: stylist.salonId },
            include: {
                user: { select: { id: true, name: true, email: true, phone: true } },
            }
        });

        res.json({ staff });
    } catch (error) {
        console.error('Staff list error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/stylist/staff — add new staff members
router.post('/staff', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { name, email, password, phone } = req.body;

        const admin = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
        });

        if (!admin || !admin.isSalonAdmin) {
            res.status(403).json({ error: 'Access denied' });
            return;
        }

        const existing = await prisma.user.findUnique({ where: { email } });
        if (existing) {
            res.status(409).json({ error: 'Email already registered' });
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        await prisma.$transaction(async (tx) => {
            const newUser = await tx.user.create({
                data: {
                    email,
                    password: hashedPassword,
                    name,
                    role: 'STYLIST',
                    phone: phone || null,
                    city: 'Mumbai',
                }
            });

            await tx.stylist.create({
                data: {
                    userId: newUser.id,
                    salonId: admin.salonId,
                    isSalonAdmin: false,
                    workStartTime: "09:00",
                    workEndTime: "18:00",
                    slotDurationMins: 30,
                    onboardingCompleted: false
                }
            });
        });

        res.status(201).json({ message: 'Staff added successfully' });
    } catch (error) {
        console.error('Add staff error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /api/stylist/staff/:id — remove a staff member
router.delete('/staff/:id', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const admin = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
        });

        if (!admin || !admin.isSalonAdmin) {
            res.status(403).json({ error: 'Access denied' });
            return;
        }

        const staffToDelete = await prisma.stylist.findUnique({
            where: { id: req.params.id },
            include: { user: true }
        });

        if (!staffToDelete || staffToDelete.salonId !== admin.salonId) {
            res.status(404).json({ error: 'Staff member not found in your salon' });
            return;
        }

        if (staffToDelete.id === admin.id) {
            res.status(400).json({ error: 'Cannot remove yourself' });
            return;
        }

        await prisma.$transaction(async (tx) => {
            await tx.service.updateMany({
                where: { stylistId: staffToDelete.id },
                data: { stylistId: null }
            });

            await tx.booking.updateMany({
                where: { stylistId: staffToDelete.id, status: { in: ['CONFIRMED', 'WALKIN'] } },
                data: { status: 'CANCELLED' }
            });

            await tx.stylist.delete({ where: { id: staffToDelete.id } });
            await tx.user.delete({ where: { id: staffToDelete.userId } });
        });

        res.json({ message: 'Staff member removed' });
    } catch (error) {
        console.error('Remove staff error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PATCH /api/stylist/hours — update working hours
router.patch('/hours', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { workStartTime, workEndTime, slotDurationMins } = req.body;

        const stylist = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
        });

        if (!stylist) {
            res.status(404).json({ error: 'Stylist profile not found' });
            return;
        }

        const updated = await prisma.stylist.update({
            where: { id: stylist.id },
            data: {
                ...(workStartTime && { workStartTime }),
                ...(workEndTime && { workEndTime }),
                ...(slotDurationMins && { slotDurationMins }),
            },
        });

        res.json({ stylist: updated });
    } catch (error) {
        console.error('Update hours error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/stylist/services — list stylist's services
router.get('/services', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const stylist = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
        });

        if (!stylist) {
            res.status(404).json({ error: 'Stylist profile not found' });
            return;
        }

        const services = await prisma.service.findMany({
            where: { stylistId: stylist.id },
            orderBy: { name: 'asc' },
        });

        res.json({ services });
    } catch (error) {
        console.error('Services error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/stylist/services — add a service
router.post('/services', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { name, durationMins, price, category } = req.body;

        const stylist = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
        });

        if (!stylist) {
            res.status(404).json({ error: 'Stylist profile not found' });
            return;
        }

        const service = await prisma.service.create({
            data: {
                name,
                durationMins: durationMins || 30,
                price: price || 0,
                category: category || 'MEN',
                salonId: stylist.salonId,
                stylistId: stylist.id,
            },
        });

        res.status(201).json({ service });
    } catch (error) {
        console.error('Add service error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/stylist/walkin — mark a walk-in booking
router.post('/walkin', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { serviceId, date, startTime, endTime, customerName } = req.body;

        const stylist = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
        });

        if (!stylist) {
            res.status(404).json({ error: 'Stylist profile not found' });
            return;
        }

        const service = await prisma.service.findUnique({ where: { id: serviceId } });
        if (!service) {
            res.status(404).json({ error: 'Service not found' });
            return;
        }

        // Create walkin booking under the stylist's own user as placeholder customer
        const booking = await prisma.$transaction(async (tx) => {
            const conflict = await tx.booking.findFirst({
                where: {
                    stylistId: stylist.id,
                    date,
                    status: { in: ['CONFIRMED', 'WALKIN'] },
                    AND: [
                        { startTime: { lt: endTime } },
                        { endTime: { gt: startTime } },
                    ],
                },
            });

            if (conflict) {
                throw new Error('SLOT_CONFLICT');
            }

            return tx.booking.create({
                data: {
                    customerId: req.user!.id,
                    stylistId: stylist.id,
                    serviceId,
                    salonId: stylist.salonId,
                    date,
                    startTime,
                    endTime,
                    type: 'STANDARD',
                    status: 'WALKIN',
                    totalPrice: service.price,
                },
                include: { service: true },
            });
        });

        res.status(201).json({ booking });
    } catch (error: any) {
        if (error.message === 'SLOT_CONFLICT') {
            res.status(409).json({ error: 'Time slot conflicts with existing booking' });
            return;
        }
        console.error('Walk-in error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PATCH /api/stylist/bookings/:id/cancel — cancel a booking as a stylist
router.patch('/bookings/:id/cancel', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const stylist = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
        });

        if (!stylist) {
            res.status(404).json({ error: 'Stylist profile not found' });
            return;
        }

        const booking = await prisma.booking.findUnique({
            where: { id: req.params.id },
        });

        if (!booking || booking.stylistId !== stylist.id) {
            res.status(404).json({ error: 'Booking not found' });
            return;
        }

        if (!['CONFIRMED', 'WALKIN'].includes(booking.status)) {
            res.status(400).json({ error: 'Only confirmed/walk-in bookings can be cancelled' });
            return;
        }

        const updated = await prisma.booking.update({
            where: { id: req.params.id },
            data: { status: 'CANCELLED' },
        });

        // Notify customer
        if (booking.customerId !== req.user!.id) {
            await prisma.notification.create({
                data: {
                    userId: booking.customerId,
                    message: `Your booking on ${booking.date} at ${booking.startTime} was cancelled by the stylist`,
                },
            });
        }

        res.json({ booking: updated });
    } catch (error) {
        console.error('Cancel booking error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PATCH /api/stylist/bookings/:id/complete — mark a booking as completed
router.patch('/bookings/:id/complete', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const stylist = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
        });

        if (!stylist) {
            res.status(404).json({ error: 'Stylist profile not found' });
            return;
        }

        const booking = await prisma.booking.findUnique({
            where: { id: req.params.id },
        });

        if (!booking || booking.stylistId !== stylist.id) {
            res.status(404).json({ error: 'Booking not found' });
            return;
        }

        const updated = await prisma.booking.update({
            where: { id: req.params.id },
            data: { status: 'COMPLETED' },
        });

        res.json({ booking: updated });
    } catch (error) {
        console.error('Complete booking error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export { router as stylistRouter };
