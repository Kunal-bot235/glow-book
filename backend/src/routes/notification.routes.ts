import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest, authenticateToken } from '../middleware/auth';

const prisma = new PrismaClient();
const router = Router();

// GET /api/notifications — list notifications for current user
router.get('/', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const notifications = await prisma.notification.findMany({
            where: { userId: req.user!.id },
            orderBy: { createdAt: 'desc' },
            take: 50,
        });

        const unreadCount = notifications.filter(n => !n.read).length;

        res.json({ notifications, unreadCount });
    } catch (error) {
        console.error('Notifications error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PATCH /api/notifications/:id/read — mark notification as read
router.patch('/:id/read', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const notification = await prisma.notification.findUnique({
            where: { id: req.params.id },
        });

        if (!notification || notification.userId !== req.user!.id) {
            res.status(404).json({ error: 'Notification not found' });
            return;
        }

        const updated = await prisma.notification.update({
            where: { id: req.params.id },
            data: { read: true },
        });

        res.json({ notification: updated });
    } catch (error) {
        console.error('Read notification error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PATCH /api/notifications/read-all — mark all notifications as read
router.patch('/read-all', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        await prisma.notification.updateMany({
            where: { userId: req.user!.id, read: false },
            data: { read: true },
        });

        res.json({ success: true });
    } catch (error) {
        console.error('Read all error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /api/notifications/:id — delete a notification
router.delete('/:id', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const notification = await prisma.notification.findUnique({
            where: { id: req.params.id },
        });

        if (!notification || notification.userId !== req.user!.id) {
            res.status(404).json({ error: 'Notification not found' });
            return;
        }

        await prisma.notification.delete({
            where: { id: req.params.id },
        });

        res.json({ success: true });
    } catch (error) {
        console.error('Delete notification error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /api/notifications/clear-all — delete all notifications for current user
router.delete('/clear-all', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        await prisma.notification.deleteMany({
            where: { userId: req.user!.id },
        });

        res.json({ success: true });
    } catch (error) {
        console.error('Clear all notifications error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export { router as notificationRouter };
