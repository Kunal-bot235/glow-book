import { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from './auth';

const prisma = new PrismaClient();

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

export function requireFeature(featureName: string) {
    return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
        try {
            if (!req.user) {
                res.status(401).json({ error: 'Not authenticated' });
                return;
            }

            const stylist = await prisma.stylist.findUnique({
                where: { userId: req.user.id },
                include: { salon: true },
            });

            if (!stylist?.salon) {
                res.status(404).json({ error: 'Salon not found' });
                return;
            }

            const salon = stylist.salon;
            let hasFeature = false;
            
            // Try fetching from the snapshot
            try {
                if (salon.featuresEnabled && typeof salon.featuresEnabled === 'object') {
                    const features = salon.featuresEnabled as Record<string, boolean>;
                    hasFeature = !!features[featureName];
                }
            } catch (e) {
                // fall back to default
            }

            // Fallback to evaluating based on the current plan
            if (!hasFeature) {
                const planFeatures = PLAN_FEATURES[salon.subscriptionPlan];
                if (planFeatures && planFeatures[featureName]) {
                    hasFeature = true;
                }
            }

            if (!hasFeature) {
                res.status(403).json({ 
                    error: 'Feature locked', 
                    message: `Please upgrade your subscription to access ${featureName}`
                });
                return;
            }

            next();
        } catch (error) {
            console.error('Feature gate error:', error);
            res.status(500).json({ error: 'Internal server error evaluating feature access' });
        }
    };
}
