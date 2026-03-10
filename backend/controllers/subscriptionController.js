/**
 * Subscriptions — إنشاء اشتراك، جلب اشتراكي، تحديث حالة الدفع.
 * يستخدم PostgreSQL جدول subscriptions (user_id, coach_id كـ MongoDB id string).
 */
import pool from '../config/postgres.js';

export async function getMySubscription(req, res) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });
    const id = String(userId);

    const r = await pool.query(
      `SELECT id, user_id, coach_id, plan_duration, start_date, expiry_date, is_active, payment_status
       FROM subscriptions
       WHERE user_id = $1 AND payment_status = 'completed' AND (is_active = true OR expiry_date IS NULL OR expiry_date > NOW())
       ORDER BY start_date DESC LIMIT 1`,
      [id]
    );
    const row = r.rows[0] || null;
    if (!row) {
      return res.json({ subscription: null, canChatWithCoach: false });
    }
    res.json({
      subscription: {
        id: row.id,
        coachId: row.coach_id,
        planDuration: row.plan_duration,
        startDate: row.start_date,
        expiryDate: row.expiry_date,
        isActive: row.is_active,
        paymentStatus: row.payment_status
      },
      canChatWithCoach: row.payment_status === 'completed' && (row.expiry_date == null || new Date(row.expiry_date) > new Date())
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * إنشاء أو تحديث اشتراك (بعد الدفع أو عند اختيار المدرب + دفع).
 * Body: coachId, planDuration, paymentStatus ('pending' | 'completed' | 'failed')
 */
export async function upsertSubscription(req, res) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });
    const { coachId, planDuration, paymentStatus } = req.body || {};
    if (!coachId || !planDuration) return res.status(400).json({ error: 'coachId and planDuration required.' });

    const status = ['pending', 'completed', 'failed'].includes(paymentStatus) ? paymentStatus : 'pending';
    const userStr = String(userId);
    const coachStr = String(coachId);

    const months = { '1 month': 1, '3 months': 3, '6 months': 6, '12 months': 12 }[planDuration] || 1;
    const startDate = new Date();
    const expiryDate = new Date(startDate);
    expiryDate.setMonth(expiryDate.getMonth() + months);

    const insert = await pool.query(
      `INSERT INTO subscriptions (user_id, coach_id, plan_duration, start_date, expiry_date, is_active, payment_status)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id, coach_id, plan_duration, start_date, expiry_date, is_active, payment_status`,
      [userStr, coachStr, planDuration, startDate, expiryDate, status === 'completed', status]
    );
    const row = insert.rows[0];
    if (!row) return res.status(500).json({ error: 'Failed to create subscription.' });

    res.json({
      message: 'Subscription saved.',
      subscription: {
        id: row.id,
        coachId: row.coach_id,
        planDuration: row.plan_duration,
        startDate: row.start_date,
        expiryDate: row.expiry_date,
        paymentStatus: status
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * إنشاء اشتراك بحالة pending (لربطه بجلسة Stripe ثم تفعيله عبر Webhook).
 * يُستخدم من paymentController عند create-checkout-session.
 * planDuration: "1 month" | "3 months" | "1 week" | "4 weeks" | etc.
 */
export async function createPendingSubscription({ userId, coachId, planDuration }) {
  const userStr = String(userId);
  const coachStr = String(coachId);
  const d = new Date();
  let expiryDate = new Date(d);
  const lower = String(planDuration || '').toLowerCase();
  if (lower.includes('week')) {
    const weeks = parseInt(lower.replace(/\D/g, ''), 10) || 1;
    expiryDate.setDate(expiryDate.getDate() + weeks * 7);
  } else {
    const months = { '1 month': 1, '3 months': 3, '6 months': 6, '12 months': 12 }[lower] || 1;
    expiryDate.setMonth(expiryDate.getMonth() + months);
  }
  const r = await pool.query(
    `INSERT INTO subscriptions (user_id, coach_id, plan_duration, start_date, expiry_date, is_active, payment_status)
     VALUES ($1, $2, $3, $4, $5, false, 'pending')
     RETURNING id, coach_id, plan_duration`,
    [userStr, coachStr, planDuration, d, expiryDate]
  );
  return r.rows[0] || null;
}

/**
 * تفعيل اشتراك بالـ id (يستدعيه Webhook Stripe بعد نجاح الدفع).
 * Also sets client's assignedCoach in MongoDB so coach can generate plans for them.
 */
import User from '../models/User.js';

export async function activateSubscriptionById(subscriptionId) {
  const r = await pool.query(
    `UPDATE subscriptions SET payment_status = 'completed', is_active = true WHERE id = $1 AND payment_status = 'pending' RETURNING id, user_id, coach_id`,
    [subscriptionId]
  );
  const row = r.rows[0];
  if (row) {
    try {
      await User.findByIdAndUpdate(row.user_id, { $set: { assignedCoach: row.coach_id } });
    } catch (_) {}
  }
  return row || null;
}

/**
 * PATCH /api/subscriptions/:id — تحديث حالة الدفع (مثلاً بعد نجاح بوابة الدفع).
 * Body: { paymentStatus: 'completed' | 'failed' }
 */
export async function updateSubscriptionPayment(req, res) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });
    const subId = req.params.id;
    const { paymentStatus } = req.body || {};
    if (!['completed', 'failed'].includes(paymentStatus)) return res.status(400).json({ error: 'paymentStatus must be completed or failed.' });

    const r = await pool.query(
      `UPDATE subscriptions SET payment_status = $1, is_active = $2 WHERE id = $3 AND user_id = $4 RETURNING id, coach_id, plan_duration, payment_status`,
      [paymentStatus, paymentStatus === 'completed', subId, String(userId)]
    );
    const row = r.rows[0];
    if (!row) return res.status(404).json({ error: 'Subscription not found.' });

    res.json({
      message: paymentStatus === 'completed' ? 'Subscription activated.' : 'Payment status updated.',
      subscription: { id: row.id, coachId: row.coach_id, planDuration: row.plan_duration, paymentStatus: row.payment_status }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
