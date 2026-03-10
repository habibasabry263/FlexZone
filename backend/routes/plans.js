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

/** Client: select coach + duration (1/3/6/12 months) and optionally set goals */
router.post('/select-coach', authenticate, selectCoachForPlan);

/** Client: trigger AI to generate Basic Plan → saved as pending_review, coach notified */
router.post('/generate-basic-plan', authenticate, generateInitialPlan);

/** Coach: list plans pending review (AI-generated, awaiting approval) */
router.get('/pending', authenticate, requireRole('coach', 'admin'), listPendingReview);

/** Client: get current approved plan for dashboard */
router.get('/current', authenticate, getCurrentPlan);

/** Coach: approve plan and send to client (emits plan_ready to client via Socket) */
router.patch('/:id/approve', authenticate, requireRole('coach', 'admin'), approvePlan);

/** Coach: reject plan */
router.put('/:id/reject', authenticate, requireRole('coach', 'admin'), rejectPlan);

export default router;
