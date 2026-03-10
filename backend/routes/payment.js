import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { createCheckoutSession } from '../controllers/paymentController.js';

const router = Router();

/** إنشاء جلسة Stripe Checkout للاشتراك مع المدرب. Body: coachId, coachName, planDuration, price */
router.post('/create-checkout-session', authenticate, createCheckoutSession);

export default router;
