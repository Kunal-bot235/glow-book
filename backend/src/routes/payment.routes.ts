import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest, authenticateToken, requireRole } from '../middleware/auth';
import Razorpay from 'razorpay';
import crypto from 'crypto';

const prisma = new PrismaClient();
const router = Router();

// Platform fee: flat ₹10 per transaction
const PLATFORM_FEE = 10;

// Lazy initialization so the server doesn't crash on boot if env vars are missing
const getRazorpay = () => {
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
        throw new Error('Razorpay keys are not configured in environment variables');
    }
    return new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
};

// POST /api/payments/create-order — create a Razorpay order
router.post('/create-order', authenticateToken, requireRole('CUSTOMER'), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { amount, stylistId } = req.body;

        if (!amount || amount <= 0) {
            res.status(400).json({ error: 'Valid amount is required' });
            return;
        }

        // Calculate fee breakdown
        const totalAmount = Number(amount);
        const platformFee = PLATFORM_FEE;
        const stylistPayout = totalAmount - platformFee;

        // Fetch stylist bank details if stylistId provided
        let hasBankDetails = false;
        if (stylistId) {
            const stylist = await prisma.stylist.findUnique({
                where: { id: stylistId },
                include: { bankDetails: true },
            });
            hasBankDetails = !!stylist?.bankDetails;
        }

        const options = {
            amount: Math.round(totalAmount * 100), // Razorpay expects paise (1 INR = 100 paise)
            currency: 'INR',
            receipt: `receipt_${Date.now()}`,
            notes: {
                userId: req.user!.id,
                stylistId: stylistId || '',
                platformFee: platformFee.toString(),
                stylistPayout: stylistPayout.toString(),
            },
        };

        const razorpay = getRazorpay();
        const order = await razorpay.orders.create(options);

        res.json({
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            keyId: process.env.RAZORPAY_KEY_ID,
            feeBreakdown: {
                totalAmount,
                platformFee,
                stylistPayout,
                hasBankDetails,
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

// GET /api/payments/fee-breakdown — get platform fee for a given amount
router.get('/fee-breakdown', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const amount = Number(req.query.amount);
        if (!amount || amount <= 0) {
            res.status(400).json({ error: 'Valid amount is required' });
            return;
        }

        res.json({
            totalAmount: amount,
            platformFee: PLATFORM_FEE,
            stylistPayout: amount - PLATFORM_FEE,
        });
    } catch (error) {
        console.error('Fee breakdown error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export { router as paymentRouter };
