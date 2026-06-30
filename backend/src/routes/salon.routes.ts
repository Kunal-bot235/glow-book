import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const router = Router();

// GET /api/salons — list salons with filtering, featured salons first
router.get('/', async (req: Request, res: Response): Promise<void> => {
    try {
        const { city, search, forMen, forWomen, forKids } = req.query;

        const where: any = {};

        if (city && typeof city === 'string') {
            where.city = { contains: city, mode: 'insensitive' };
        }

        if (search && typeof search === 'string') {
            where.name = { contains: search, mode: 'insensitive' };
        }

        if (forMen === 'true') where.forMen = true;
        if (forWomen === 'true') where.forWomen = true;
        if (forKids === 'true') where.forKids = true;

        const salons = await prisma.salon.findMany({
            where,
            include: {
                stylists: {
                    select: {
                        id: true, specialization: true, description: true, workStartTime: true, workEndTime: true,
                        bufferTimeMins: true,
                        user: { select: { avgRating: true, totalRatings: true } },
                    },
                },
                services: {
                    select: { id: true, name: true, price: true, durationMins: true, category: true },
                },
                _count: {
                    select: { bookings: true },
                },
            },
            // Featured salons appear first, then by rating
            orderBy: [
                { listingPriority: 'desc' },
                { isFeatured: 'desc' },
                { rating: 'desc' },
            ],
        });

        const salonsWithRatings = salons.map(salon => {
            const stylistsWithRating = salon.stylists.filter((s: any) => s.user.totalRatings > 0);
            let dynamicRating = 0.0;
            let totalReviews = 0;

            if (stylistsWithRating.length > 0) {
                const sum = stylistsWithRating.reduce((acc: number, curr: any) => acc + (curr.user.avgRating * curr.user.totalRatings), 0);
                totalReviews = stylistsWithRating.reduce((acc: number, curr: any) => acc + curr.user.totalRatings, 0);
                dynamicRating = Number((sum / totalReviews).toFixed(1));
            }
            return {
                ...salon,
                rating: dynamicRating,
                totalReviews,
            };
        });

        res.json({ salons: salonsWithRatings });
    } catch (error) {
        console.error('List salons error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/salons/:id — salon detail
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
    try {
        const salon = await prisma.salon.findUnique({
            where: { id: req.params.id },
            include: {
                stylists: {
                    include: {
                        user: { select: { name: true, email: true, avgRating: true, totalRatings: true } },
                        services: true,
                    },
                },
                services: true,
            },
        });

        if (!salon) {
            res.status(404).json({ error: 'Salon not found' });
            return;
        }

        let dynamicRating = 0.0;
        let totalReviews = 0;
        const stylistsWithRating = salon.stylists.filter((s: any) => s.user.totalRatings > 0);
        if (stylistsWithRating.length > 0) {
            const sum = stylistsWithRating.reduce((acc: number, curr: any) => acc + (curr.user.avgRating * curr.user.totalRatings), 0);
            totalReviews = stylistsWithRating.reduce((acc: number, curr: any) => acc + curr.user.totalRatings, 0);
            dynamicRating = Number((sum / totalReviews).toFixed(1));
        }

        res.json({
            salon: {
                ...salon,
                rating: dynamicRating,
                totalReviews,
            },
        });
    } catch (error) {
        console.error('Salon detail error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export { router as salonRouter };
