/**
 * Subscription Routes — salon plan management.
 *
 * Salons subscribe to plans: STARTER (₹99) | BASIC (₹299) | PREMIUM (₹699) | FEATURED (₹1499)
 * First 3 months of STARTER is an onboarding offer.
 */
import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest, authenticateToken, requireRole } from '../middleware/auth';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import { getPlatformSettings } from '../lib/feeCalculator';

const prisma = new PrismaClient();
const router = Router();

const getRazorpay = (): Razorpay | null => {
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
        return null;
    }
    return new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
};

// Plan feature definitions
const PLAN_FEATURES: Record<string, Record<string, boolean>> = {
    STARTER: {
        basicBookings: true,
        staffManagement: true,
        customerAnalytics: false,
        repeatCustomerHistory: false,
        priorityListing: false,
        featuredBadge: false,
    },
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

// GET /api/subscriptions/plans — list available plans with pricing
router.get('/plans', async (_req, res: Response): Promise<void> => {
    try {
        const settings = await getPlatformSettings();
        const plans = [
            {
                id: 'STARTER',
                name: 'Starter',
                price: settings.starterPlanPrice,
                description: 'Perfect for new salons – ₹99/month (first 3 months onboarding offer)',
                features: PLAN_FEATURES.STARTER,
                highlight: 'Onboarding Offer',
            },
            {
                id: 'BASIC',
                name: 'Basic',
                price: settings.basicPlanPrice,
                description: 'Essential tools for growing salons',
                features: PLAN_FEATURES.BASIC,
            },
            {
                id: 'PREMIUM',
                name: 'Premium',
                price: settings.premiumPlanPrice,
                description: 'Advanced analytics and priority listing',
                features: PLAN_FEATURES.PREMIUM,
                highlight: 'Most Popular',
            },
            {
                id: 'FEATURED',
                name: 'Featured',
                price: settings.featuredPlanPrice,
                description: 'Maximum exposure with featured badge and top placement',
                features: PLAN_FEATURES.FEATURED,
                highlight: 'Best Value',
            },
        ];
        res.json({ plans });
    } catch (error) {
        console.error('Get plans error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/subscriptions/current — salon's active subscription
router.get('/current', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const stylist = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
            include: { salon: true },
        });

        if (!stylist?.salon) {
            res.status(404).json({ error: 'Salon not found' });
            return;
        }

        const salon = stylist.salon;
        const latestSub = await prisma.salonSubscription.findFirst({
            where: { salonId: salon.id },
            orderBy: { createdAt: 'desc' },
        });

        // Check if subscription is expired
        if (salon.subscriptionEndDate && new Date() > salon.subscriptionEndDate) {
            if (salon.subscriptionStatus !== 'EXPIRED') {
                await prisma.salon.update({
                    where: { id: salon.id },
                    data: { subscriptionStatus: 'EXPIRED', isFeatured: false },
                });
            }
        }

        res.json({
            subscription: {
                plan: salon.subscriptionPlan,
                status: salon.subscriptionStatus,
                startDate: salon.subscriptionStartDate,
                endDate: salon.subscriptionEndDate,
                features: PLAN_FEATURES[salon.subscriptionPlan] || PLAN_FEATURES.STARTER,
                latestPayment: latestSub,
            },
        });
    } catch (error) {
        console.error('Get subscription error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/subscriptions/create-order — create Razorpay order for subscription
router.post('/create-order', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { plan } = req.body;
        if (!plan || !['STARTER', 'BASIC', 'PREMIUM', 'FEATURED'].includes(plan)) {
            res.status(400).json({ error: 'Valid plan is required (STARTER, BASIC, PREMIUM, FEATURED)' });
            return;
        }

        const stylist = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
        });
        if (!stylist?.isSalonAdmin || !stylist.salonId) {
            res.status(403).json({ error: 'Only salon admins can manage subscriptions' });
            return;
        }

        const settings = await getPlatformSettings();
        const priceMap: Record<string, number> = {
            STARTER: settings.starterPlanPrice,
            BASIC: settings.basicPlanPrice,
            PREMIUM: settings.premiumPlanPrice,
            FEATURED: settings.featuredPlanPrice,
        };
        const amount = priceMap[plan];

        const razorpay = getRazorpay();
        if (!razorpay) {
            res.status(503).json({ error: 'Payment gateway is not configured. Please add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to your .env file.' });
            return;
        }
        const order = await razorpay.orders.create({
            amount: Math.round(amount * 100), // paise
            currency: 'INR',
            receipt: `sub_${stylist.salonId!.slice(0, 8)}_${Date.now()}`,
            notes: {
                salonId: stylist.salonId,
                plan,
                type: 'subscription',
            },
        });

        res.json({
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            keyId: process.env.RAZORPAY_KEY_ID,
            plan,
            planPrice: amount,
        });
    } catch (error: any) {
        console.error('Subscription order error:', error?.message || error);
        console.error('Full error:', JSON.stringify(error, null, 2));
        res.status(500).json({ error: error?.message || 'Failed to create subscription order', details: error?.error?.description || error?.statusCode || null });
    }
});

// POST /api/subscriptions/verify — verify payment and activate subscription
router.post('/verify', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature, plan } = req.body;

        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !plan) {
            res.status(400).json({ error: 'All verification fields and plan are required' });
            return;
        }

        // Verify signature
        const body = razorpay_order_id + '|' + razorpay_payment_id;
        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
            .update(body)
            .digest('hex');

        if (expectedSignature !== razorpay_signature) {
            res.status(400).json({ error: 'Payment verification failed' });
            return;
        }

        const stylist = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
        });
        if (!stylist?.salonId) {
            res.status(404).json({ error: 'Salon not found' });
            return;
        }

        // Calculate subscription period (1 month)
        const startDate = new Date();
        const endDate = new Date();
        endDate.setMonth(endDate.getMonth() + 1);

        const LISTING_PRIORITY: Record<string, number> = {
            STARTER: 1,
            BASIC: 2,
            PREMIUM: 3,
            FEATURED: 4,
        };

        // Activate subscription
        await prisma.$transaction(async (tx) => {
            // Create subscription record
            await tx.salonSubscription.create({
                data: {
                    salonId: stylist.salonId!,
                    plan,
                    status: 'ACTIVE',
                    startDate,
                    endDate,
                    razorpaySubId: razorpay_payment_id,
                },
            });

            // Update salon
            await tx.salon.update({
                where: { id: stylist.salonId! },
                data: {
                    subscriptionPlan: plan,
                    subscriptionStatus: 'ACTIVE',
                    subscriptionStartDate: startDate,
                    subscriptionEndDate: endDate,
                    featuresEnabled: PLAN_FEATURES[plan] || PLAN_FEATURES.STARTER,
                    isFeatured: plan === 'FEATURED',
                    listingPriority: LISTING_PRIORITY[plan] || 1,
                },
            });
        });

        res.json({
            verified: true,
            plan,
            startDate,
            endDate,
            message: `${plan} plan activated successfully!`,
        });
    } catch (error) {
        console.error('Subscription verify error:', error);
        res.status(500).json({ error: 'Failed to activate subscription' });
    }
});

// GET /api/subscriptions/history — subscription payment history
router.get('/history', authenticateToken, requireRole('STYLIST'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const stylist = await prisma.stylist.findUnique({
            where: { userId: req.user!.id },
        });
        if (!stylist?.salonId) {
            res.status(404).json({ error: 'Salon not found' });
            return;
        }

        const history = await prisma.salonSubscription.findMany({
            where: { salonId: stylist.salonId },
            orderBy: { createdAt: 'desc' },
            take: 20,
        });

        res.json({ history });
    } catch (error) {
        console.error('Subscription history error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export { router as subscriptionRouter };
