import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import {
  listPendingReview,
  approvePlan,
  rejectPlan,
  getCurrentPlan,
  selectCoachForPlan
} from '../controllers/workoutController.js';
import { generateInitialPlan } from '../controllers/aiPlanController.js';

const router = Router();

/** Client: select coach + pricing duration before generation */
router.post('/select-coach', authenticate, selectCoachForPlan);

/** Coach-only: generate AI draft for a client (clientId in body). Coaches have full override in Final Review. */
router.post('/generate-basic-plan', authenticate, requireRole('coach'), generateInitialPlan);

/** Client: get latest approved plan */
router.get('/current', authenticate, getCurrentPlan);

/** Coach/Admin: review queue */
router.get('/pending', authenticate, requireRole('coach', 'admin'), listPendingReview);

/** Coach/Admin: approve and send */
router.patch('/:id/approve', authenticate, requireRole('coach', 'admin'), approvePlan);

/** Coach/Admin: reject */
router.put('/:id/reject', authenticate, requireRole('coach', 'admin'), rejectPlan);

export default router;
