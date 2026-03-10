import mongoose from 'mongoose';

/**
 * Coach-defined subscription packages (e.g. Weekly, Monthly) with custom pricing.
 * Used for coach marketplace and Stripe checkout.
 */
const SubscriptionPackageSchema = new mongoose.Schema({
  coachId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  durationLabel: { type: String, required: true },
  durationWeeks: { type: Number, required: true },
  price: { type: Number, required: true },
  description: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('SubscriptionPackage', SubscriptionPackageSchema);
