import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest, authenticateToken, requireRole } from '../middleware/auth';
import bcrypt from 'bcryptjs';
import twilio from 'twilio';
import { addSSEClient, notifyStylist, notifyCustomer } from '../lib/sse';

const prisma = new PrismaClient();
const router = Router();

// GET /api/stylist/dashboard — stylist's bookings
router.get('/dashboard', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const stylist = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
            include: { salon: true }
        });

        if (!stylist) {
            res.status(404).json({ error: 'Stylist profile not found' });
            return;
        }

        const today = new Date().toISOString().split('T')[0];

        const todayBookings = await prisma.booking.findMany({
            where: { stylistId: stylist.id, date: today },
            include: {
                customer: { select: { id: true, name: true, phone: true } },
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
                customer: { select: { id: true, name: true, phone: true } },
                service: true,
            },
            orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
            take: 20,
        });

        const upcomingEarnings = upcomingBookings.reduce((sum, b) => sum + Number(b.totalPrice), 0);
        const todayCompletedEarnings = todayBookings.filter(b => b.status === 'COMPLETED').reduce((sum, b) => sum + Number(b.totalPrice), 0);
        const totalEarnings = todayCompletedEarnings + upcomingEarnings;

        const stats = {
            todayTotal: todayBookings.length,
            todayConfirmed: todayBookings.filter(b => b.status === 'CONFIRMED').length,
            todayCompleted: todayBookings.filter(b => b.status === 'COMPLETED').length,
            todayCancelled: todayBookings.filter(b => b.status === 'CANCELLED').length,
            upcomingCount: upcomingBookings.length,
            totalEarnings: totalEarnings.toFixed(2),
        };

        res.json({ stylist, salon: stylist.salon, todayBookings, upcomingBookings, stats });
    } catch (error) {
        console.error('Dashboard error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/stylist/dashboard/stream — real-time dashboard updates
router.get('/dashboard/stream', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const stylist = await prisma.stylist.findUnique({
            where: { userId: req.user!.id }
        });

        if (!stylist) {
            res.status(404).json({ error: 'Stylist profile not found' });
            return;
        }

        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.flushHeaders(); // flush headers to establish SSE

        // Send an initial connected message
        res.write(`data: ${JSON.stringify({ message: 'Connected' })}\n\n`);

        addSSEClient(stylist.id, res);
    } catch (error) {
        console.error('SSE connection error:', error);
        res.status(500).end();
    }
});

// GET /api/stylist/salon-code — get salon's join code
router.get('/salon-code', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const admin = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
            include: { salon: true }
        });

        if (!admin || !admin.salon) {
            res.status(404).json({ error: 'Salon not found' });
            return;
        }

        res.json({ salonCode: admin.salon.salonCode });
    } catch (error) {
        console.error('Get salon code error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/stylist/salon-code — update salon's join code
router.post('/salon-code', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { code } = req.body;
        if (!code) {
            res.status(400).json({ error: 'Code is required' });
            return;
        }

        const admin = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
        });

        if (!admin || !admin.isSalonAdmin || !admin.salonId) {
            res.status(403).json({ error: 'Access denied' });
            return;
        }

        // Check if code is already taken by another salon
        const existing = await prisma.salon.findUnique({
            where: { salonCode: code }
        });

        if (existing && existing.id !== admin.salonId) {
            res.status(409).json({ error: 'This Salon Code is already taken' });
            return;
        }

        const updated = await prisma.salon.update({
            where: { id: admin.salonId },
            data: { salonCode: code }
        });

        res.json({ message: 'Salon code updated successfully', salonCode: updated.salonCode });
    } catch (error) {
        console.error('Update salon code error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/stylist/staff — list salon staff and pending invites
router.get('/staff', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const stylist = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
        });

        if (!stylist) {
            res.status(404).json({ error: 'Stylist profile not found' });
            return;
        }

        const staff = await prisma.stylist.findMany({
            where: { salonId: stylist.salonId },
            include: {
                user: { select: { id: true, name: true, email: true, phone: true } },
            }
        });

        const invites = await prisma.invite.findMany({
            where: { salonId: stylist.salonId!, used: false, expiresAt: { gt: new Date() } }
        });

        res.json({ staff, invites });
    } catch (error) {
        console.error('Staff list error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/stylist/staff — invite new staff members
router.post('/staff', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { phone } = req.body;

        if (!phone) {
            res.status(400).json({ error: 'Phone number is required' });
            return;
        }

        const admin = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
        });

        if (!admin || !admin.isSalonAdmin || !admin.salonId) {
            res.status(403).json({ error: 'Access denied' });
            return;
        }

        const existingUser = await prisma.user.findFirst({ where: { phone } });
        if (existingUser) {
            res.status(409).json({ error: 'Phone already registered to a user' });
            return;
        }

        // Generate 6-digit OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();

        // Expire in 24 hours
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 24);

        // Upsert invite
        const invite = await prisma.invite.upsert({
            where: { phone },
            update: { otp, salonId: admin.salonId, expiresAt, used: false },
            create: { phone, otp, salonId: admin.salonId, expiresAt }
        });

        // Dispatch SMS Notification
        if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_PHONE_NUMBER) {
            try {
                const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
                await client.messages.create({
                    body: `You're invited to join GlowBook! Your Salon Code is ${otp}. Register here: ${process.env.FRONTEND_URL || 'http://localhost:3000'}/register`,
                    from: process.env.TWILIO_PHONE_NUMBER,
                    to: phone
                });
                console.log(`[Twilio] SMS successfully sent to ${phone}`);
            } catch (err: any) {
                console.error('[Twilio] Failed to send SMS:', err.message);
                res.status(500).json({ error: 'Invite generated but Twilio failed to send SMS. Ensure your .env keys are correct.' });
                return;
            }
        } else {
            console.log(`[Twilio Mock] Sending SMS to ${phone}: "You're invited to GlowBook! Your Salon Code is ${otp}"`);
        }

        res.status(201).json({ message: 'Invited staff successfully (Check SMS/Logs for Salon Code)', invite });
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
            await tx.service.deleteMany({
                where: { stylistId: staffToDelete.id }
            });

            await tx.booking.deleteMany({
                where: { stylistId: staffToDelete.id }
            });

            if (staffToDelete.user.phone) {
                await tx.invite.deleteMany({
                    where: { phone: staffToDelete.user.phone }
                });
            }

            await tx.stylist.delete({ where: { id: staffToDelete.id } });
            await tx.user.delete({ where: { id: staffToDelete.userId } });
        });

        res.json({ message: 'Staff member removed' });
    } catch (error) {
        console.error('Remove staff error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /api/stylist/invites/:id — Cancel a pending invite
router.delete('/invites/:id', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const admin = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
        });

        if (!admin || !admin.isSalonAdmin) {
            res.status(403).json({ error: 'Access denied' });
            return;
        }

        const invite = await prisma.invite.findUnique({
            where: { id: req.params.id }
        });

        if (!invite || invite.salonId !== admin.salonId) {
            res.status(404).json({ error: 'Invite not found' });
            return;
        }

        await prisma.invite.delete({ where: { id: req.params.id } });
        res.json({ message: 'Invite removed' });
    } catch (error) {
        console.error('Remove invite error:', error);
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

        if (!stylist.salonId) {
            res.status(400).json({ error: 'Stylist must be associated with a salon to add services' });
            return;
        }

        if (price === undefined || price <= 0) {
            res.status(400).json({ error: 'Service price must be greater than 0' });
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

// DELETE /api/stylist/services/:id — remove a service
router.delete('/services/:id', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const stylist = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
        });

        if (!stylist) {
            res.status(404).json({ error: 'Stylist profile not found' });
            return;
        }

        const service = await prisma.service.findUnique({ where: { id: req.params.id } });
        if (!service || service.stylistId !== stylist.id) {
            res.status(404).json({ error: 'Service not found' });
            return;
        }

        await prisma.service.delete({ where: { id: req.params.id } });

        res.json({ message: 'Service removed successfully' });
    } catch (error) {
        console.error('Remove service error:', error);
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

        notifyStylist(stylist.id, 'dashboardUpdate', { type: 'BOOKING_CANCELLED', bookingId: updated.id });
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
            include: { customer: true, stylist: { include: { user: true } } }
        });

        notifyStylist(stylist.id, 'dashboardUpdate', { type: 'BOOKING_COMPLETED', bookingId: updated.id });
        notifyCustomer(updated.customerId, 'bookingUpdate', { type: 'COMPLETED', booking: updated });
        res.json({ booking: updated });
    } catch (error) {
        console.error('Complete booking error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/stylist/bank-details — get stylist's bank details
router.get('/bank-details', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const stylist = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
            include: { bankDetails: true },
        });

        if (!stylist) {
            res.status(404).json({ error: 'Stylist profile not found' });
            return;
        }

        if (!stylist.bankDetails) {
            res.json({ bankDetails: null });
            return;
        }

        // Mask account number for security (show last 4 digits)
        const masked = {
            ...stylist.bankDetails,
            accountNumber: '****' + stylist.bankDetails.accountNumber.slice(-4),
        };

        res.json({ bankDetails: masked });
    } catch (error) {
        console.error('Get bank details error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PATCH /api/stylist/bank-details — update bank details (salon admin only)
router.patch('/bank-details', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { accountHolderName, accountNumber, ifscCode, bankName } = req.body;

        const stylist = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
        });

        if (!stylist) {
            res.status(404).json({ error: 'Stylist profile not found' });
            return;
        }

        if (!stylist.isSalonAdmin) {
            res.status(403).json({ error: 'Only salon admins can update bank details' });
            return;
        }

        if (!accountHolderName || !accountNumber || !ifscCode || !bankName) {
            res.status(400).json({ error: 'All bank detail fields are required' });
            return;
        }

        // Validate IFSC
        if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscCode.toUpperCase())) {
            res.status(400).json({ error: 'Invalid IFSC code format' });
            return;
        }

        const bankDetails = await prisma.bankDetails.upsert({
            where: { stylistId: stylist.id },
            update: {
                accountHolderName,
                accountNumber,
                ifscCode: ifscCode.toUpperCase(),
                bankName,
            },
            create: {
                stylistId: stylist.id,
                accountHolderName,
                accountNumber,
                ifscCode: ifscCode.toUpperCase(),
                bankName,
            },
        });

        // Mask account number in response
        res.json({
            message: 'Bank details updated successfully',
            bankDetails: {
                ...bankDetails,
                accountNumber: '****' + bankDetails.accountNumber.slice(-4),
            },
        });
    } catch (error) {
        console.error('Update bank details error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export { router as stylistRouter };
