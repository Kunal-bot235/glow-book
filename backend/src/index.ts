import express from 'express';
import cors from 'cors';
import { authRouter } from './routes/auth.routes';
import { salonRouter } from './routes/salon.routes';
import { bookingRouter } from './routes/booking.routes';
import { stylistRouter } from './routes/stylist.routes';
import { notificationRouter } from './routes/notification.routes';
import { paymentRouter } from './routes/payment.routes';
import { subscriptionRouter } from './routes/subscription.routes';
import { adminRouter } from './routes/admin.routes';
import ratingRouter from './routes/rating.routes';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json());

import { analyticsRouter } from './routes/analytics.routes';
import { customersRouter } from './routes/customers.routes';

// Routes
app.use('/api/auth', authRouter);
app.use('/api/salons', salonRouter);
app.use('/api/bookings', bookingRouter);
app.use('/api/stylist', stylistRouter);
app.use('/api/notifications', notificationRouter);
app.use('/api/payments', paymentRouter);
app.use('/api/subscriptions', subscriptionRouter);
app.use('/api/admin', adminRouter);
app.use('/api/ratings', ratingRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/customers', customersRouter);

// Health check
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
    console.log(`🚀 Salon Booking API running on http://localhost:${PORT}`);
});

export default app;
