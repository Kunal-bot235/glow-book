import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-salon-jwt-key-change-in-production';

export interface AuthRequest extends Request {
    user?: {
        id: string;
        email: string;
        role: string;
        name: string;
    };
}

export function authenticateToken(req: AuthRequest, res: Response, next: NextFunction): void {
    const authHeader = req.headers['authorization'];
    let token = authHeader && authHeader.split(' ')[1];

    if (!token && req.query.token) {
        token = req.query.token as string;
    }

    if (!token) {
        res.status(401).json({ error: 'Access token required' });
        return;
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET) as any;
        req.user = {
            id: decoded.id,
            email: decoded.email,
            role: decoded.role,
            name: decoded.name,
        };
        next();
    } catch {
        res.status(403).json({ error: 'Invalid or expired token' });
    }
}

export function requireRole(...roles: string[]) {
    return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
        if (!req.user) {
            res.status(401).json({ error: 'Not authenticated' });
            return;
        }
        try {
            const { PrismaClient } = await import('@prisma/client');
            const prisma = new PrismaClient();
            const dbUser = await prisma.user.findUnique({
                where: { id: req.user.id },
                select: { role: true },
            });
            if (dbUser) {
                req.user.role = dbUser.role;
            }
        } catch (error) {
            console.error('requireRole db check failed:', error);
        }
        if (!roles.includes(req.user.role)) {
            res.status(403).json({ error: 'Insufficient permissions' });
            return;
        }
        next();
    };
}

export function generateToken(payload: { id: string; email: string; role: string; name: string }): string {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}
