import mongoose from 'mongoose';

/**
 * Session — ERD. Digital contract: Coach–Client session.
 * StartTime, EndTime, PaymentStatus.
 */
const SessionSchema = new mongoose.Schema({
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  coachId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'refunded'], default: 'pending' },
  orderId: Number,
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Session', SessionSchema);
