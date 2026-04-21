/**
 * Fee Calculator — determines if a user should pay a convenience fee.
 *
 * Logic:
 *   1. Read PlatformSettings (singleton)
 *   2. If userBookingFeeEnabled is false → always free
 *   3. If user registered within the promotional free period → free
 *   4. Otherwise → charge convenienceFeeAmount
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface BookingFeeResult {
    feeRequired: boolean;
    feeAmount: number;
    isPromoActive: boolean;       // True = platform is in the global promo window
    isUserInPromoWindow: boolean; // True = this specific user is within their free window
}

/**
 * Calculate whether a convenience fee should be charged for a booking.
 *
 * @param userId - The ID of the customer making the booking
 */
export async function calculateBookingFee(userId: string): Promise<BookingFeeResult> {
    // 1. Fetch platform settings
    const settings = await prisma.platformSettings.findUnique({
        where: { id: 'singleton' },
    });

    // If no settings exist, default to free (safety fallback)
    if (!settings) {
        return { feeRequired: false, feeAmount: 0, isPromoActive: true, isUserInPromoWindow: true };
    }

    // 2. Master toggle — if fees are disabled globally, always free
    if (!settings.userBookingFeeEnabled) {
        return { feeRequired: false, feeAmount: 0, isPromoActive: true, isUserInPromoWindow: true };
    }

    // 3. Check if platform is within its promotional free period
    const launchDate = new Date(settings.platformLaunchDate);
    const promoEndDate = new Date(launchDate);
    promoEndDate.setDate(promoEndDate.getDate() + settings.promotionalFreePeriodDays);
    const now = new Date();
    const isPromoActive = now < promoEndDate;

    if (isPromoActive) {
        return { feeRequired: false, feeAmount: 0, isPromoActive: true, isUserInPromoWindow: true };
    }

    // 4. Check if this specific user registered within the promo window
    //    (users who joined during the free period get their own 30-day window from registration)
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { createdAt: true },
    });

    if (user) {
        const userPromoEnd = new Date(user.createdAt);
        userPromoEnd.setDate(userPromoEnd.getDate() + settings.promotionalFreePeriodDays);
        if (now < userPromoEnd) {
            return { feeRequired: false, feeAmount: 0, isPromoActive: false, isUserInPromoWindow: true };
        }
    }

    // 5. Promo is over and user is past their free window → charge convenience fee
    return {
        feeRequired: true,
        feeAmount: settings.convenienceFeeAmount,
        isPromoActive: false,
        isUserInPromoWindow: false,
    };
}

/**
 * Get the current platform settings (for admin/display purposes).
 */
export async function getPlatformSettings() {
    let settings = await prisma.platformSettings.findUnique({
        where: { id: 'singleton' },
    });

    // Auto-create if missing
    if (!settings) {
        settings = await prisma.platformSettings.create({
            data: { id: 'singleton' },
        });
    }

    return settings;
}
