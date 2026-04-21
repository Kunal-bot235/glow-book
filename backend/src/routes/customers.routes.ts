import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest, authenticateToken, requireRole } from '../middleware/auth';
import { requireFeature } from '../middleware/featureGate';

const prisma = new PrismaClient();
const router = Router();

router.use(authenticateToken);
router.use(requireRole('STYLIST', 'ADMIN'));
router.use(requireFeature('repeatCustomerHistory'));

// GET /api/customers/repeat
router.get('/repeat', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const stylist = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
        });

        if (!stylist?.salonId) {
            res.status(404).json({ error: 'Salon not found.' });
            return;
        }

        // Use grouping to find repeat customers
        const grouped = await prisma.booking.groupBy({
            by: ['customerId'],
            where: { salonId: stylist.salonId, status: 'COMPLETED' },
            _count: { id: true },
            _sum: { totalPrice: true },
            having: {
                id: { _count: { gt: 1 } } // At least 2 visits
            }
        });

        // Pull full user data
        const customerIds = grouped.map(g => g.customerId);
        const customers = await prisma.user.findMany({
            where: { id: { in: customerIds } },
            select: { id: true, name: true, phone: true, email: true }
        });

        const result = customers.map(c => {
            const stats = grouped.find(g => g.customerId === c.id);
            return {
                ...c,
                totalVisits: stats?._count.id || 0,
                totalSpent: stats?._sum.totalPrice || 0
            };
        });

        res.json({ repeatCustomers: result });
    } catch (error) {
        console.error('Repeat customers error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export { router as customersRouter };
