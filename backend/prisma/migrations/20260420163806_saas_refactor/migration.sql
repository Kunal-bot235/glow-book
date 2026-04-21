/*
  Warnings:

  - You are about to drop the `BankDetails` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "BankDetails" DROP CONSTRAINT "BankDetails_stylistId_fkey";

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "bookingFeeAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "bookingFeePaid" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "bufferTime" INTEGER,
ADD COLUMN     "feeWaivedDuringPromo" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "paymentMode" TEXT NOT NULL DEFAULT 'DIRECT',
ADD COLUMN     "serviceDuration" INTEGER,
ALTER COLUMN "paymentMethod" SET DEFAULT 'DIRECT';

-- AlterTable
ALTER TABLE "Salon" ADD COLUMN     "featuresEnabled" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "isFeatured" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "subscriptionEndDate" TIMESTAMP(3),
ADD COLUMN     "subscriptionPlan" TEXT NOT NULL DEFAULT 'STARTER',
ADD COLUMN     "subscriptionStartDate" TIMESTAMP(3),
ADD COLUMN     "subscriptionStatus" TEXT NOT NULL DEFAULT 'TRIAL';

-- AlterTable
ALTER TABLE "Stylist" ADD COLUMN     "bufferTimeMins" INTEGER NOT NULL DEFAULT 5;

-- DropTable
DROP TABLE "BankDetails";

-- CreateTable
CREATE TABLE "PlatformSettings" (
    "id" TEXT NOT NULL DEFAULT 'singleton',
    "userBookingFeeEnabled" BOOLEAN NOT NULL DEFAULT false,
    "convenienceFeeAmount" DOUBLE PRECISION NOT NULL DEFAULT 5.0,
    "promotionalFreePeriodDays" INTEGER NOT NULL DEFAULT 30,
    "platformLaunchDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "starterPlanPrice" DOUBLE PRECISION NOT NULL DEFAULT 99,
    "basicPlanPrice" DOUBLE PRECISION NOT NULL DEFAULT 299,
    "premiumPlanPrice" DOUBLE PRECISION NOT NULL DEFAULT 699,
    "featuredPlanPrice" DOUBLE PRECISION NOT NULL DEFAULT 1499,
    "defaultBufferTimeMins" INTEGER NOT NULL DEFAULT 5,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlatformSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SalonSubscription" (
    "id" TEXT NOT NULL,
    "salonId" TEXT NOT NULL,
    "plan" TEXT NOT NULL DEFAULT 'STARTER',
    "status" TEXT NOT NULL DEFAULT 'TRIAL',
    "startDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endDate" TIMESTAMP(3) NOT NULL,
    "razorpaySubId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SalonSubscription_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "SalonSubscription" ADD CONSTRAINT "SalonSubscription_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "Salon"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
