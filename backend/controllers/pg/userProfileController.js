/**
 * User & Profile Controller (PostgreSQL — ERD: users, clients)
 * Register, BMI calculation, profile update, get profile for "My Profile".
 */
import pool from '../../config/postgres.js';
import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

/**
 * إنشاء حساب جديد — INSERT into users; if role=client, INSERT into clients.
 */
export async function register(req, res) {
  const client = await pool.connect();
  try {
    const { name, email, password, phone, role } = req.body || {};
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ error: 'Name, email and password required.' });
    }
    const roleVal = role && ['client', 'coach', 'admin', 'gym_owner', 'shop_manager'].includes(role) ? role : 'client';
    const passwordHash = await bcrypt.hash(String(password), SALT_ROUNDS);

    const userResult = await client.query(
      `INSERT INTO users (name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING user_id, name, email, phone, role, created_at`,
      [name.trim(), email.trim().toLowerCase(), phone || null, passwordHash, roleVal]
    );
    const user = userResult.rows[0];
    if (!user) return res.status(500).json({ error: 'Insert failed.' });

    if (roleVal === 'client') {
      await client.query(
        `INSERT INTO clients (client_id) VALUES ($1)`,
        [user.user_id]
      );
    }

    res.status(201).json({
      message: 'Account created.',
      user: {
        user_id: user.user_id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Email already registered.' });
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
}

/**
 * إعداد الملف البدني — حساب BMI وتحديث clients (وزن، طول، هدف).
 */
export async function updateProfile(req, res) {
  const client = await pool.connect();
  try {
    const userId = req.body.userId ?? req.params.userId ?? req.user?.userId;
    const { weight, height, fitness_goal, medical_notes, preferred_workout_types } = req.body || {};
    if (!userId) return res.status(400).json({ error: 'userId required.' });

    const weightNum = weight != null ? Number(weight) : null;
    const heightNum = height != null ? Number(height) : null;
    const bmi = weightNum != null && heightNum != null && heightNum > 0
      ? (weightNum / ((heightNum / 100) ** 2)).toFixed(1)
      : null;

    await client.query(
      `UPDATE clients SET weight = $1, height = $2, fitness_goal = $3, medical_notes = $4, preferred_workout_types = $5
       WHERE client_id = $6`,
      [weightNum, heightNum, fitness_goal || null, medical_notes || null, preferred_workout_types || null, userId]
    );
    const updated = await client.query('SELECT 1 FROM clients WHERE client_id = $1', [userId]);
    if (updated.rows.length === 0) {
      return res.status(404).json({ error: 'Client not found.' });
    }

    if (bmi != null) {
      await client.query(
        `UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE user_id = $1`,
        [userId]
      );
    }

    res.status(200).json({
      message: 'Profile updated.',
      bmi: bmi != null ? Number(bmi) : null,
      weight: weightNum,
      height: heightNum,
      fitness_goal: fitness_goal || null
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
}

/**
 * جلب البيانات للملف الشخصي — users + clients.
 */
export async function getProfile(req, res) {
  const client = await pool.connect();
  try {
    const userId = req.params.userId ?? req.query.userId ?? req.user?.userId;
    if (!userId) return res.status(400).json({ error: 'userId required.' });

    const u = await client.query(
      `SELECT user_id, name, email, phone, role, profile_image_url, created_at, last_login FROM users WHERE user_id = $1`,
      [userId]
    );
    if (u.rows.length === 0) return res.status(404).json({ error: 'User not found.' });
    const user = u.rows[0];

    let clientRow = null;
    if (user.role === 'client') {
      const c = await client.query(
        `SELECT client_id, fitness_goal, weight, height, medical_notes, preferred_workout_types FROM clients WHERE client_id = $1`,
        [userId]
      );
      clientRow = c.rows[0] || null;
    }

    const weight = clientRow?.weight ?? user.weight;
    const height = clientRow?.height ?? user.height;
    const bmi = weight != null && height != null && height > 0
      ? (weight / ((height / 100) ** 2)).toFixed(1)
      : null;

    res.status(200).json({
      user: {
        user_id: user.user_id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        profile_image_url: user.profile_image_url,
        created_at: user.created_at,
        last_login: user.last_login
      },
      profile: clientRow ? {
        fitness_goal: clientRow.fitness_goal,
        weight: clientRow.weight,
        height: clientRow.height,
        bmi: bmi != null ? Number(bmi) : null,
        medical_notes: clientRow.medical_notes,
        preferred_workout_types: clientRow.preferred_workout_types
      } : null
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
}
