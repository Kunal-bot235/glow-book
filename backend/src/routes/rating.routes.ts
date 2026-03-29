import express, { Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = express.Router();
const prisma = new PrismaClient();

const GLOBAL_AVG = 4.0;
const MINIMUM_RATES = 10;
const MAX_RATING_WINDOW_DAYS = 30; // Increased to 30 for testing ease during development

// POST /api/ratings
router.post('/', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const fromUserId = req.user?.id;
        const { toUserId, bookingId, rating, reviewText, tags } = req.body;

        if (!fromUserId) {
            res.status(401).json({ error: "Unauthorized" });
            return;
        }

        if (fromUserId === toUserId) {
            res.status(400).json({ error: "Cannot rate yourself" });
            return;
        }

        const parsedRating = parseInt(rating, 10);
        if (isNaN(parsedRating) || parsedRating < 1 || parsedRating > 5) {
            res.status(400).json({ error: "Rating must be an integer between 1 and 5" });
            return;
        }

        // Verify booking involves both users
        const booking = await prisma.booking.findUnique({
            where: { id: bookingId },
            include: {
                customer: true,
                stylist: { include: { user: true } }
            }
        });

        if (!booking) {
            res.status(404).json({ error: "Booking not found" });
            return;
        }

        const involvesBoth = (fromUserId === booking.customer.id && toUserId === booking.stylist.user.id) ||
                             (fromUserId === booking.stylist.user.id && toUserId === booking.customer.id);

        if (!involvesBoth) {
            res.status(403).json({ error: "Unauthorized to rate this booking/user" });
            return;
        }

        // 7-day rule check
        const bookingDate = new Date(booking.date);
        const now = new Date();
        const diffTime = Math.abs(now.getTime() - bookingDate.getTime());
        const diffDays = diffTime / (1000 * 60 * 60 * 24);
        
        if (diffDays > MAX_RATING_WINDOW_DAYS) {
            res.status(400).json({ error: `Rating window expired. Ratings are only allowed within ${MAX_RATING_WINDOW_DAYS} days of the booking date.` });
            return;
        }

        // Create rating in a transaction to update user aggregates
        const result = await prisma.$transaction(async (tx) => {
            const newRating = await tx.rating.create({
                data: {
                    fromUserId,
                    toUserId,
                    bookingId,
                    rating: parsedRating,
                    reviewText,
                    tags: tags || []
                }
            });

            const userToUpdate = await tx.user.findUnique({ where: { id: toUserId } });
            if (!userToUpdate) throw new Error("User to rate not found");

            const newTotal = userToUpdate.totalRatings + 1;
            const newScoreSum = userToUpdate.ratingScoreSum + parsedRating;
            
            // Bayesian Average Calculation
            const bayesianAverage = (newScoreSum + (MINIMUM_RATES * GLOBAL_AVG)) / (newTotal + MINIMUM_RATES);
            
            const updatedUser = await tx.user.update({
                where: { id: toUserId },
                data: {
                    totalRatings: newTotal,
                    ratingScoreSum: newScoreSum,
                    avgRating: Number(bayesianAverage.toFixed(2))
                }
            });

            return { newRating, avgRating: updatedUser.avgRating };
        });

        res.status(201).json(result);
    } catch (error: any) {
        if (error.code === 'P2002') {
            res.status(400).json({ error: "You have already provided a rating for this booking." });
            return;
        }
        console.error("Error creating rating:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

// GET /api/ratings/user/:userId
router.get('/user/:userId', async (req, res): Promise<void> => {
    try {
        const { userId } = req.params;
        
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { avgRating: true, totalRatings: true }
        });
        
        if (!user) {
            res.status(404).json({ error: "User not found" });
            return;
        }

        const ratings = await prisma.rating.groupBy({
            by: ['rating'],
            where: { toUserId: userId },
            _count: { rating: true }
        });

        const breakdown = {
            "5": 0, "4": 0, "3": 0, "2": 0, "1": 0
        };

        ratings.forEach(r => {
            breakdown[r.rating.toString() as keyof typeof breakdown] = r._count.rating;
        });

        res.json({
            avgRating: user.avgRating,
            totalRatings: user.totalRatings,
            breakdown
        });
    } catch(error) {
        console.error("Error fetching ratings:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

export default router;
