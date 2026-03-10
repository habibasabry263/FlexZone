import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import {
  generateAIPlan,
  listPendingReview,
  approvePlan,
  rejectPlan
} from '../controllers/workoutController.js';
import {
  generateInitialPlan,
  coachApproval
} from '../controllers/aiPlanController.js';

const router = Router();

/** Generate plan from client data → AI → save as pending_review */
router.post('/generate', generateAIPlan);

/** Strict: clientId only, fetch client from DB, BMI, AI, coach assigned */
router.post('/generate-initial', generateInitialPlan);

/** Coach confirmation: body { planId, status: 'approved'|'rejected', adjustments } */
router.post('/coach-approval', authenticate, requireRole('coach', 'admin'), coachApproval);

/** List plans waiting for coach (pending_review) */
router.get('/pending', listPendingReview);

/** Backward compatibility */
router.get('/drafts', listPendingReview);

/** Coach: approve plan → status approved, send to client */
router.put('/:id/approve', authenticate, requireRole('coach', 'admin'), approvePlan);

/** Coach: reject plan */
router.put('/:id/reject', authenticate, requireRole('coach', 'admin'), rejectPlan);

export default router;
