import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import {
  send,
  listByUser,
  markRead
} from '../../controllers/pg/notificationController.js';

const router = Router();

/** قائمة التنبيهات للمستخدم (View Notification) */
router.get('/', authenticate, listByUser);

/** إرسال تنبيه (داخلي أو من نظام آخر) */
router.post('/send', send);

/** تحديث الحالة is_read = true */
router.patch('/:id/read', authenticate, markRead);

export default router;
