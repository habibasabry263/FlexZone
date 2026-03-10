import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { getMySubscription, upsertSubscription, updateSubscriptionPayment } from '../controllers/subscriptionController.js';

const router = Router();

/** GET /api/subscriptions/me — اشتراكي الحالي (لتفعيل زر Chat with Coach عند canChatWithCoach) */
router.get('/me', authenticate, getMySubscription);

/** POST /api/subscriptions — إنشاء اشتراك. Body: coachId, planDuration, paymentStatus */
router.post('/', authenticate, upsertSubscription);

/** PATCH /api/subscriptions/:id — تحديث حالة الدفع بعد بوابة الدفع. Body: { paymentStatus: 'completed' | 'failed' } */
router.patch('/:id', authenticate, updateSubscriptionPayment);

export default router;
