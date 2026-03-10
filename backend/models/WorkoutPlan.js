import mongoose from 'mongoose';

/**
 * WorkoutPlan — ERD WORKOUT_PLAN. Hybrid: AI content + coach review.
 * status: pending_review (AI done, wait coach) | approved | rejected
 */
const WorkoutPlanSchema = new mongoose.Schema({
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  coachId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  clientName: String,
  status: {
    type: String,
    enum: ['pending_review', 'approved', 'rejected'],
    default: 'pending_review'
  },
  aiGeneratedContent: {
    exercises: [
      {
        name: String,
        sets: Number,
        reps: String,
        intensity: String
      }
    ],
    dietPlan: {
      calories: Number,
      protein: Number,
      carbs: Number,
      fats: Number
    }
  },
  coachAdjustments: String,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

export default mongoose.model('WorkoutPlan', WorkoutPlanSchema);
