import ProgressReport from '../models/ProgressReport.js';
import Attendance from '../models/Attendance.js';
import User from '../models/User.js';
import WorkoutPlan from '../models/WorkoutPlan.js';
import Session from '../models/Session.js';
import pool from '../config/postgres.js';
import { generateProgressInsights } from '../services/aiService.js';

/**
 * 1. Data aggregation from PROGRESS_REPORT (Weight, BodyFatPercentage, MuscleMass)
 * 2. Chart-ready history + summary
 * 3. AI insights on trends
 */
export async function getClientProgress(req, res) {
  try {
    const clientId = req.params.clientId || req.user?.userId;
    if (!clientId) {
      return res.status(400).json({ error: 'clientId required.' });
    }
    const isOwn = req.user?.userId?.toString() === clientId?.toString();
    const isCoach = req.user?.role === 'coach';
    const isAdmin = req.user?.role === 'admin';
    if (!isOwn && !isCoach && !isAdmin) {
      return res.status(403).json({ error: 'Insufficient permissions.' });
    }

    const reports = await ProgressReport.find({ clientId })
      .sort({ reportedAt: 1 })
      .lean();

    if (reports.length === 0) {
      return res.status(200).json({
        summary: { totalWeightChange: 0, currentStatus: 'Stable', message: 'No progress data yet.' },
        history: [],
        aiInsights: null
      });
    }

    const initial = reports[0];
    const current = reports[reports.length - 1];
    const totalWeightChange = (current.weight ?? 0) - (initial.weight ?? 0);
    const muscleChange = (current.muscleMass ?? 0) - (initial.muscleMass ?? 0);
    const bodyFatChange = (current.bodyFatPercentage ?? 0) - (initial.bodyFatPercentage ?? 0);

    const chartData = reports.map((r) => ({
      date: r.reportedAt,
      weight: r.weight,
      bodyFatPercentage: r.bodyFatPercentage,
      muscle: r.muscleMass
    }));

    const summary = {
      initialWeight: initial.weight,
      currentWeight: current.weight,
      totalWeightChange,
      currentStatus: totalWeightChange < 0 ? 'Loss' : totalWeightChange > 0 ? 'Gain' : 'Stable',
      muscleChange,
      bodyFatChange
    };

    const aiInsights = await generateProgressInsights({
      summary,
      history: chartData
    });

    res.status(200).json({
      summary,
      history: chartData,
      aiInsights
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch analytics: ' + err.message });
  }
}

/**
 * Coach View: clients list + commitment to plan (adherence).
 * Commitment = ratio of progress reports submitted / approved plans (or similar).
 */
export async function getCoachClientsReport(req, res) {
  try {
    const coachId = req.user?.userId;
    if (!coachId) return res.status(401).json({ error: 'Authentication required.' });

    const clients = await User.find({ assignedCoach: coachId, role: 'client' })
      .select('name email weight height bmi fitnessGoal')
      .lean();

    const report = await Promise.all(
      clients.map(async (c) => {
        const plans = await WorkoutPlan.find({ clientId: c._id }).lean();
        const approved = plans.filter((p) => p.status === 'approved').length;
        const reportsCount = await ProgressReport.countDocuments({ clientId: c._id });
        const adherence = approved > 0 ? Math.min(100, Math.round((reportsCount / approved) * 50)) : 0;
        return {
          clientId: c._id,
          name: c.name,
          email: c.email,
          fitnessGoal: c.fitnessGoal,
          approvedPlansCount: approved,
          progressReportsCount: reportsCount,
          commitmentPercent: adherence
        };
      })
    );

    res.status(200).json({ report });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch coach report: ' + err.message });
  }
}

/**
 * Gym View: busiest times from ATTENDANCE (TimeIn / TimeOut).
 */
export async function getGymAttendanceReport(req, res) {
  try {
    const gymId = req.query.gymId || req.user?.userId;
    const days = Math.min(90, Math.max(1, parseInt(req.query.days, 10) || 30));
    const since = new Date();
    since.setDate(since.getDate() - days);

    const match = { timeIn: { $gte: since } };
    if (gymId) match.gymId = gymId;

    const sessions = await Attendance.find(match).lean();
    const byHour = {};
    for (let h = 0; h < 24; h++) byHour[h] = 0;

    for (const s of sessions) {
      const h = new Date(s.timeIn).getHours();
      byHour[h] = (byHour[h] || 0) + 1;
    }

    const busiestHours = Object.entries(byHour)
      .map(([hour, count]) => ({ hour: parseInt(hour, 10), count }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count);

    res.status(200).json({
      periodDays: days,
      totalSessions: sessions.length,
      byHour: Object.entries(byHour).map(([hour, count]) => ({ hour: parseInt(hour, 10), count })),
      busiestHours
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch gym report: ' + err.message });
  }
}

/**
 * Admin View: sales reports (orders) and active sessions/subscriptions.
 */
export async function getAdminSalesReport(req, res) {
  try {
    const client = await pool.connect();
    let ordersSummary = { totalOrders: 0, totalRevenue: 0, byStatus: {} };
    try {
      const orders = await client.query(
        'SELECT status, total_amount FROM orders'
      );
      for (const row of orders.rows) {
        ordersSummary.totalOrders += 1;
        ordersSummary.totalRevenue += Number(row.total_amount) || 0;
        ordersSummary.byStatus[row.status] = (ordersSummary.byStatus[row.status] || 0) + 1;
      }
    } catch (e) {
      // PostgreSQL not configured
    } finally {
      client.release();
    }

    const activeSessionsCount = await Session.countDocuments({ paymentStatus: 'paid' });
    const totalProgressReports = await ProgressReport.countDocuments();

    res.status(200).json({
      orders: ordersSummary,
      activePaidSessions: activeSessionsCount,
      totalProgressReports
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch admin report: ' + err.message });
  }
}

/**
 * Submit a progress report (Weight, BodyFatPercentage, MuscleMass).
 */
export async function submitProgressReport(req, res) {
  try {
    const clientId = req.user?.userId;
    if (!clientId) return res.status(401).json({ error: 'Authentication required.' });
    const { planId, weight, bodyFatPercentage, muscleMass, notes } = req.body || {};
    const doc = await ProgressReport.create({
      clientId,
      planId: planId || undefined,
      weight: weight != null ? Number(weight) : undefined,
      bodyFatPercentage: bodyFatPercentage != null ? Number(bodyFatPercentage) : undefined,
      muscleMass: muscleMass != null ? Number(muscleMass) : undefined,
      notes: notes || undefined
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ error: 'Failed to save progress report: ' + err.message });
  }
}

/**
 * Record attendance: TimeIn (and optional TimeOut). Gym can record for a user.
 */
export async function recordAttendance(req, res) {
  try {
    const canSetUser = req.user?.role === 'gym_owner' || req.user?.role === 'admin';
    const userId = canSetUser && req.body.userId ? req.body.userId : req.user?.userId;
    const { timeIn, timeOut } = req.body || {};
    if (!userId) return res.status(400).json({ error: 'userId required.' });
    const gymId = req.user?.role === 'gym_owner' ? req.user?.userId : undefined;
    const doc = await Attendance.create({
      userId,
      gymId: gymId || undefined,
      timeIn: timeIn ? new Date(timeIn) : new Date(),
      timeOut: timeOut ? new Date(timeOut) : undefined
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ error: 'Failed to record attendance: ' + err.message });
  }
}
