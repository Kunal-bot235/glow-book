/**
 * Admin Routes — platform-wide controls for the admin user.
 *
 * Provides control over:
 *   - Convenience fee amount (₹5–₹10)
 *   - Promotional free period toggle
 *   - Plan pricing
 *   - Salon subscription monitoring
 *   - Featured listing management
 *   - Platform-wide statistics
 */
import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest, authenticateToken, requireRole } from '../middleware/auth';
import { getPlatformSettings } from '../lib/feeCalculator';

const prisma = new PrismaClient();
const router = Router();

const PLAN_FEATURES: Record<string, Record<string, boolean>> = {
    BASIC: {
        basicBookings: true,
        staffManagement: true,
        customerAnalytics: false,
        repeatCustomerHistory: false,
        priorityListing: false,
        featuredBadge: false,
    },
    PREMIUM: {
        basicBookings: true,
        staffManagement: true,
        customerAnalytics: true,
        repeatCustomerHistory: true,
        priorityListing: true,
        featuredBadge: false,
    },
    FEATURED: {
        basicBookings: true,
        staffManagement: true,
        customerAnalytics: true,
        repeatCustomerHistory: true,
        priorityListing: true,
        featuredBadge: true,
    },
};

const LISTING_PRIORITY: Record<string, number> = {
    BASIC: 2,
    PREMIUM: 3,
    FEATURED: 4,
};

// GET /api/admin/settings — get all platform settings
router.get('/settings', authenticateToken, requireRole('ADMIN'), async (_req: AuthRequest, res: Response): Promise<void> => {
    try {
        const settings = await getPlatformSettings();
        res.json({ settings });
    } catch (error) {
        console.error('Admin settings error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PATCH /api/admin/settings — update platform settings
router.patch('/settings', authenticateToken, requireRole('ADMIN'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const {
            userBookingFeeEnabled,
            convenienceFeeAmount,
            promotionalFreePeriodDays,
            starterPlanPrice,
            basicPlanPrice,
            premiumPlanPrice,
            featuredPlanPrice,
            defaultBufferTimeMins,
        } = req.body;

        // Validate convenience fee range (₹5–₹10)
        if (convenienceFeeAmount !== undefined) {
            if (convenienceFeeAmount < 5 || convenienceFeeAmount > 10) {
                res.status(400).json({ error: 'Convenience fee must be between ₹5 and ₹10' });
                return;
            }
        }

        const data: any = {};
        if (userBookingFeeEnabled !== undefined) data.userBookingFeeEnabled = userBookingFeeEnabled;
        if (convenienceFeeAmount !== undefined) data.convenienceFeeAmount = convenienceFeeAmount;
        if (promotionalFreePeriodDays !== undefined) data.promotionalFreePeriodDays = promotionalFreePeriodDays;
        if (starterPlanPrice !== undefined) data.starterPlanPrice = starterPlanPrice;
        if (basicPlanPrice !== undefined) data.basicPlanPrice = basicPlanPrice;
        if (premiumPlanPrice !== undefined) data.premiumPlanPrice = premiumPlanPrice;
        if (featuredPlanPrice !== undefined) data.featuredPlanPrice = featuredPlanPrice;
        if (defaultBufferTimeMins !== undefined) data.defaultBufferTimeMins = defaultBufferTimeMins;

        const settings = await prisma.platformSettings.upsert({
            where: { id: 'singleton' },
            update: data,
            create: { id: 'singleton', ...data },
        });

        res.json({ settings, message: 'Settings updated successfully' });
    } catch (error) {
        console.error('Update settings error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/admin/subscriptions — view all salon subscriptions
router.get('/subscriptions', authenticateToken, requireRole('ADMIN'), async (_req: AuthRequest, res: Response): Promise<void> => {
    try {
        const salons = await prisma.salon.findMany({
            select: {
                id: true,
                name: true,
                city: true,
                subscriptionPlan: true,
                subscriptionStatus: true,
                subscriptionStartDate: true,
                subscriptionEndDate: true,
                isFeatured: true,
                featuresEnabled: true,
                listingPriority: true,
                _count: { select: { bookings: true, stylists: true } },
            },
            orderBy: { createdAt: 'desc' },
        });

        res.json({ salons });
    } catch (error) {
        console.error('Admin subscriptions error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/admin/stats — platform-wide analytics
router.get('/stats', authenticateToken, requireRole('ADMIN'), async (_req: AuthRequest, res: Response): Promise<void> => {
    try {
        const [
            totalSalons,
            activeSalons,
            totalUsers,
            totalBookings,
            completedBookings,
            totalFeesCollected,
        ] = await Promise.all([
            prisma.salon.count(),
            prisma.salon.count({ where: { subscriptionStatus: { in: ['ACTIVE', 'TRIAL'] } } }),
            prisma.user.count({ where: { role: 'CUSTOMER' } }),
            prisma.booking.count(),
            prisma.booking.count({ where: { status: 'COMPLETED' } }),
            prisma.booking.aggregate({
                _sum: { bookingFeeAmount: true },
                where: { bookingFeePaid: true },
            }),
        ]);

        // Subscription plan breakdown
        const planBreakdown = await prisma.salon.groupBy({
            by: ['subscriptionPlan'],
            _count: true,
        });

        res.json({
            stats: {
                totalSalons,
                activeSalons,
                totalUsers,
                totalBookings,
                completedBookings,
                totalFeesCollected: totalFeesCollected._sum.bookingFeeAmount || 0,
                planBreakdown: planBreakdown.reduce((acc: any, item) => {
                    acc[item.subscriptionPlan] = item._count;
                    return acc;
                }, {}),
            },
        });
    } catch (error) {
        console.error('Admin stats error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PATCH /api/admin/salons/:id/feature — toggle featured status
router.patch('/salons/:id/feature', authenticateToken, requireRole('ADMIN'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const salon = await prisma.salon.findUnique({ where: { id: req.params.id } });
        if (!salon) {
            res.status(404).json({ error: 'Salon not found' });
            return;
        }

        const nextFeatured = !salon.isFeatured;
        const effectivePlan = nextFeatured ? 'FEATURED' : salon.subscriptionPlan === 'FEATURED' ? 'PREMIUM' : salon.subscriptionPlan;

        const updated = await prisma.salon.update({
            where: { id: req.params.id },
            data: {
                isFeatured: nextFeatured,
                subscriptionPlan: nextFeatured || salon.subscriptionPlan === 'FEATURED' ? effectivePlan : undefined,
                featuresEnabled: nextFeatured ? PLAN_FEATURES.FEATURED : PLAN_FEATURES[effectivePlan] || PLAN_FEATURES.BASIC,
                listingPriority: nextFeatured ? LISTING_PRIORITY.FEATURED : LISTING_PRIORITY[effectivePlan] || 1,
            },
        });

        res.json({
            salon: { id: updated.id, name: updated.name, isFeatured: updated.isFeatured, subscriptionPlan: updated.subscriptionPlan },
            message: updated.isFeatured ? 'Salon marked as featured' : 'Featured status removed',
        });
    } catch (error) {
        console.error('Toggle featured error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PATCH /api/admin/salons/:id/subscription — update salon expiry and status
router.patch('/salons/:id/subscription', authenticateToken, requireRole('ADMIN'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const salon = await prisma.salon.findUnique({ where: { id: req.params.id } });
        if (!salon) {
            res.status(404).json({ error: 'Salon not found' });
            return;
        }

        const { subscriptionEndDate, subscriptionStatus } = req.body;
        const updateData: any = {};

        if (subscriptionEndDate !== undefined) {
            if (subscriptionEndDate === null || subscriptionEndDate === '') {
                updateData.subscriptionEndDate = null;
            } else {
                const parsedDate = new Date(subscriptionEndDate);
                if (Number.isNaN(parsedDate.getTime())) {
                    res.status(400).json({ error: 'Invalid subscription end date' });
                    return;
                }
                updateData.subscriptionEndDate = parsedDate;
            }
        }

        if (subscriptionStatus !== undefined) {
            updateData.subscriptionStatus = subscriptionStatus;
        }

        const updated = await prisma.salon.update({
            where: { id: req.params.id },
            data: updateData,
        });

        res.json({
            salon: { id: updated.id, subscriptionEndDate: updated.subscriptionEndDate, subscriptionStatus: updated.subscriptionStatus },
            message: 'Subscription updated successfully',
        });
    } catch (error) {
        console.error('Update salon subscription error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export { router as adminRouter };
