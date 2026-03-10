import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import authRoutes from './routes/auth.js';
import twoFaRoutes from './routes/twoFa.js';
import adminRoutes from './routes/admin.js';
import workoutRoutes from './routes/workouts.js';
import plansRoutes from './routes/planRoutes.js';
import chatRoutes from './routes/chat.js';
import orderRoutes from './routes/orders.js';
import productsRoutes from './routes/products.js';
import analyticsRoutes from './routes/analytics.js';
import notificationRoutes from './routes/notifications.js';
import coachesRoutes from './routes/coaches.js';
import subscriptionRoutes from './routes/subscriptions.js';
import onboardingRoutes from './routes/onboarding.js';
import paymentRoutes from './routes/payment.js';
import pgRoutes from './routes/pg/index.js';
import gymProfileRoutes from './routes/gymProfiles.js';
import { initOrdersTable } from './config/postgres.js';
import { attachSocket } from './socket/socketHandler.js';
import { stripeWebhook } from './controllers/paymentController.js';

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/flexzone';

app.use(cors({ origin: true }));

// Stripe webhook يحتاج raw body للتحقق من التوقيع — قبل express.json()
app.post('/api/payment/webhook', express.raw({ type: 'application/json' }), stripeWebhook);

app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/auth/2fa', twoFaRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/workouts', workoutRoutes);
app.use('/api/plans', plansRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/coaches', coachesRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/onboarding', onboardingRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/pg', pgRoutes);
app.use('/api/gym-profiles', gymProfileRoutes);

app.get('/', (_, res) =>
  res.json({
    name: 'FlexZone API',
    status: 'running',
    docs: '/health',
    api: '/api'
  })
);
app.get('/health', (_, res) => res.json({ ok: true }));

const server = http.createServer(app);

mongoose
  .connect(MONGO_URI)
  .then(async () => {
    console.log('MongoDB connected');
    if (process.env.DATABASE_URL) {
      try {
        await initOrdersTable();
        console.log('PostgreSQL orders table ready');
      } catch (e) {
        console.warn('PostgreSQL init skipped:', e.message);
      }
    }
    const io = attachSocket(server);
    app.set('io', io);
    server.listen(PORT, () => console.log(`FlexZone API + Socket.io on http://localhost:${PORT}`));
  })
  .catch((err) => console.error('MongoDB connection error:', err));
