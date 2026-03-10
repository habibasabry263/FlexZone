import mongoose from 'mongoose';

/**
 * Gym owner's facility profile: logo, gallery, description, geospatial data for Leaflet/OSM.
 * One profile per gym_owner (userId).
 */
const GymProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  name: { type: String, required: true },
  description: { type: String, default: '' },
  logoUrl: { type: String, default: '' },
  galleryUrls: [{ type: String }],
  address: { type: String, default: '' },
  latitude: { type: Number },
  longitude: { type: Number },
  contactNumber: { type: String, default: '' },
  openingHours: { type: String, default: '' },
  updatedAt: { type: Date, default: Date.now }
});

GymProfileSchema.index({ userId: 1 });

export default mongoose.model('GymProfile', GymProfileSchema);
