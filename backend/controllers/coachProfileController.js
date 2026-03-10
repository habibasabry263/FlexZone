/**
 * Coach profile: list coaches (public), get one, update own profile (coach only), AI recommend.
 */
import User from '../models/User.js';
import SubscriptionPackage from '../models/SubscriptionPackage.js';
import { recommendCoach } from '../services/aiService.js';

const COACH_PUBLIC_FIELDS = 'name profileImageUrl specialization academicCredentials certifications socialLinks planPricing rating experienceYears';

async function attachPackagesToCoaches(coaches) {
  if (!coaches.length) return coaches;
  const ids = coaches.map((c) => c._id);
  const packages = await SubscriptionPackage.find({ coachId: { $in: ids } }).lean();
  const byCoach = {};
  for (const p of packages) {
    const id = String(p.coachId);
    if (!byCoach[id]) byCoach[id] = [];
    byCoach[id].push({
      id: p._id,
      name: p.name,
      durationLabel: p.durationLabel,
      durationWeeks: p.durationWeeks,
      price: p.price,
      description: p.description || ''
    });
  }
  return coaches.map((c) => ({
    ...c,
    subscriptionPackages: byCoach[String(c._id)] || []
  }));
}

export async function listCoaches(req, res) {
  try {
    const coaches = await User.find({ role: 'coach' })
      .select(COACH_PUBLIC_FIELDS)
      .lean();
    const withPackages = await attachPackagesToCoaches(coaches);
    res.json({ coaches: withPackages });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function getCoachById(req, res) {
  try {
    const coach = await User.findOne({ _id: req.params.id, role: 'coach' })
      .select(COACH_PUBLIC_FIELDS)
      .lean();
    if (!coach) return res.status(404).json({ error: 'Coach not found.' });
    const [withPackages] = await attachPackagesToCoaches([coach]);
    res.json(withPackages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * GET /api/coaches/recommend — AI suggests a coach based on authenticated user's profile (goals, weight, BMI).
 */
export async function recommendCoachForUser(req, res) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    const user = await User.findById(userId).select('weight height fitnessGoal bmi').lean();
    const coaches = await User.find({ role: 'coach' }).select(COACH_PUBLIC_FIELDS).lean();
    const profile = user ? { weight: user.weight, height: user.height, fitnessGoal: user.fitnessGoal, bmi: user.bmi } : {};
    const result = await recommendCoach(profile, coaches);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function updateCoachProfile(req, res) {
  try {
    const coachId = req.user?.userId;
    if (!coachId) return res.status(401).json({ error: 'Authentication required.' });
    if (req.user.role !== 'coach') return res.status(403).json({ error: 'Coach only.' });

    const {
      profileImageUrl,
      specialization,
      academicCredentials,
      certifications,
      socialLinks,
      planPricing,
      subscriptionPackages,
      rating,
      experienceYears
    } = req.body || {};

    const update = {};
    if (profileImageUrl !== undefined) update.profileImageUrl = profileImageUrl;
    if (specialization !== undefined) update.specialization = specialization;
    if (academicCredentials !== undefined) {
      update.academicCredentials = {
        fieldsOfStudy: Array.isArray(academicCredentials.fieldsOfStudy) ? academicCredentials.fieldsOfStudy : [],
        degreeOrCert: academicCredentials.degreeOrCert || ''
      };
    }
    if (Array.isArray(certifications)) update.certifications = certifications;
    if (socialLinks && typeof socialLinks === 'object') {
      update.socialLinks = {
        instagram: socialLinks.instagram ?? '',
        facebook: socialLinks.facebook ?? '',
        twitter: socialLinks.twitter ?? '',
        linkedin: socialLinks.linkedin ?? '',
        website: socialLinks.website ?? ''
      };
    }
    if (planPricing && typeof planPricing === 'object') {
      const existing = (await User.findById(coachId).select('planPricing').lean())?.planPricing || {};
      const pp = { ...existing };
      if (planPricing.month1 != null) pp.month1 = Number(planPricing.month1);
      if (planPricing.month3 != null) pp.month3 = Number(planPricing.month3);
      if (planPricing.month6 != null) pp.month6 = Number(planPricing.month6);
      if (planPricing.month12 != null) pp.month12 = Number(planPricing.month12);
      update.planPricing = pp;
    }
    if (rating !== undefined) update.rating = Number(rating);
    if (experienceYears !== undefined) update.experienceYears = Number(experienceYears);

    await User.findByIdAndUpdate(coachId, { $set: update });

    if (Array.isArray(subscriptionPackages)) {
      await SubscriptionPackage.deleteMany({ coachId });
      const toInsert = subscriptionPackages
        .filter((p) => p.name && p.durationLabel != null && p.price != null)
        .map((p) => ({
          coachId,
          name: String(p.name).trim(),
          durationLabel: String(p.durationLabel).trim(),
          durationWeeks: Number(p.durationWeeks) || 1,
          price: Number(p.price),
          description: p.description ? String(p.description).trim() : ''
        }));
      if (toInsert.length) await SubscriptionPackage.insertMany(toInsert);
    }

    const coach = await User.findById(coachId).select(COACH_PUBLIC_FIELDS + ' email').lean();
    const [withPackages] = await attachPackagesToCoaches([coach]);
    res.json(withPackages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
