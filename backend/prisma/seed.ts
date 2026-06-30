import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Seeding database...');

    // Clean existing data
    await prisma.notification.deleteMany();
    await prisma.booking.deleteMany();
    await prisma.service.deleteMany();
    await prisma.stylist.deleteMany();
    await prisma.salonSubscription.deleteMany();
    await prisma.salon.deleteMany();
    await prisma.user.deleteMany();
    await prisma.platformSettings.deleteMany();

    // ── Create PlatformSettings (singleton) ──────────────────────
    await prisma.platformSettings.create({
        data: {
            id: 'singleton',
            userBookingFeeEnabled: false,
            convenienceFeeAmount: 5.0,
            promotionalFreePeriodDays: 30,
            basicPlanPrice: 299,
            premiumPlanPrice: 699,
            featuredPlanPrice: 1499,
            defaultBufferTimeMins: 5,
        },
    });

    const password = await bcrypt.hash('password123', 12);

    // ── Create Users ──────────────────────────────────────────────
    const customer1 = await prisma.user.create({
        data: { email: 'priya@example.com', password, name: 'Priya Sharma', role: 'CUSTOMER', phone: '9876543210', city: 'Mumbai' },
    });
    const customer2 = await prisma.user.create({
        data: { email: 'rahul@example.com', password, name: 'Rahul Patel', role: 'CUSTOMER', phone: '9876543211', city: 'Mumbai' },
    });
    const customer3 = await prisma.user.create({
        data: { email: 'anita@example.com', password, name: 'Anita Desai', role: 'CUSTOMER', phone: '9876543212', city: 'Delhi' },
    });

    const stylistUser1 = await prisma.user.create({
        data: { email: 'vikram@example.com', password, name: 'Vikram Singh', role: 'STYLIST', phone: '9876543220', city: 'Mumbai' },
    });
    const stylistUser2 = await prisma.user.create({
        data: { email: 'meena@example.com', password, name: 'Meena Kumari', role: 'STYLIST', phone: '9876543221', city: 'Mumbai' },
    });
    const stylistUser3 = await prisma.user.create({
        data: { email: 'arjun@example.com', password, name: 'Arjun Reddy', role: 'STYLIST', phone: '9876543222', city: 'Mumbai' },
    });
    const stylistUser4 = await prisma.user.create({
        data: { email: 'deepa@example.com', password, name: 'Deepa Nair', role: 'STYLIST', phone: '9876543223', city: 'Delhi' },
    });
    const stylistUser5 = await prisma.user.create({
        data: { email: 'rohan@example.com', password, name: 'Rohan Kapoor', role: 'STYLIST', phone: '9876543224', city: 'Delhi' },
    });
    const stylistUser6 = await prisma.user.create({
        data: { email: 'sumi@example.com', password, name: 'Sumi Verma', role: 'STYLIST', phone: '9876543225', city: 'Bangalore' },
    });

    // ── Create Salons ─────────────────────────────────────────────
    const salon1 = await prisma.salon.create({
        data: {
            name: 'Glamour Studio',
            address: '123 Hill Road, Bandra West',
            city: 'Mumbai',
            lat: 19.0596,
            lng: 72.8295,
            rating: 4.7,
            phone: '022-12345678',
            imageUrl: '/images/salon1.jpg',
            forMen: true,
            forWomen: true,
            forKids: true,
        },
    });

    const salon2 = await prisma.salon.create({
        data: {
            name: 'Urban Cuts',
            address: '45 Linking Road, Santacruz',
            city: 'Mumbai',
            lat: 19.0830,
            lng: 72.8366,
            rating: 4.3,
            phone: '022-87654321',
            imageUrl: '/images/salon2.jpg',
            forMen: true,
            forWomen: false,
            forKids: false,
        },
    });

    const salon3 = await prisma.salon.create({
        data: {
            name: 'Serenity Spa & Salon',
            address: '78 Connaught Place',
            city: 'Delhi',
            lat: 28.6315,
            lng: 77.2167,
            rating: 4.8,
            phone: '011-55667788',
            imageUrl: '/images/salon3.jpg',
            forMen: false,
            forWomen: true,
            forKids: true,
        },
    });

    // ── Create Stylists ───────────────────────────────────────────
    // stylist1, stylist3, stylist4 are salon admins (one per salon)
    const stylist1 = await prisma.stylist.create({
        data: { userId: stylistUser1.id, salonId: salon1.id, specialization: 'Hair Coloring & Styling', description: 'Over 8 years of experience, specialized in balayage and trendy styling.', workStartTime: '09:00', workEndTime: '19:00', slotDurationMins: 30, isSalonAdmin: true },
    });
    const stylist2 = await prisma.stylist.create({
        data: { userId: stylistUser2.id, salonId: salon1.id, specialization: 'Bridal Makeup & Facial', description: 'Bridal cosmetics expert certified by Lakme Academy.', workStartTime: '10:00', workEndTime: '20:00', slotDurationMins: 60, isSalonAdmin: false },
    });
    const stylist3 = await prisma.stylist.create({
        data: { userId: stylistUser3.id, salonId: salon2.id, specialization: 'Men\'s Grooming', description: 'Master barber with specialization in fade cuts and beard grooming.', workStartTime: '08:00', workEndTime: '17:00', slotDurationMins: 30, isSalonAdmin: true },
    });
    const stylist4 = await prisma.stylist.create({
        data: { userId: stylistUser4.id, salonId: salon3.id, specialization: 'Skin Care & Threading', description: 'Certified esthetician focusing on organic skincare treatments.', workStartTime: '09:00', workEndTime: '18:00', slotDurationMins: 30, isSalonAdmin: true },
    });
    const stylist5 = await prisma.stylist.create({
        data: { userId: stylistUser5.id, salonId: salon3.id, specialization: 'Kids Hair & Spa', description: 'Patient and friendly stylist loved by children.', workStartTime: '10:00', workEndTime: '17:00', slotDurationMins: 30, isSalonAdmin: false },
    });
    const stylist6 = await prisma.stylist.create({
        data: { userId: stylistUser6.id, salonId: salon1.id, specialization: 'Nail Art & Manicure', description: 'Creative nail artist skilled in extensions, shellac, and custom nail art.', workStartTime: '09:30', workEndTime: '18:30', slotDurationMins: 45, isSalonAdmin: false },
    });

    // ── Create Services ───────────────────────────────────────────
    const services = await Promise.all([
        // Salon 1 - Glamour Studio
        prisma.service.create({ data: { salonId: salon1.id, stylistId: stylist1.id, name: 'Haircut & Styling', description: 'Precision styling tailored to your facial structure.', durationMins: 30, price: 500, category: 'WOMEN' } }),
        prisma.service.create({ data: { salonId: salon1.id, stylistId: stylist1.id, name: 'Hair Coloring', description: 'Full coverage dye using ammonia-free L\'Oreal Professional products.', durationMins: 90, price: 2500, category: 'WOMEN' } }),
        prisma.service.create({ data: { salonId: salon1.id, stylistId: stylist1.id, name: 'Men\'s Haircut', description: 'Modern hair styling including deep scalp wash and conditioning.', durationMins: 30, price: 350, category: 'MEN' } }),
        prisma.service.create({ data: { salonId: salon1.id, stylistId: stylist2.id, name: 'Bridal Makeup', description: 'Full HD makeup including eyelash extension, premium hair setting, and draping.', durationMins: 120, price: 8000, category: 'WOMEN' } }),
        prisma.service.create({ data: { salonId: salon1.id, stylistId: stylist2.id, name: 'Facial Treatment', description: 'Rejuvenating glow facial using organic fruit extracts and massage.', durationMins: 60, price: 1500, category: 'WOMEN' } }),
        prisma.service.create({ data: { salonId: salon1.id, stylistId: stylist6.id, name: 'Gel Manicure', description: 'Premium manicure using high-quality OPI gel colors lasting up to 3 weeks.', durationMins: 45, price: 800, category: 'WOMEN' } }),
        prisma.service.create({ data: { salonId: salon1.id, stylistId: stylist6.id, name: 'Nail Art Design', description: 'Hand-painted custom nail art designs utilizing non-toxic acrylic colors.', durationMins: 60, price: 1200, category: 'WOMEN' } }),
        prisma.service.create({ data: { salonId: salon1.id, stylistId: stylist1.id, name: 'Kids Haircut', description: 'Gentle haircutting service for children under 10 years old.', durationMins: 20, price: 250, category: 'KIDS' } }),

        // Salon 2 - Urban Cuts
        prisma.service.create({ data: { salonId: salon2.id, stylistId: stylist3.id, name: 'Classic Haircut', description: 'Standard scissors/clipper cut with wash and organic shampoo.', durationMins: 30, price: 300, category: 'MEN' } }),
        prisma.service.create({ data: { salonId: salon2.id, stylistId: stylist3.id, name: 'Beard Trim & Shape', description: 'Hot towel shaving, razor edge lineup, and soothing sandalwood balm.', durationMins: 20, price: 200, category: 'MEN' } }),
        prisma.service.create({ data: { salonId: salon2.id, stylistId: stylist3.id, name: 'Premium Grooming Package', description: 'Complete haircut, beard grooming, face scrub, and scalp massage.', durationMins: 60, price: 800, category: 'MEN' } }),
        prisma.service.create({ data: { salonId: salon2.id, stylistId: stylist3.id, name: 'Hair Spa Treatment', description: 'Deep conditioning scalp massage to treat dry hair and dandruff.', durationMins: 45, price: 600, category: 'MEN' } }),

        // Salon 3 - Serenity Spa
        prisma.service.create({ data: { salonId: salon3.id, stylistId: stylist4.id, name: 'Threading & Waxing', description: 'Gentle eyebrow shaping and body waxing with soothing aloe vera gel.', durationMins: 30, price: 400, category: 'WOMEN' } }),
        prisma.service.create({ data: { salonId: salon3.id, stylistId: stylist4.id, name: 'Anti-Aging Facial', description: 'Gold collagen facial treatment to rejuvenate skin and reduce fine lines.', durationMins: 60, price: 2000, category: 'WOMEN' } }),
        prisma.service.create({ data: { salonId: salon3.id, stylistId: stylist5.id, name: 'Kids Spa Package', description: 'Fun chocolate face mask, nail painting, and hair braid for kids.', durationMins: 45, price: 600, category: 'KIDS' } }),
        prisma.service.create({ data: { salonId: salon3.id, stylistId: stylist5.id, name: 'Kids Princess Hairdo', description: 'Fancy hair styling with glitter spray and clip-on bow.', durationMins: 30, price: 350, category: 'KIDS' } }),
    ]);

    // ── Create Sample Bookings ────────────────────────────────────
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];
    const dayAfter = new Date(today);
    dayAfter.setDate(dayAfter.getDate() + 2);
    const dayAfterStr = dayAfter.toISOString().split('T')[0];

    await Promise.all([
        prisma.booking.create({
            data: {
                customerId: customer1.id, stylistId: stylist1.id, serviceId: services[0].id, salonId: salon1.id,
                date: todayStr, startTime: '10:00', endTime: '10:30', paymentMethod: 'UPI', status: 'CONFIRMED',
                totalPrice: 500, cancellationDeadline: new Date(`${todayStr}T08:00:00`),
            },
        }),
        prisma.booking.create({
            data: {
                customerId: customer2.id, stylistId: stylist1.id, serviceId: services[2].id, salonId: salon1.id,
                date: todayStr, startTime: '11:00', endTime: '11:30', paymentMethod: 'CARD', status: 'CONFIRMED',
                totalPrice: 297.5, cancellationDeadline: new Date(`${todayStr}T07:00:00`),
            },
        }),
        prisma.booking.create({
            data: {
                customerId: customer1.id, stylistId: stylist3.id, serviceId: services[8].id, salonId: salon2.id,
                date: todayStr, startTime: '09:00', endTime: '09:30', paymentMethod: 'WALLET', status: 'CONFIRMED',
                totalPrice: 450, cancellationDeadline: new Date(`${todayStr}T07:00:00`),
            },
        }),
        prisma.booking.create({
            data: {
                customerId: customer3.id, stylistId: stylist4.id, serviceId: services[12].id, salonId: salon3.id,
                date: tomorrowStr, startTime: '10:00', endTime: '10:30', paymentMethod: 'UPI', status: 'CONFIRMED',
                totalPrice: 400, cancellationDeadline: new Date(`${tomorrowStr}T08:00:00`),
            },
        }),
        prisma.booking.create({
            data: {
                customerId: customer2.id, stylistId: stylist2.id, serviceId: services[4].id, salonId: salon1.id,
                date: tomorrowStr, startTime: '14:00', endTime: '15:00', paymentMethod: 'CARD', status: 'CONFIRMED',
                totalPrice: 1500, cancellationDeadline: new Date(`${tomorrowStr}T12:00:00`),
            },
        }),
        prisma.booking.create({
            data: {
                customerId: customer1.id, stylistId: stylist5.id, serviceId: services[14].id, salonId: salon3.id,
                date: dayAfterStr, startTime: '11:00', endTime: '11:45', paymentMethod: 'WALLET', status: 'CONFIRMED',
                totalPrice: 900, cancellationDeadline: new Date(`${dayAfterStr}T09:00:00`),
            },
        }),
        prisma.booking.create({
            data: {
                customerId: customer3.id, stylistId: stylist1.id, serviceId: services[1].id, salonId: salon1.id,
                date: todayStr, startTime: '14:00', endTime: '15:30', paymentMethod: 'UPI', status: 'CANCELLED',
                totalPrice: 2500,
            },
        }),
        prisma.booking.create({
            data: {
                customerId: customer2.id, stylistId: stylist3.id, serviceId: services[10].id, salonId: salon2.id,
                date: dayAfterStr, startTime: '13:00', endTime: '14:00', paymentMethod: 'WALLET', status: 'CONFIRMED',
                totalPrice: 680, cancellationDeadline: new Date(`${dayAfterStr}T09:00:00`),
            },
        }),
    ]);

    // ── Create Notifications ──────────────────────────────────────
    await Promise.all([
        prisma.notification.create({
            data: { userId: stylistUser1.id, message: 'New STANDARD booking on ' + todayStr + ' at 10:00 by Priya Sharma' },
        }),
        prisma.notification.create({
            data: { userId: stylistUser1.id, message: 'New SAVER booking on ' + todayStr + ' at 11:00 by Rahul Patel' },
        }),
        prisma.notification.create({
            data: { userId: customer1.id, message: 'Your booking at Glamour Studio is confirmed for ' + todayStr + ' at 10:00' },
        }),
    ]);

    console.log('✅ Seeding complete!');
    console.log('   📧 Customer logins: priya@example.com / rahul@example.com / anita@example.com');
    console.log('   📧 Stylist logins (salon admins):');
    console.log('       vikram@example.com  → Glamour Studio (Salon Admin ✓)');
    console.log('       arjun@example.com   → Urban Cuts     (Salon Admin ✓)');
    console.log('       deepa@example.com   → Serenity Spa   (Salon Admin ✓)');
    console.log('   📧 Stylist logins (staff only):');
    console.log('       meena@example.com / sumi@example.com / rohan@example.com');
    console.log('   🔑 Password for all: password123');
    console.log('   💡 Log in as a salon admin to see the Plans tab on the dashboard.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
