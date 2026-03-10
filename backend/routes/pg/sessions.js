import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.js';
import {
  bookSession,
  recordAttendance,
  getCoachAttendanceReport
} from '../../controllers/pg/sessionsController.js';

const router = Router();

/** حجز جلسة — sessions (status=scheduled) */
router.post('/book', authenticate, bookSession);

/** تسجيل حضور — attendance */
router.post('/attendance', authenticate, recordAttendance);

/** تقارير المدرب — إحصائيات الحضور (?coach_id= & ?client_id=) */
router.get('/report', authenticate, requireRole('coach', 'admin'), getCoachAttendanceReport);

export default router;
