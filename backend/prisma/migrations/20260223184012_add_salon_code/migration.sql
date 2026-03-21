/*
  Warnings:

  - A unique constraint covering the columns `[salonCode]` on the table `Salon` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Salon" ADD COLUMN     "salonCode" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Salon_salonCode_key" ON "Salon"("salonCode");
