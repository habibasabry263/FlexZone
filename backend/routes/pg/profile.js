import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { register, updateProfile, getProfile } from '../../controllers/pg/userProfileController.js';

const router = Router();

/** إنشاء حساب جديد (users + clients when role=client) */
router.post('/register', register);

/** جلب الملف الشخصي — My Profile */
router.get('/:userId?', authenticate, getProfile);

/** إعداد الملف البدني — BMI وتحديث clients */
router.put('/:userId?', authenticate, updateProfile);

export default router;
