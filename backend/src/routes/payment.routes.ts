/**
 * Payment Routes — simplified for SaaS model.
 *
 * In the new model, Razorpay is ONLY used for:
 *   1. User convenience fee (₹5–₹10 after promo period)
 *   2. Salon subscription payments (handled in subscription.routes.ts)
 *
 * NO more payment splitting, linked accounts, or platform fee on service price.
 */
import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest, authenticateToken, requireRole } from '../middleware/auth';
import { calculateBookingFee } from '../lib/feeCalculator';
import Razorpay from 'razorpay';
import crypto from 'crypto';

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

// POST /api/payments/create-order — create Razorpay order for convenience fee
router.post('/create-order', authenticateToken, requireRole('CUSTOMER'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        // Calculate the convenience fee for this user
        const feeResult = await calculateBookingFee(req.user!.id);

        if (!feeResult.feeRequired || feeResult.feeAmount <= 0) {
            res.status(400).json({
                error: 'No convenience fee required — booking is free during promotional period',
                feeRequired: false,
            });
            return;
        }

        const amount = feeResult.feeAmount;

        const razorpay = getRazorpay();
        if (!razorpay) {
            res.status(503).json({ error: 'Payment gateway is not configured. Please add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to your .env file.' });
            return;
        }
        const order = await razorpay.orders.create({
            amount: Math.round(amount * 100), // Razorpay expects paise
            currency: 'INR',
            receipt: `fee_${req.user!.id.slice(0, 8)}_${Date.now()}`,
            notes: {
                userId: req.user!.id,
                type: 'convenience_fee',
                feeAmount: amount.toString(),
            },
        });

        res.json({
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            keyId: process.env.RAZORPAY_KEY_ID,
            feeBreakdown: {
                convenienceFee: amount,
                isPromoActive: feeResult.isPromoActive,
            },
        });
    } catch (error) {
        console.error('Create Razorpay order error:', error);
        res.status(500).json({ error: 'Failed to create payment order' });
    }
});

// POST /api/payments/verify — verify Razorpay payment signature
router.post('/verify', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
            res.status(400).json({ error: 'Payment verification fields are required' });
            return;
        }

        // Verify signature
        const body = razorpay_order_id + '|' + razorpay_payment_id;
        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
            .update(body)
            .digest('hex');

        if (expectedSignature !== razorpay_signature) {
            res.status(400).json({ error: 'Payment verification failed — invalid signature' });
            return;
        }

        res.json({
            verified: true,
            paymentId: razorpay_payment_id,
            orderId: razorpay_order_id,
        });
    } catch (error) {
        console.error('Verify payment error:', error);
        res.status(500).json({ error: 'Payment verification failed' });
    }
});

// GET /api/payments/fee-info — get current convenience fee info (public)
router.get('/fee-info', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const feeResult = await calculateBookingFee(req.user!.id);
        res.json(feeResult);
    } catch (error) {
        console.error('Fee info error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export { router as paymentRouter };
