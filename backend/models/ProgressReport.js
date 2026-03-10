import mongoose from 'mongoose';

/**
 * ProgressReport — ERD. Tracks client response to plan (Weight, MuscleMass)
 * for later AI adjustment and plan refinement.
 */
const ProgressReportSchema = new mongoose.Schema({
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  planId: { type: mongoose.Schema.Types.ObjectId, ref: 'WorkoutPlan' },
  weight: Number,
  bodyFatPercentage: Number,
  muscleMass: Number,
  notes: String,
  reportedAt: { type: Date, default: Date.now }
});

export default mongoose.model('ProgressReport', ProgressReportSchema);
