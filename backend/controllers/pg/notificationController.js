/**
 * Notification Controller (PostgreSQL — ERD: notifications)
 * View Notification: send, list by user, mark as read.
 */
import pool from '../../config/postgres.js';

/**
 * إرسال تنبيه — يُستدعى عند تحديث خطة الـ AI أو رسالة جديدة.
 */
export async function send(req, res) {
  const client = await pool.connect();
  try {
    const { user_id, message, type } = req.body || {};
    if (!user_id || !message?.trim()) {
      return res.status(400).json({ error: 'user_id and message required.' });
    }
    const typeVal = type && ['system', 'chat', 'ai_alert'].includes(type) ? type : 'system';

    const result = await client.query(
      `INSERT INTO notifications (user_id, message, type)
       VALUES ($1, $2, $3)
       RETURNING notification_id, user_id, message, type, is_read, sent_at`,
      [user_id, message.trim(), typeVal]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23503') return res.status(400).json({ error: 'Invalid user_id.' });
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
}

/**
 * قائمة التنبيهات للمستخدم (View Notification).
 */
export async function listByUser(req, res) {
  const client = await pool.connect();
  try {
    const userId = req.params.userId ?? req.query.userId ?? req.user?.userId;
    if (!userId) return res.status(400).json({ error: 'userId required.' });
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));

    const result = await client.query(
      `SELECT notification_id, user_id, message, type, is_read, sent_at
       FROM notifications
       WHERE user_id = $1
       ORDER BY sent_at DESC
       LIMIT $2`,
      [userId, limit]
    );
    res.status(200).json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
}

/**
 * تحديث الحالة — is_read = true عند فتح التنبيه.
 */
export async function markRead(req, res) {
  const client = await pool.connect();
  try {
    const notificationId = req.params.id;
    const userId = req.query.userId ?? req.user?.userId;
    if (!userId) return res.status(400).json({ error: 'userId required.' });

    const result = await client.query(
      `UPDATE notifications SET is_read = true
       WHERE notification_id = $1 AND user_id = $2
       RETURNING notification_id, user_id, message, type, is_read, sent_at`,
      [notificationId, userId]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Notification not found.' });
    res.status(200).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
}