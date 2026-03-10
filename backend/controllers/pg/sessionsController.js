/**
 * Sessions & Attendance Controller (PostgreSQL — ERD: sessions, attendance)
 * Book sessions, record attendance, coach attendance reports.
 */
import pool from '../../config/postgres.js';

export async function bookSession(req, res) {
  const client = await pool.connect();
  try {
    const { coach_id, client_id, date, start_time, end_time, payment_status } = req.body || {};
    if (!coach_id || !client_id || !date) {
      return res.status(400).json({ error: 'coach_id, client_id and date required.' });
    }

    const result = await client.query(
      `INSERT INTO sessions (coach_id, client_id, date, start_time, end_time, status, payment_status)
       VALUES ($1, $2, $3, $4, $5, 'scheduled', $6)
       RETURNING session_id, coach_id, client_id, date, start_time, end_time, status, payment_status`,
      [coach_id, client_id, date, start_time || null, end_time || null, payment_status || null]
    );
    const row = result.rows[0];
    res.status(201).json({ message: 'Session booked.', session: row });
  } catch (err) {
    if (err.code === '23503') return res.status(400).json({ error: 'Invalid coach_id or client_id.' });
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
}

export async function recordAttendance(req, res) {
  const client = await pool.connect();
  try {
    const { session_id, date, time_in, time_out } = req.body || {};
    if (!session_id) return res.status(400).json({ error: 'session_id required.' });

    const result = await client.query(
      `INSERT INTO attendance (session_id, date, time_in, time_out)
       VALUES ($1, $2, $3, $4)
       RETURNING attendance_id, session_id, date, time_in, time_out`,
      [session_id, date || null, time_in || null, time_out || null]
    );
    const row = result.rows[0];
    res.status(201).json({ message: 'Attendance recorded.', attendance: row });
  } catch (err) {
    if (err.code === '23503') return res.status(400).json({ error: 'Invalid session_id.' });
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
}

export async function getCoachAttendanceReport(req, res) {
  const client = await pool.connect();
  try {
    const coachId = req.query.coach_id ?? req.user?.userId;
    const clientId = req.query.client_id;
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 30));

    let where = '1=1';
    const params = [];
    if (coachId) {
      params.push(coachId);
      where += ` AND s.coach_id = $${params.length}`;
    }
    if (clientId) {
      params.push(clientId);
      where += ` AND s.client_id = $${params.length}`;
    }
    params.push(limit);

    const result = await client.query(
      `SELECT s.session_id, s.coach_id, s.client_id, s.date, s.start_time, s.end_time, s.status, s.payment_status,
              a.attendance_id, a.date AS attendance_date, a.time_in, a.time_out
       FROM sessions s
       LEFT JOIN attendance a ON a.session_id = s.session_id
       WHERE ${where}
       ORDER BY s.date DESC, a.attendance_id DESC
       LIMIT $${params.length}`,
      params
    );

    const sessions = result.rows;
    const completedWithAttendance = sessions.filter((s) => s.time_in != null || s.time_out != null).length;
    const completedSessions = sessions.filter((s) => s.status === 'completed').length;

    res.status(200).json({
      sessions,
      summary: {
        total: sessions.length,
        completed: completedSessions,
        with_attendance: completedWithAttendance
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
}
