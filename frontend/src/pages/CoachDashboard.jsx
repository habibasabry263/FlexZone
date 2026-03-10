import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  Users,
  User,
  Calendar,
  MessageSquare,
  TrendingUp,
  CheckCircle,
  Clock,
  AlertTriangle
} from 'lucide-react';
import AIChatBotCoach from '../components/chat/AIChatBotCoach';
import FinalReview from '../components/coach/FinalReview';
import CoachNotifications from '../components/coach/CoachNotifications';
import { plansApi, analyticsApi } from '../api/api';

const NavItem = ({ icon, label, active = false, to }) => {
  const className = `flex items-center gap-4 cursor-pointer p-4 rounded-2xl transition ${
    active ? 'bg-flex-blue text-white' : 'text-gray-500 hover:bg-gray-900 hover:text-white'
  }`;
  const content = (
    <>
      {icon}
      <span className="font-black italic">{label}</span>
    </>
  );
  if (to) {
    return <Link to={to} className={className}>{content}</Link>;
  }
  return <div className={className}>{content}</div>;
};

const CoachStatCard = ({ title, value, icon }) => (
  <div className="bg-flex-card p-6 rounded-[2rem] border border-gray-800 flex items-center gap-5">
    <div className="p-4 bg-black rounded-2xl">{icon}</div>
    <div>
      <h3 className="text-gray-400 text-sm font-bold uppercase tracking-wider">{title}</h3>
      <p className="text-3xl font-black mt-1">{value}</p>
    </div>
  </div>
);

const ClientRow = ({ clientId, name, goal, commitmentPercent, reportsCount }) => (
  <tr className="hover:bg-black/20 transition-colors group">
    <td className="py-5 font-bold">{name}</td>
    <td className="py-5 text-gray-400">{goal || '—'}</td>
    <td className="py-5">
      <div className="w-24 bg-gray-800 h-2 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full"
          style={{
            width: `${Math.min(100, Math.max(0, commitmentPercent || 0))}%`,
            background: (commitmentPercent || 0) >= 50 ? '#3b82f6' : (commitmentPercent || 0) >= 25 ? '#f59e0b' : '#ef4444'
          }}
        />
      </div>
      <span className="text-xs text-gray-500 ml-1">{commitmentPercent ?? 0}%</span>
    </td>
    <td className="py-5 text-gray-400 font-medium">{reportsCount ?? 0} reports</td>
    <td className="py-5">
      <Link
        to={`/coach/analytics?clientId=${clientId}`}
        className="text-flex-blue font-black hover:underline text-sm uppercase italic"
      >
        View Report
      </Link>
    </td>
  </tr>
);

function normalizePlan(plan) {
  const exercises = (plan.aiGeneratedContent?.exercises || []).map((e) => ({
    name: e.name || '',
    sets: String(e.sets ?? ''),
    reps: String(e.reps ?? ''),
    intensity: e.intensity
  }));
  return {
    id: plan._id,
    clientName: plan.clientName || 'Client',
    exercises: exercises.length ? exercises : [{ name: 'Exercise', sets: '3', reps: '10', intensity: 'moderate' }],
    dietPlan: plan.aiGeneratedContent?.dietPlan || null
  };
}

const COMMITMENT_ALERT_THRESHOLD = 40;

const CoachDashboard = () => {
  const { user } = useApp();
  const pendingPlansRef = useRef(null);
  const [pendingPlans, setPendingPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);
  const [clientsReport, setClientsReport] = useState([]);
  const [reportLoading, setReportLoading] = useState(true);
  const [createPlanOpen, setCreatePlanOpen] = useState(false);
  const [selectedClientForPlan, setSelectedClientForPlan] = useState(null);
  const [generatePlanLoading, setGeneratePlanLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    plansApi
      .getPending()
      .then((list) => {
        if (!cancelled) setPendingPlans(Array.isArray(list) ? list.map(normalizePlan) : []);
      })
      .catch(() => {
        if (!cancelled) setPendingPlans([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    analyticsApi
      .getCoachClientsReport()
      .then((data) => {
        if (!cancelled) setClientsReport(Array.isArray(data.report) ? data.report : []);
      })
      .catch(() => {
        if (!cancelled) setClientsReport([]);
      })
      .finally(() => {
        if (!cancelled) setReportLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const lowCommitmentClients = clientsReport.filter((c) => (c.commitmentPercent ?? 100) < COMMITMENT_ALERT_THRESHOLD);

  const handleConfirmPlan = (id) => async (exercises) => {
    const coachAdjustments = exercises
      .map((e) => `${e.name}: ${e.sets}x${e.reps || e.duration || ''} ${e.note || ''}`.trim())
      .join('; ');
    try {
      await plansApi.approve(id, { coachAdjustments });
      setPendingPlans((prev) => prev.filter((p) => p.id !== id));
      setMessage('Plan sent to client successfully!');
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      setMessage('Approval failed: ' + (err.message || 'Unknown error'));
    }
  };

  const handleRegenerate = (id) => () => {
    // Optional: call POST /api/workouts/generate with clientId from plan
  };

  const handleGeneratePlanForClient = async () => {
    if (!selectedClientForPlan) return;
    setGeneratePlanLoading(true);
    setMessage(null);
    try {
      const data = await plansApi.generateBasicPlan(selectedClientForPlan.clientId);
      setMessage(data.message || 'AI draft generated. Review it below and approve or edit.');
      setCreatePlanOpen(false);
      setSelectedClientForPlan(null);
      plansApi.getPending().then((list) => setPendingPlans(Array.isArray(list) ? list.map(normalizePlan) : []));
    } catch (err) {
      setMessage('Failed: ' + (err.message || 'Could not generate plan'));
    } finally {
      setGeneratePlanLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-flex-dark text-white font-sans">
      {/* Sidebar للمدرب */}
      <aside className="w-64 bg-black border-r border-gray-800 p-6 flex flex-col shrink-0">
        <Link
          to="/"
          className="text-2xl font-black text-flex-blue mb-12 italic tracking-tighter block hover:opacity-90"
        >
          FLEX COACH
        </Link>
        <nav className="space-y-2 flex-1">
          <NavItem icon={<Users size={20} />} label="My Clients" active to="/coach" />
          <NavItem icon={<Calendar size={20} />} label="Schedule" />
          <NavItem icon={<MessageSquare size={20} />} label="Messages" />
          <NavItem icon={<TrendingUp size={20} />} label="Analytics" to="/coach/analytics" />
          <NavItem icon={<User size={20} />} label="My Profile" to="/coach/profile" />
        </nav>
      </aside>

      {/* المحتوى الرئيسي */}
      <main className="flex-1 p-8 overflow-y-auto">
        <header className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-10">
          <div>
            <h1 className="text-3xl font-bold">Coach Overview</h1>
            <p className="text-gray-400 font-medium mt-1">You have 12 active clients this week.</p>
          </div>
          <button
            type="button"
            onClick={() => setCreatePlanOpen(true)}
            className="bg-flex-blue px-6 py-3 rounded-2xl font-black hover:opacity-90 transition shadow-lg shadow-blue-900/20 w-full sm:w-auto"
          >
            Create New Plan
          </button>
        </header>

        {/* Create plan modal: select client, then generate AI draft (coach-only) */}
        {createPlanOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70" onClick={() => !generatePlanLoading && setCreatePlanOpen(false)}>
            <div className="bg-flex-card border border-gray-800 rounded-2xl p-8 max-w-md w-full shadow-xl" onClick={(e) => e.stopPropagation()}>
              <h2 className="text-xl font-bold mb-4">Generate AI plan for client</h2>
              <p className="text-sm text-gray-400 mb-4">Select a client. An AI draft will be created for you to review and approve.</p>
              <div className="space-y-2 max-h-60 overflow-y-auto mb-6">
                {clientsReport.length === 0 && !reportLoading ? (
                  <p className="text-gray-500">No clients assigned yet. Clients subscribe to you from Choose Coach.</p>
                ) : (
                  clientsReport.map((c) => (
                    <button
                      key={c.clientId}
                      type="button"
                      onClick={() => setSelectedClientForPlan(selectedClientForPlan?.clientId === c.clientId ? null : { clientId: c.clientId, name: c.name })}
                      className={`w-full text-left p-4 rounded-xl border transition ${
                        selectedClientForPlan?.clientId === c.clientId ? 'border-flex-blue bg-flex-blue/10' : 'border-gray-800 hover:border-gray-600'
                      }`}
                    >
                      <span className="font-bold">{c.name}</span>
                      {c.fitnessGoal && <span className="text-gray-400 text-sm block">{c.fitnessGoal}</span>}
                    </button>
                  ))
                )}
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => { setCreatePlanOpen(false); setSelectedClientForPlan(null); }}
                  disabled={generatePlanLoading}
                  className="flex-1 border border-gray-600 py-3 rounded-xl font-bold hover:bg-gray-800 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleGeneratePlanForClient}
                  disabled={generatePlanLoading || !selectedClientForPlan}
                  className="flex-1 bg-flex-blue py-3 rounded-xl font-bold hover:opacity-90 disabled:opacity-50"
                >
                  {generatePlanLoading ? 'Generating…' : 'Generate draft'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* الإحصائيات السريعة */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <CoachStatCard
            title="Active Clients"
            value="24"
            icon={<Users className="w-6 h-6 text-blue-500" />}
          />
          <CoachStatCard
            title="Sessions Today"
            value="5"
            icon={<Clock className="w-6 h-6 text-purple-500" />}
          />
          <CoachStatCard
            title="Pending Payments"
            value="3"
            icon={<CheckCircle className="w-6 h-6 text-green-500" />}
          />
        </div>

        {/* Pending AI Plans — مراجعة وتأكيد قبل إرسال للعميل */}
        {message && (
          <div className="mb-6 p-4 rounded-2xl bg-flex-blue/20 border border-flex-blue text-flex-blue font-medium">
            {message}
          </div>
        )}

        {/* مركز التنبيهات — Persistent + Real-time (Socket new_ai_plan) */}
        <section className="mb-10">
          <CoachNotifications
            userId={user?.id}
            onReviewClick={() => pendingPlansRef.current?.scrollIntoView({ behavior: 'smooth' })}
          />
        </section>

        <section className="mb-10" ref={pendingPlansRef}>
          {loading ? (
            <p className="text-gray-500">Loading pending plans…</p>
          ) : pendingPlans.length > 0 ? (
            <>
              <h2 className="text-xl font-bold mb-6">Pending AI Plans</h2>
              <div className="space-y-6">
                {pendingPlans.map((plan) => (
                  <FinalReview
                    key={plan.id}
                    planId={plan.id}
                    clientName={plan.clientName}
                    initialExercises={plan.exercises}
                    dietPlan={plan.dietPlan}
                    onConfirm={handleConfirmPlan(plan.id)}
                    onRegenerate={handleRegenerate(plan.id)}
                  />
                ))}
              </div>
            </>
          ) : (
            <p className="text-gray-500">No plans pending review.</p>
          )}
        </section>

        {/* Automated Coach Insights — AI recommendations — AI recommendations for low adherence */}
        {lowCommitmentClients.length > 0 && (
          <section className="mb-10 p-6 rounded-2xl bg-amber-500/10 border border-amber-500/30">
            <h2 className="text-lg font-bold flex items-center gap-2 text-amber-400 mb-3">
              <AlertTriangle size={20} />
              AI Recommendations
            </h2>
            <p className="text-sm text-gray-400 mb-2">
              Consider reviewing plans for clients with low progress-report adherence:
            </p>
            <ul className="list-disc list-inside text-sm text-gray-300 space-y-1">
              {lowCommitmentClients.map((c) => (
                <li key={c.clientId}>
                  <strong>{c.name}</strong> — {c.commitmentPercent ?? 0}% commitment
                  {c.fitnessGoal ? ` · Goal: ${c.fitnessGoal}` : ''}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Client Progress Monitoring — from GET /api/analytics/coach/clients */}
        <section className="bg-flex-card border border-gray-800 rounded-[2.5rem] p-8">
          <h2 className="text-xl font-bold mb-6">Client Progress Monitoring</h2>
          {reportLoading ? (
            <p className="text-gray-500">Loading client report…</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[600px]">
                <thead>
                  <tr className="text-gray-500 border-b border-gray-800">
                    <th className="pb-4 font-bold">Client Name</th>
                    <th className="pb-4 font-bold">Current Goal</th>
                    <th className="pb-4 font-bold">Commitment</th>
                    <th className="pb-4 font-bold">Reports</th>
                    <th className="pb-4 font-bold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {clientsReport.map((c) => (
                    <ClientRow
                      key={c.clientId}
                      clientId={c.clientId}
                      name={c.name}
                      goal={c.fitnessGoal}
                      commitmentPercent={c.commitmentPercent}
                      reportsCount={c.progressReportsCount}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {!reportLoading && clientsReport.length === 0 && (
            <p className="text-gray-500">No assigned clients yet.</p>
          )}
        </section>

        {/* Coach Insights AI — alerts, progress reports */}
        <section className="mt-10 max-w-md">
          <AIChatBotCoach />
        </section>
      </main>
    </div>
  );
};

export default CoachDashboard;
