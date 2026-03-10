/**
 * Onboarding — حفظ أهداف العميل (وزن، طول، مستوى لياقة، هدف) في MongoDB User.
 * تُستخدم هذه البيانات كـ Context ثابت لـ Gemini في الشات بوت.
 */
import User from '../models/User.js';

function computeBmi(weight, height) {
  if (weight == null || height == null || height <= 0) return null;
  const heightM = height / 100;
  return Number((weight / (heightM * heightM)).toFixed(1));
}

/**
 * POST /api/onboarding
 * Body: { weight, height, goal, fitnessLevel? }
 * goal: lose_fat | build_muscle | stay_fit (أو أي string)
 */
export async function saveOnboarding(req, res) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    const { weight, height, goal } = req.body || {};
    const weightNum = weight != null ? Number(weight) : undefined;
    const heightNum = height != null ? Number(height) : undefined;
    const fitnessGoal = goal != null ? String(goal).trim() : undefined;

    const update = {};
    if (weightNum != null) update.weight = weightNum;
    if (heightNum != null) update.height = heightNum;
    if (fitnessGoal != null) update.fitnessGoal = fitnessGoal;
    if (weightNum != null && heightNum != null && heightNum > 0) {
      update.bmi = computeBmi(weightNum, heightNum);
    }

    if (Object.keys(update).length === 0) {
      return res.status(400).json({ error: 'Provide at least weight, height, or goal.' });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: update },
      { new: true }
    ).select('name email role weight height fitnessGoal bmi');

    if (!user) return res.status(404).json({ error: 'User not found.' });

    res.json({
      message: 'Profile and goals saved.',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        weight: user.weight,
        height: user.height,
        fitnessGoal: user.fitnessGoal,
        bmi: user.bmi
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
