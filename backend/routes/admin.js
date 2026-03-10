import { Router } from 'express';
import User from '../models/User.js';
import WorkoutPlan from '../models/WorkoutPlan.js';
import Notification from '../models/Notification.js';
import ProgressReport from '../models/ProgressReport.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

/**
 * GET /api/admin/users — List users (admin only). Optional ?role=client
 */
router.get('/users', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { role } = req.query;
    const filter = role ? { role } : {};
    const users = await User.find(filter)
      .select('name email role createdAt')
      .sort({ createdAt: -1 })
      .lean();
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * PATCH /api/admin/users/:id/role — Update user role (admin only).
 * Body: { role } — one of client, coach, gym_owner, admin
 */
router.patch('/users/:id/role', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    const allowed = ['client', 'coach', 'gym_owner', 'admin'];
    if (!role || !allowed.includes(role)) {
      return res.status(400).json({ error: 'Invalid role. Use: ' + allowed.join(', ') });
    }
    const user = await User.findByIdAndUpdate(
      id,
      { role },
      { new: true }
    ).select('name email role');
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/admin/plans — List workout plans from DB (admin only). ?status=pending_review|approved|rejected
 */
router.get('/plans', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const { status } = req.query;
    const filter = status ? { status } : {};
    const plans = await WorkoutPlan.find(filter)
      .populate('clientId', 'name email')
      .populate('coachId', 'name email')
      .sort({ updatedAt: -1 })
      .limit(100)
      .lean();
    res.json(plans);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/admin/db-stats — Counts from MongoDB (admin only).
 */
router.get('/db-stats', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const [users, plans, notifications, progressReports] = await Promise.all([
      User.countDocuments(),
      WorkoutPlan.countDocuments(),
      Notification.countDocuments(),
      ProgressReport.countDocuments()
    ]);
    res.json({ users, plans, notifications, progressReports });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
