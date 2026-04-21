import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { AuthRequest, authenticateToken, generateToken } from '../middleware/auth';
import { sendPasswordResetEmail } from '../lib/email';

const prisma = new PrismaClient();
const router = Router();

const generateSaloonId = (): string => {
    return `salon_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
};

// Simple email format validation
const isValidEmail = (email: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

// POST /api/auth/register
router.post('/register', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const {
            email, password, name, role, phone, city,
            salonName, salonAddress, otp, forMen, forWomen, forKids,
        } = req.body;

        if (!email || !password || !name || !role) {
            res.status(400).json({ error: 'Email, password, name, and role are required' });
            return;
        }

        if (!isValidEmail(email)) {
            res.status(400).json({ error: 'Please enter a valid email address' });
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

            if (role === 'STYLIST') {
                if (!matchedSalonId) {
                    // Creating brand new salon — auto-assign STARTER plan with TRIAL status
                    const trialEndDate = new Date();
                    trialEndDate.setMonth(trialEndDate.getMonth() + 1); // 1 month trial

                    const newSalon = await tx.salon.create({
                        data: {
                            name: salonName,
                            address: salonAddress,
                            city: city || 'Mumbai',
                            forMen: forMen !== undefined ? forMen : true,
                            forWomen: forWomen !== undefined ? forWomen : true,
                            forKids: forKids !== undefined ? forKids : false,
                            // Subscription defaults
                            subscriptionPlan: 'STARTER',
                            subscriptionStatus: 'TRIAL',
                            subscriptionStartDate: new Date(),
                            subscriptionEndDate: trialEndDate,
                            featuresEnabled: {
                                basicBookings: true,
                                staffManagement: true,
                                customerAnalytics: false,
                                repeatCustomerHistory: false,
                                priorityListing: false,
                                featuredBadge: false,
                            },
                        }
                    });
                    matchedSalonId = newSalon.id;
                    isSalonAdmin = true;

                    // Create subscription record
                    await tx.salonSubscription.create({
                        data: {
                            salonId: newSalon.id,
                            plan: 'STARTER',
                            status: 'TRIAL',
                            startDate: new Date(),
                            endDate: trialEndDate,
                        },
                    });
                } else if (usedInvite) {
                    await tx.invite.update({
                        where: { id: usedInvite.id },
                        data: { used: true }
                    });
                }

                await tx.stylist.create({
                    data: {
                        userId: user.id,
                        salonId: matchedSalonId,
                        specialization: null,
                        workStartTime: "09:00",
                        workEndTime: "18:00",
                        slotDurationMins: 30,
                        bufferTimeMins: 5,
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


// POST /api/auth/forgot-password
router.post('/forgot-password', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { email } = req.body;

        if (!email) {
            res.status(400).json({ error: 'Email is required' });
            return;
        }

        if (!isValidEmail(email)) {
            res.status(400).json({ error: 'Please enter a valid email address' });
            return;
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
            res.status(404).json({
                error: 'No account found with this email. Please register.',
                shouldRegister: true,
            });
            return;
        }

        const resetToken = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 1);

        await prisma.passwordReset.updateMany({
            where: { email, used: false },
            data: { used: true },
        });

        await prisma.passwordReset.create({
            data: {
                email,
                token: resetToken,
                expiresAt,
            },
        });

        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        const resetLink = `${frontendUrl}/reset-password?token=${resetToken}`;

        const emailSent = await sendPasswordResetEmail(email, resetLink);

        if (!emailSent) {
            res.status(500).json({ error: 'Failed to send reset email. Please try again later.' });
            return;
        }

        res.json({
            message: 'Password reset link has been sent to your email. Please check your inbox (and spam folder).',
        });

    } catch (error) {
        console.error('Forgot password error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});


// POST /api/auth/reset-password
router.post('/reset-password', async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { token, newPassword } = req.body;

        if (!token || !newPassword) {
            res.status(400).json({ error: 'Token and new password are required' });
            return;
        }

        if (newPassword.length < 6) {
            res.status(400).json({ error: 'Password must be at least 6 characters' });
            return;
        }

        const resetRecord = await prisma.passwordReset.findUnique({
            where: { token },
        });

        if (!resetRecord) {
            res.status(400).json({ error: 'Invalid reset link. Please request a new one.' });
            return;
        }

        if (resetRecord.used) {
            res.status(400).json({ error: 'This reset link has already been used. Please request a new one.' });
            return;
        }

        if (new Date() > resetRecord.expiresAt) {
            res.status(400).json({ error: 'This reset link has expired. Please request a new one.' });
            return;
        }

        const hashedPassword = await bcrypt.hash(newPassword, 12);

        await prisma.$transaction(async (tx) => {
            await tx.user.update({
                where: { email: resetRecord.email },
                data: { password: hashedPassword },
            });

            await tx.passwordReset.update({
                where: { id: resetRecord.id },
                data: { used: true },
            });
        });

        res.json({ message: 'Password reset successfully. You can now sign in with your new password.' });

    } catch (error) {
        console.error('Reset password error:', error);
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
                    salon: { select: { id: true, name: true, address: true, subscriptionPlan: true, subscriptionStatus: true } },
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