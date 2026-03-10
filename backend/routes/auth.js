import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import pool from '../config/postgres.js';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';

/**
 * Compute BMI from weight (kg) and height (cm) — System Design.
 */
function computeBmi(weight, height) {
  if (!weight || !height || height <= 0) return null;
  const heightM = height / 100;
  return Number((weight / (heightM * heightM)).toFixed(1));
}

async function ensurePgUserTables() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        user_id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role VARCHAR(50) NOT NULL,
        profile_image_url TEXT,
        bmi DECIMAL(5, 2),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS clients (
        client_id INT PRIMARY KEY REFERENCES users(user_id) ON DELETE CASCADE,
        fitness_goal TEXT,
        weight FLOAT,
        height FLOAT,
        medical_notes TEXT
      );
    `);
  } finally {
    client.release();
  }
}

async function mirrorUserToPostgres({ name, email, passwordHash, role, weight, height, fitnessGoal, medicalNotes, bmi }) {
  await ensurePgUserTables();
  const client = await pool.connect();
  try {
    const pgRole = ['client', 'coach', 'admin', 'gym_owner', 'shop_manager'].includes(role) ? role : 'client';
    const userRes = await client.query(
      `INSERT INTO users (name, email, password_hash, role, bmi)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO UPDATE
       SET name = EXCLUDED.name,
           password_hash = EXCLUDED.password_hash,
           role = EXCLUDED.role,
           bmi = EXCLUDED.bmi
       RETURNING user_id, role`,
      [name, email, passwordHash, pgRole, bmi != null ? Number(bmi) : null]
    );
    const pgUser = userRes.rows[0];
    if (!pgUser) return;
    if (pgRole === 'client') {
      await client.query(
        `INSERT INTO clients (client_id, fitness_goal, weight, height, medical_notes)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (client_id) DO UPDATE
         SET fitness_goal = EXCLUDED.fitness_goal,
             weight = EXCLUDED.weight,
             height = EXCLUDED.height,
             medical_notes = EXCLUDED.medical_notes`,
        [
          pgUser.user_id,
          fitnessGoal || null,
          weight != null ? Number(weight) : null,
          height != null ? Number(height) : null,
          medicalNotes || null
        ]
      );
    }
  } finally {
    client.release();
  }
}

/**
 * POST /api/auth/register — Account creation (Sequence Diagram).
 * Body: name, email, password, role [, weight, height, fitnessGoal ]
 */
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, weight, height, fitnessGoal, medicalNotes } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ error: 'Name, email and password are required.' });
    }

    const existing = await User.findOne({ email: email.trim().toLowerCase() });
    if (existing) {
      return res.status(409).json({ error: 'Email already registered.' });
    }

    const bmi = weight != null && height != null ? computeBmi(Number(weight), Number(height)) : null;
    const passwordHash = await bcrypt.hash(password, 10);

    const newUser = new User({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      passwordHash,
      role: role || 'client',
      weight: weight != null ? Number(weight) : undefined,
      height: height != null ? Number(height) : undefined,
      bmi,
      fitnessGoal: fitnessGoal || undefined,
      medicalNotes: medicalNotes || undefined
    });

    await newUser.save();
    await mirrorUserToPostgres({
      name: newUser.name,
      email: newUser.email,
      passwordHash: newUser.passwordHash,
      role: newUser.role,
      weight: newUser.weight,
      height: newUser.height,
      fitnessGoal: newUser.fitnessGoal,
      medicalNotes: newUser.medicalNotes,
      bmi: newUser.bmi
    });

    const token = jwt.sign(
      { userId: newUser._id, role: newUser.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'User registered successfully',
      bmi: newUser.bmi,
      user: {
        _id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        fitnessGoal: newUser.fitnessGoal,
        weight: newUser.weight,
        height: newUser.height,
        bmi: newUser.bmi
      },
      token
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/auth/login — Login (Sequence Diagram).
 * Body: email, password
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const userWith2Fa = await User.findById(user._id).select('totpEnabled').lean();
    if (userWith2Fa?.totpEnabled) {
      const tempToken = jwt.sign(
        { userId: user._id, role: user.role, purpose: '2fa' },
        JWT_SECRET,
        { expiresIn: '5m' }
      );
      return res.json({ needs2FA: true, tempToken });
    }

    const token = jwt.sign(
      { userId: user._id, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        fitnessGoal: user.fitnessGoal,
        weight: user.weight,
        height: user.height,
        bmi: user.bmi
      },
      token
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
