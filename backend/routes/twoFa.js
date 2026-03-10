import { Router } from 'express';
import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';

/**
 * POST /api/auth/2fa/setup — Generate TOTP secret and QR (authenticated).
 * Returns { secret, qrDataUrl } for the user to scan with an authenticator app.
 */
/**
 * GET /api/auth/2fa/status — Whether 2FA is enabled for current user.
 */
router.get('/status', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('totpEnabled').lean();
    res.json({ enabled: !!user?.totpEnabled });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/setup', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('+totpSecret');
    if (!user) return res.status(404).json({ error: 'User not found.' });
    if (user.totpEnabled) return res.status(400).json({ error: '2FA is already enabled.' });

    const secret = speakeasy.generateSecret({ name: `FlexZone (${user.email})`, length: 20 });
    const qrDataUrl = await QRCode.toDataURL(secret.otpauth_url);

    user.totpSecret = secret.base32;
    await user.save({ validateBeforeSave: false });

    res.json({ secret: secret.base32, qrDataUrl });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/auth/2fa/verify — Verify code and enable 2FA.
 * Body: { code } (6-digit TOTP)
 */
router.post('/verify', authenticate, async (req, res) => {
  try {
    const { code } = req.body;
    if (!code || !String(code).trim()) return res.status(400).json({ error: 'Code is required.' });

    const user = await User.findById(req.user.userId).select('+totpSecret');
    if (!user || !user.totpSecret) return res.status(400).json({ error: 'Run 2FA setup first.' });

    const valid = speakeasy.totp.verify({
      secret: user.totpSecret,
      encoding: 'base32',
      token: String(code).trim(),
      window: 1
    });
    if (!valid) return res.status(400).json({ error: 'Invalid or expired code.' });

    user.totpEnabled = true;
    await user.save();

    res.json({ message: '2FA enabled successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/auth/2fa/disable — Disable 2FA (requires password + current code).
 * Body: { password, code }
 */
router.post('/disable', authenticate, async (req, res) => {
  try {
    const { password, code } = req.body;
    if (!password || !code) return res.status(400).json({ error: 'Password and code are required.' });

    const user = await User.findById(req.user.userId).select('+passwordHash +totpSecret');
    if (!user) return res.status(404).json({ error: 'User not found.' });
    if (!user.totpEnabled) return res.status(400).json({ error: '2FA is not enabled.' });

    const validPass = await bcrypt.compare(password, user.passwordHash);
    if (!validPass) return res.status(401).json({ error: 'Invalid password.' });

    const validCode = speakeasy.totp.verify({
      secret: user.totpSecret,
      encoding: 'base32',
      token: String(code).trim(),
      window: 1
    });
    if (!validCode) return res.status(400).json({ error: 'Invalid or expired code.' });

    user.totpSecret = undefined;
    user.totpEnabled = false;
    await user.save({ validateBeforeSave: false });

    res.json({ message: '2FA disabled successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/auth/2fa/validate — After login when needs2FA: true.
 * Body: { tempToken, code } → returns { user, token }.
 */
router.post('/validate', async (req, res) => {
  try {
    const { tempToken, code } = req.body;
    if (!tempToken || !code) return res.status(400).json({ error: 'Temp token and code are required.' });

    let decoded;
    try {
      decoded = jwt.verify(tempToken, JWT_SECRET);
      if (decoded.purpose !== '2fa') throw new Error('Invalid token purpose');
    } catch {
      return res.status(401).json({ error: 'Invalid or expired token. Please log in again.' });
    }

    const user = await User.findById(decoded.userId).select('+totpSecret');
    if (!user || !user.totpEnabled || !user.totpSecret) {
      return res.status(400).json({ error: '2FA not enabled for this account.' });
    }

    const valid = speakeasy.totp.verify({
      secret: user.totpSecret,
      encoding: 'base32',
      token: String(code).trim(),
      window: 1
    });
    if (!valid) return res.status(400).json({ error: 'Invalid or expired code.' });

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
