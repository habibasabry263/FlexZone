/**
 * Gym owner profile: get own profile, update (logo, gallery, description, address, lat/lng).
 * Only gym_owner can modify their gym metadata.
 */
import GymProfile from '../models/GymProfile.js';

export async function listGymProfiles(req, res) {
  try {
    const list = await GymProfile.find().lean();
    const publicList = list.map((g) => ({
      id: g._id,
      userId: g.userId,
      name: g.name,
      description: g.description,
      logoUrl: g.logoUrl,
      galleryUrls: g.galleryUrls || [],
      address: g.address,
      latitude: g.latitude,
      longitude: g.longitude,
      contactNumber: g.contactNumber,
      openingHours: g.openingHours
    }));
    res.json({ gyms: publicList });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function getMyGymProfile(req, res) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });
    if (req.user.role !== 'gym_owner') return res.status(403).json({ error: 'Gym owner only.' });

    let profile = await GymProfile.findOne({ userId }).lean();
    if (!profile) {
      profile = await GymProfile.create({
        userId,
        name: 'My Gym',
        description: '',
        logoUrl: '',
        galleryUrls: [],
        address: '',
        contactNumber: '',
        openingHours: ''
      });
      profile = profile.toObject();
    }
    res.json({
      id: profile._id,
      userId: profile.userId,
      name: profile.name,
      description: profile.description,
      logoUrl: profile.logoUrl,
      galleryUrls: profile.galleryUrls || [],
      address: profile.address,
      latitude: profile.latitude,
      longitude: profile.longitude,
      contactNumber: profile.contactNumber,
      openingHours: profile.openingHours,
      updatedAt: profile.updatedAt
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function updateGymProfile(req, res) {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });
    if (req.user.role !== 'gym_owner') return res.status(403).json({ error: 'Gym owner only.' });

    const { name, description, logoUrl, galleryUrls, address, latitude, longitude, contactNumber, openingHours } = req.body || {};

    const update = {};
    if (name !== undefined) update.name = String(name).trim() || 'My Gym';
    if (description !== undefined) update.description = String(description).trim();
    if (logoUrl !== undefined) update.logoUrl = logoUrl != null ? String(logoUrl).trim() : '';
    if (Array.isArray(galleryUrls)) update.galleryUrls = galleryUrls.map((u) => String(u).trim()).filter(Boolean);
    if (address !== undefined) update.address = String(address).trim();
    if (latitude !== undefined) update.latitude = latitude != null ? Number(latitude) : null;
    if (longitude !== undefined) update.longitude = longitude != null ? Number(longitude) : null;
    if (contactNumber !== undefined) update.contactNumber = String(contactNumber).trim();
    if (openingHours !== undefined) update.openingHours = String(openingHours).trim();
    update.updatedAt = new Date();

    const profile = await GymProfile.findOneAndUpdate(
      { userId },
      { $set: update },
      { new: true, upsert: true }
    ).lean();

    res.json({
      id: profile._id,
      userId: profile.userId,
      name: profile.name,
      description: profile.description,
      logoUrl: profile.logoUrl,
      galleryUrls: profile.galleryUrls || [],
      address: profile.address,
      latitude: profile.latitude,
      longitude: profile.longitude,
      contactNumber: profile.contactNumber,
      openingHours: profile.openingHours,
      updatedAt: profile.updatedAt
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
