import WorkoutPlan from '../models/WorkoutPlan.js';
import User from '../models/User.js';
import { fetchPlanFromAI } from '../services/aiService.js';

/**
 * 1. Receive client data (profile)
 * 2. Compute BMI
 * 3. Request AI → generate plan
 * 4. Save as pending_review (not sent to client until coach approves)
 */
export async function generateAIPlan(req, res) {
  try {
    const { clientId, clientName } = req.body;
    const user = clientId ? await User.findById(clientId).lean() : null;

    const weight = user?.weight ?? req.body.weight ?? 70;
    const height = user?.height ?? req.body.height ?? 175;
    const fitnessGoal = user?.fitnessGoal ?? req.body.fitnessGoal ?? 'general';
    const bmi = user?.bmi ?? (weight && height ? (weight / ((height / 100) ** 2)).toFixed(1) : null);

    const aiProposal = await fetchPlanFromAI({
      goal: fitnessGoal,
      bmi,
      medicalNotes: user?.medicalNotes,
      weight,
      height
    });

    const plan = new WorkoutPlan({
      clientId: clientId || undefined,
      coachId: user?.assignedCoach,
      clientName: clientName || (user?.name) || 'Client',
      status: 'pending_review',
      aiGeneratedContent: aiProposal
    });
    await plan.save();

    res.status(201).json({ message: 'Plan generated; pending coach review', plan });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function listPendingReview(req, res) {
  try {
    const filter = { status: 'pending_review' };
    if (req.user?.role === 'coach') {
      filter.coachId = req.user.userId;
    }
    const plans = await WorkoutPlan.find(filter)
      .sort({ createdAt: -1 })
      .lean();
    res.json(plans);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function approvePlan(req, res) {
  try {
    const plan = await WorkoutPlan.findByIdAndUpdate(
      req.params.id,
      {
        status: 'approved',
        coachAdjustments: req.body.coachAdjustments,
        coachId: req.user?.userId,
        updatedAt: new Date()
      },
      { new: true }
    );
    if (!plan) return res.status(404).json({ error: 'Plan not found' });
    const io = req.app.get('io');
    if (io && plan.clientId) {
      io.to(String(plan.clientId)).emit('plan_ready', { clientId: plan.clientId, planId: plan._id });
    }
    res.json({ message: 'Plan approved and sent to client', plan });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * Client: get current approved plan (latest by updatedAt).
 */
export async function getCurrentPlan(req, res) {
  try {
    const clientId = req.user?.userId;
    if (!clientId) return res.status(401).json({ error: 'Authentication required.' });
    const plan = await WorkoutPlan.findOne({ clientId, status: 'approved' })
      .sort({ updatedAt: -1 })
      .lean();
    if (!plan) return res.status(200).json({ plan: null });
    res.json({ plan });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function rejectPlan(req, res) {
  try {
    const plan = await WorkoutPlan.findByIdAndUpdate(
      req.params.id,
      { status: 'rejected', coachAdjustments: req.body.reason, updatedAt: new Date() },
      { new: true }
    );
    if (!plan) return res.status(404).json({ error: 'Plan not found' });
    res.json({ message: 'Plan rejected', plan });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * Client: select coach and plan duration (1, 3, 6, 12 months). Updates assignedCoach and selectedPlanDuration.
 * Body: { coachId, durationMonths [, fitnessGoal, weight, height, medicalNotes ] }
 */
export async function selectCoachForPlan(req, res) {
  try {
    const clientId = req.user?.userId;
    if (!clientId) return res.status(401).json({ error: 'Authentication required.' });
    if (req.user.role !== 'client') return res.status(403).json({ error: 'Clients only.' });

    const { coachId, durationMonths, fitnessGoal, weight, height, medicalNotes } = req.body || {};
    if (!coachId) return res.status(400).json({ error: 'coachId required.' });

    const coach = await User.findOne({ _id: coachId, role: 'coach' });
    if (!coach) return res.status(404).json({ error: 'Coach not found.' });

    const duration = [1, 3, 6, 12].includes(Number(durationMonths)) ? Number(durationMonths) : 1;
    const update = { assignedCoach: coachId, selectedPlanDuration: duration };
    if (fitnessGoal !== undefined) update.fitnessGoal = fitnessGoal;
    if (weight !== undefined) update.weight = weight != null ? Number(weight) : undefined;
    if (height !== undefined) update.height = height != null ? Number(height) : undefined;
    if (medicalNotes !== undefined) update.medicalNotes = medicalNotes;
    if (weight != null && height != null && height > 0) {
      update.bmi = (weight / ((height / 100) ** 2)).toFixed(1);
    }

    const client = await User.findByIdAndUpdate(clientId, { $set: update }, { new: true })
      .select('name assignedCoach selectedPlanDuration fitnessGoal weight height bmi medicalNotes')
      .populate('assignedCoach', 'name profileImageUrl specialization planPricing');
    if (!client) return res.status(404).json({ error: 'Client not found.' });
    res.json({
      message: 'Coach and plan duration set. You can now ask for your AI plan.',
      client: {
        assignedCoach: client.assignedCoach,
        selectedPlanDuration: client.selectedPlanDuration,
        fitnessGoal: client.fitnessGoal,
        weight: client.weight,
        height: client.height,
        bmi: client.bmi
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
