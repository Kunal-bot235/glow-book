// import { Router, Response } from 'express';
// import { PrismaClient } from '@prisma/client';
// import bcrypt from 'bcryptjs';
// import { AuthRequest, authenticateToken, generateToken } from '../middleware/auth';

// const prisma = new PrismaClient();
// const router = Router();

// // POST /api/auth/register
// router.post('/register', async (req: AuthRequest, res: Response): Promise<void> => {
//     try {
//         const { email, password, name, role, phone, city } = req.body;

//         if (!email || !password || !name || !role) {
//             res.status(400).json({ error: 'Email, password, name, and role are required' });
//             return;
//         }

//         if (!['CUSTOMER', 'STYLIST'].includes(role)) {
//             res.status(400).json({ error: 'Role must be CUSTOMER or STYLIST' });
//             return;
//         }

//         const existing = await prisma.user.findUnique({ where: { email } });
//         if (existing) {
//             res.status(409).json({ error: 'Email already registered' });
//             return;
//         }

//         const hashedPassword = await bcrypt.hash(password, 12);
//         const user = await prisma.user.create({
//             data: {
//                 email,
//                 password: hashedPassword,
//                 name,
//                 role,
//                 phone: phone || null,
//                 city: city || 'Mumbai',
//             },
//         });

//         const token = generateToken({
//             id: user.id,
//             email: user.email,
//             role: user.role,
//             name: user.name,
//         });

//         res.status(201).json({
//             user: { id: user.id, email: user.email, name: user.name, role: user.role, city: user.city },
//             token,
//         });
//     } catch (error) {
//         console.error('Register error:', error);
//         res.status(500).json({ error: 'Internal server error' });
//     }
// });

// // POST /api/auth/login
// router.post('/login', async (req: AuthRequest, res: Response): Promise<void> => {
//     try {
//         const { email, password } = req.body;

//         if (!email || !password) {
//             res.status(400).json({ error: 'Email and password are required' });
//             return;
//         }

//         const user = await prisma.user.findUnique({ where: { email } });
//         if (!user) {
//             res.status(401).json({ error: 'Invalid credentials' });
//             return;
//         }

//         const validPassword = await bcrypt.compare(password, user.password);
//         if (!validPassword) {
//             res.status(401).json({ error: 'Invalid credentials' });
//             return;
//         }

//         const token = generateToken({
//             id: user.id,
//             email: user.email,
//             role: user.role,
//             name: user.name,
//         });

//         res.json({
//             user: { id: user.id, email: user.email, name: user.name, role: user.role, city: user.city },
//             token,
//         });
//     } catch (error) {
//         console.error('Login error:', error);
//         res.status(500).json({ error: 'Internal server error' });
//     }
// });

// // GET /api/auth/me
// router.get('/me', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
//     try {
//         const user = await prisma.user.findUnique({
//             where: { id: req.user!.id },
//             select: { id: true, email: true, name: true, role: true, phone: true, city: true, createdAt: true },
//         });

//         if (!user) {
//             res.status(404).json({ error: 'User not found' });
//             return;
//         }

//         // If stylist, include profile info
//         let stylistProfile = null;
//         if (user.role === 'STYLIST') {
//             stylistProfile = await prisma.stylist.findUnique({
//                 where: { userId: user.id },
//                 include: { salon: { select: { id: true, name: true } } },
//             });
//         }

//         res.json({ user, stylistProfile });
//     } catch (error) {
//         console.error('Me error:', error);
//         res.status(500).json({ error: 'Internal server error' });
//     }
// });

// export { router as authRouter };
import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { AuthRequest, authenticateToken, generateToken } from '../middleware/auth';

const prisma = new PrismaClient();
const router = Router();

const generateSaloonId = (): string => {
    return `salon_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
};

// POST /api/auth/register
router.post('/register', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { email, password, name, role, phone, city, salonName, salonAddress, otp, forMen, forWomen, forKids } = req.body;

        if (!email || !password || !name || !role) {
            res.status(400).json({ error: 'Email, password, name, and role are required' });
            return;
        }

        if (role === 'STYLIST') {
            if (!salonName || !salonAddress) {
                if (!otp) {
                    res.status(400).json({ error: 'Salon name and address are required to create a new salon, OR an OTP is required to join an existing salon' });
                    return;
                }
            }
        }

        if (!['CUSTOMER', 'STYLIST'].includes(role)) {
            res.status(400).json({ error: 'Role must be CUSTOMER or STYLIST' });
            return;
        }

        const existing = await prisma.user.findUnique({ where: { email } });
        if (existing) {
            res.status(409).json({ error: 'Email already registered' });
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        // 🔥 Use transaction to ensure atomic creation
        let matchedSalonId: string | null = null;
        let isSalonAdmin = false;
        let usedInvite: any | null = null;

        if (role === 'STYLIST') {
            // Handle Invite/OTP Flow first
            if (otp && phone) {
                const invite = await prisma.invite.findFirst({
                    where: { phone, otp, used: false, expiresAt: { gt: new Date() } }
                });

                if (!invite) {
                    res.status(400).json({ error: 'Invalid or expired OTP invite code' });
                    return;
                }

                matchedSalonId = invite.salonId;
                usedInvite = invite;
            } else {
                // Not an invite -> MUST create a brand new salon
                const existingSalon = await prisma.salon.findFirst({
                    where: { name: salonName, address: salonAddress }
                });

                if (existingSalon) {
                    res.status(409).json({
                        error: `Salon with this name and address already exists. Please ask the salon admin to invite you from their dashboard.`
                    });
                    return;
                }
            }
        }

        const result = await prisma.$transaction(async (tx) => {
            const user = await tx.user.create({
                data: {
                    email,
                    password: hashedPassword,
                    name,
                    role,
                    phone: phone || null,
                    city: city || 'Mumbai',
                },
            });

            // ✅ If stylist, create stylist profile immediately
            if (role === 'STYLIST') {
                if (!matchedSalonId) {
                    // Creating brand new salon
                    const newSalon = await tx.salon.create({
                        data: {
                            name: salonName,
                            address: salonAddress,
                            city: city || 'Mumbai',
                            forMen: forMen !== undefined ? forMen : true,
                            forWomen: forWomen !== undefined ? forWomen : true,
                            forKids: forKids !== undefined ? forKids : false,
                        }
                    });
                    matchedSalonId = newSalon.id;
                    isSalonAdmin = true;
                } else if (usedInvite) {
                    // Consume the invite
                    await tx.invite.update({
                        where: { id: usedInvite.id },
                        data: { used: true }
                    });
                }

                await tx.stylist.create({
                    data: {
                        userId: user.id,
                        salonId: matchedSalonId, // Link to exactly this salon
                        specialization: null,
                        workStartTime: "09:00",
                        workEndTime: "18:00",
                        slotDurationMins: 30,
                        onboardingCompleted: false,
                        isSalonAdmin,
                    },
                });
            }

            return user;
        });

        const token = generateToken({
            id: result.id,
            email: result.email,
            role: result.role,
            name: result.name,
        });

        res.status(201).json({
            user: {
                id: result.id,
                email: result.email,
                name: result.name,
                role: result.role,
                city: result.city,
                isSalonAdmin: role === 'STYLIST' ? isSalonAdmin : undefined,
            },
            token,
        });

    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});


// POST /api/auth/login
router.post('/login', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            res.status(400).json({ error: 'Email and password are required' });
            return;
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
            res.status(401).json({ error: 'Invalid credentials' });
            return;
        }

        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            res.status(401).json({ error: 'Invalid credentials' });
            return;
        }

        const token = generateToken({
            id: user.id,
            email: user.email,
            role: user.role,
            name: user.name,
        });

        // If stylist, fetch isSalonAdmin
        let isSalonAdmin: boolean | undefined;
        if (user.role === 'STYLIST') {
            const stylistProfile = await prisma.stylist.findUnique({
                where: { userId: user.id },
                select: { isSalonAdmin: true },
            });
            isSalonAdmin = stylistProfile?.isSalonAdmin ?? false;
        }

        res.json({
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
                city: user.city,
                isSalonAdmin,
            },
            token,
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});


// GET /api/auth/me
router.get('/me', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user!.id },
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                phone: true,
                city: true,
                createdAt: true
            },
        });

        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }

        let stylistProfile = null;

        if (user.role === 'STYLIST') {
            stylistProfile = await prisma.stylist.findUnique({
                where: { userId: user.id },
                include: {
                    salon: { select: { id: true, name: true, address: true } },
                },
            });

            if (stylistProfile) {
                (user as any).isSalonAdmin = stylistProfile.isSalonAdmin;
                (user as any).salonId = stylistProfile.salonId;
            }
        }

        res.json({ user, stylistProfile });

    } catch (error) {
        console.error('Me error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export { router as authRouter };