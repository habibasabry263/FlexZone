import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { listGymProfiles, getMyGymProfile, updateGymProfile } from '../controllers/gymProfileController.js';

const router = Router();

/** Public: list all gym profiles (for map / discovery) */
router.get('/', listGymProfiles);

/** Gym owner only: get my gym profile */
router.get('/me', authenticate, requireRole('gym_owner'), getMyGymProfile);

/** Gym owner only: update my gym (logo, gallery, description, address, lat/lng) */
router.patch('/me', authenticate, requireRole('gym_owner'), updateGymProfile);

export default router;
