import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { saveOnboarding } from '../controllers/onboardingController.js';

const router = Router();

/** POST /api/onboarding — حفظ الأهداف والملف البدني (وزن، طول، هدف) للمستخدم الحالي */
router.post('/', authenticate, saveOnboarding);

export default router;
