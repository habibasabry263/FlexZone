import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import {
  getClientProgress,
  getCoachClientsReport,
  getGymAttendanceReport,
  getAdminSalesReport,
  submitProgressReport,
  recordAttendance
} from '../controllers/analyticsController.js';

const router = Router();

/** Client (own) or Coach/Admin (by clientId): progress + chart data + AI insights */
router.get('/progress/:clientId?', authenticate, getClientProgress);

/** Submit progress (weight, bodyFatPercentage, muscleMass) */
router.post('/progress', authenticate, submitProgressReport);

/** Record attendance (TimeIn / TimeOut) */
router.post('/attendance', authenticate, recordAttendance);

/** Coach: list clients + commitment % */
router.get('/coach/clients', authenticate, requireRole('coach', 'admin'), getCoachClientsReport);

/** Gym: busiest hours from ATTENDANCE (?days=30) */
router.get('/gym/attendance', authenticate, requireRole('gym_owner', 'admin'), getGymAttendanceReport);

/** Admin: sales (orders) + active sessions */
router.get('/admin/sales', authenticate, requireRole('admin'), getAdminSalesReport);

export default router;
