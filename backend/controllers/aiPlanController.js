import WorkoutPlan from '../models/WorkoutPlan.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { fetchPlanFromAI } from '../services/aiService.js';

/**
 * 1. جلب بيانات العميل من MongoDB (الوزن، الطول، الهدف)
 * 2. تحليل البيانات (حساب BMI تلقائياً)
 * 3. استدعاء الـ AI لتوليد الخطة بناءً على الهدف
 * 4. حفظ الخطة بحالة pending_review
 * 5. إشعار المدرب للمراجعة والـ Confirmation
 */
export async function generateInitialPlan(req, res) {
  try {
    const coachId = req.user?.userId;
    const clientId = req.body?.clientId;
    if (!clientId) {
      return res.status(400).json({ error: 'clientId is required. Only coaches can generate plans for their clients.' });
    }

    const clientData = await User.findById(clientId);
    if (!clientData) {
      return res.status(404).json({ message: 'Client not found' });
    }
    if (clientData.role !== 'client') {
      return res.status(400).json({ error: 'Target user is not a client.' });
    }
    if (clientData.assignedCoach && String(clientData.assignedCoach) !== String(coachId)) {
      return res.status(403).json({ error: 'You can only generate plans for clients assigned to you.' });
    }

    const bmi = (
      clientData.weight /
      (clientData.height / 100) ** 2
    ).toFixed(1);

    const aiProposal = await fetchPlanFromAI({
      goal: clientData.fitnessGoal,
      bmi,
      medicalNotes: clientData.medicalNotes,
      weight: clientData.weight,
      height: clientData.height
    });

    const newPlan = new WorkoutPlan({
      clientId: clientId,
      coachId: coachId,
      clientName: clientData.name,
      status: 'pending_review',
      aiGeneratedContent: aiProposal,
      createdAt: new Date()
    });

    await newPlan.save();

    await Notification.create({
      userId: coachId,
      title: 'New plan ready for review',
      message: `AI draft for ${clientData.name} is ready. Review and approve in Final Review.`,
      isRead: false
    });
    const io = req.app.get('io');
    if (io) {
      io.to(String(coachId)).emit('new_ai_plan', {
        clientName: clientData.name,
        planId: newPlan._id
      });
    }

    res.status(201).json({
      message: 'AI Plan generated and sent to coach for verification',
      planId: newPlan._id
    });
  } catch (error) {
    res.status(500).json({
      error: 'AI Generation Failed: ' + error.message
    });
  }
}

/**
 * Coach Confirmation API — Use Case: تأكيد الجلسات والخطط.
 * تحديث حالة الخطة وإضافة تعديلات المدرب؛ عند القبول إشعار العميل (placeholder).
 */
export async function coachApproval(req, res) {
  try {
    const { planId, status, adjustments } = req.body;

    if (!planId || !status) {
      return res.status(400).json({ error: 'planId and status (approved|rejected) required.' });
    }
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'status must be approved or rejected.' });
    }

    const updatedPlan = await WorkoutPlan.findByIdAndUpdate(
      planId,
      {
        status,
        coachAdjustments: adjustments ?? undefined,
        updatedAt: new Date(),
        ...(req.user?.userId && { coachId: req.user.userId })
      },
      { new: true }
    );

    if (!updatedPlan) {
      return res.status(404).json({ error: 'Plan not found' });
    }

    if (status === 'approved') {
      // إرسال إشعار فوري للعميل (Notification) — placeholder
      // e.g. push, email, or in-app notification
    }

    res.status(200).json({
      message: `Plan ${status} successfully`,
      data: updatedPlan
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}
