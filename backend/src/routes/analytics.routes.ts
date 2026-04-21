import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest, authenticateToken, requireRole } from '../middleware/auth';
import { requireFeature } from '../middleware/featureGate';

const prisma = new PrismaClient();
const router = Router();

// Ensure basic middleware applied to all routes
router.use(authenticateToken);
router.use(requireRole('STYLIST', 'ADMIN'));
router.use(requireFeature('customerAnalytics'));

// GET /api/analytics/overview
router.get('/overview', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const stylist = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
        });

        if (!stylist?.salonId) {
            res.status(404).json({ error: 'Salon not found.' });
            return;
        }

        const now = new Date();
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(now.getDate() - 30);

        const bookings = await prisma.booking.findMany({
            where: {
                salonId: stylist.salonId,
                status: 'COMPLETED',
                createdAt: { gte: thirtyDaysAgo }
            },
            select: { totalPrice: true, customerId: true, date: true }
        });

        const totalRevenue = bookings.reduce((sum, b) => sum + b.totalPrice, 0);
        const uniqueCustomers = new Set(bookings.map(b => b.customerId)).size;

        // Generate daily trends
        const trendsMap: Record<string, number> = {};
        const formatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' });
        
        for(let i=29; i>=0; i--) {
            const d = new Date();
            // Need to shift the IST date properly without strictly relying on local server Date manipulation
            // Best is to adjust milliseconds then format
            d.setTime(d.getTime() - i * 24 * 60 * 60 * 1000);
            const dateStr = formatter.format(d);
            trendsMap[dateStr] = 0;
        }

        bookings.forEach(b => {
             if (trendsMap[b.date] !== undefined) {
                 trendsMap[b.date] += b.totalPrice;
             }
        });

        const trends = Object.keys(trendsMap).map(date => ({
             date: date.substring(5), // MM-DD
             revenue: trendsMap[date]
        }));

        res.json({
            totalBookings30d: bookings.length,
            totalRevenue30d: totalRevenue,
            uniqueCustomers30d: uniqueCustomers,
            trends
        });
    } catch (error) {
        console.error('Analytics overview error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export { router as analyticsRouter };
