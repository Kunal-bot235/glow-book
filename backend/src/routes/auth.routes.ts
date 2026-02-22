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
        const { email, password, name, role, phone, city, salonName, salonAddress, confirmJoinExisting } = req.body;

        if (!email || !password || !name || !role) {
            res.status(400).json({ error: 'Email, password, name, and role are required' });
            return;
        }

        if (role === 'STYLIST') {
            if (!salonName || !salonAddress) {
                res.status(400).json({ error: 'Salon name and address are required for stylists' });
                return;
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
        let requiresConfirmation = false;
        let requiresConfirmationMessage = '';
        let matchedSalonId: string | null = null;
        let isSalonAdmin = false;

        if (role === 'STYLIST') {
            const existingSalon = await prisma.salon.findFirst({
                where: { name: salonName }
            });

            if (existingSalon) {
                if (!confirmJoinExisting) {
                    res.status(409).json({
                        requiresConfirmation: true,
                        message: `Salon '${salonName}' already exists at ${existingSalon.address}. Confirm you are joining this salon?`
                    });
                    return;
                }
                matchedSalonId = existingSalon.id;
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
                    const newSalon = await tx.salon.create({
                        data: {
                            name: salonName,
                            address: salonAddress,
                            city: city || 'Mumbai',
                        }
                    });
                    matchedSalonId = newSalon.id;
                    isSalonAdmin = true;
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
                city: result.city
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

        res.json({
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
                city: user.city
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