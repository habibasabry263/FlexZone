import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { listCoaches, getCoachById, updateCoachProfile, recommendCoachForUser } from '../controllers/coachProfileController.js';

const router = Router();

router.get('/', listCoaches);
router.get('/recommend', authenticate, recommendCoachForUser);
router.get('/:id', getCoachById);
router.patch('/profile', authenticate, requireRole('coach'), updateCoachProfile);

export default router;
