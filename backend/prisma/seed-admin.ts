/**
 * Seed script — creates the PlatformSettings singleton and an admin user.
 *
 * Run:  npx ts-node prisma/seed-admin.ts
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Seeding platform settings and admin user...');

    // ─── 1. Platform Settings (singleton) ───
    await prisma.platformSettings.upsert({
        where: { id: 'singleton' },
        update: {},
        create: {
            id: 'singleton',
            userBookingFeeEnabled: false,       // Start with fees disabled (promo period)
            convenienceFeeAmount: 5.0,           // ₹5 default
            promotionalFreePeriodDays: 30,       // 1 month free
            platformLaunchDate: new Date(),      // Now
            starterPlanPrice: 99,
            basicPlanPrice: 299,
            premiumPlanPrice: 699,
            featuredPlanPrice: 1499,
            defaultBufferTimeMins: 5,
        },
    });
    console.log('  ✅ PlatformSettings created');

    // ─── 2. Admin User ───
    const adminEmail = 'admin@glowbook.in';
    const adminPassword = await bcrypt.hash('admin123', 12);

    await prisma.user.upsert({
        where: { email: adminEmail },
        update: {},
        create: {
            email: adminEmail,
            password: adminPassword,
            name: 'Platform Admin',
            role: 'ADMIN',
            city: 'Mumbai',
        },
    });
    console.log(`  ✅ Admin user created: ${adminEmail} / admin123`);

    console.log('\n🎉 Seeding complete!');
}

main()
    .catch((e) => {
        console.error('Seed error:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
