import mongoose from 'mongoose';

/**
 * User Schema — ERD: USER + CLIENT fields.
 * role: client | coach | admin | gym_owner | shop_manager
 * BMI computed on registration/update from weight & height (System Design).
 */
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  role: {
    type: String,
    enum: ['client', 'coach', 'admin', 'gym_owner', 'shop_manager'],
    required: true
  },
  profileImageUrl: String,

  // Coach-specific (profile, pricing, certifications, display)
  specialization: String,
  academicCredentials: {
    fieldsOfStudy: [String],
    degreeOrCert: String
  },
  certifications: [{ name: String, url: String }],
  rating: { type: Number, default: 4.5 },
  experienceYears: { type: Number, default: 5 },
  socialLinks: {
    instagram: String,
    facebook: String,
    twitter: String,
    linkedin: String,
    website: String
  },
  planPricing: {
    month1: Number,
    month3: Number,
    month6: Number,
    month12: Number
  },

  // Client-specific (ERD CLIENT)
  fitnessGoal: String,
  weight: Number,
  height: Number,
  bmi: Number,
  medicalNotes: String,
  assignedCoach: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  selectedPlanDuration: { type: Number, default: 1 },

  // Two-factor authentication (optional)
  totpSecret: { type: String, select: false },
  totpEnabled: { type: Boolean, default: false },

  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('User', UserSchema);
