/*
  Warnings:

  - A unique constraint covering the columns `[name,address]` on the table `Salon` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateTable
CREATE TABLE "Invite" (
    "id" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "otp" TEXT NOT NULL,
    "salonId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "used" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Invite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Invite_phone_key" ON "Invite"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "Salon_name_address_key" ON "Salon"("name", "address");
