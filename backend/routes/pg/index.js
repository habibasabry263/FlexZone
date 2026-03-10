import { Router } from 'express';
import profileRoutes from './profile.js';
import sessionsRoutes from './sessions.js';
import notificationsRoutes from './notifications.js';

const router = Router();

router.use('/profile', profileRoutes);
router.use('/sessions', sessionsRoutes);
router.use('/notifications', notificationsRoutes);

export default router;
