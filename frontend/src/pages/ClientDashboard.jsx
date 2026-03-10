import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  Activity,
  Target,
  LayoutDashboard,
  ShoppingBag,
  MessageSquare,
  User,
  TrendingUp
} from 'lucide-react';
import AIChatBotClient from '../components/chat/AIChatBotClient';
import ProgressChart from '../components/analytics/ProgressChart';
import { plansApi, analyticsApi, subscriptionsApi } from '../api/api';

const NavItem = ({ icon, label, active = false, to, disabled, title }) => {
  const className = `flex items-center gap-4 p-3 rounded-xl transition ${
    disabled ? 'text-gray-600 cursor-not-allowed opacity-70' : 'cursor-pointer'
  } ${active ? 'bg-flex-blue text-white' : !disabled ? 'text-gray-500 hover:bg-gray-900 hover:text-white' : ''}`;
  const content = (
    <>
      {icon}
      <span className="font-bold">{label}</span>
    </>
  );
  if (to && !disabled) {
    return (
      <Link to={to} className={className} title={title}>
        {content}
      </Link>
    );
  }
  return (
    <span className={className} title={title || (disabled ? 'Subscribe to a coach to unlock chat' : undefined)}>
      {content}
    </span>
  );
};

const StatCard = ({ title, value, change, icon }) => (
  <div className="bg-flex-card p-6 rounded-3xl border border-gray-800">
    <div className="flex justify-between items-start mb-4">
      <div className="p-3 bg-black rounded-2xl">{icon}</div>
    </div>
    <h3 className="text-gray-400 text-sm font-medium">{title}</h3>
    <p className="text-2xl font-bold mt-1">{value}</p>
    <p className="text-xs text-flex-blue mt-2 font-bold">{change}</p>
  </div>
);

const WorkoutItem = ({ name, sets, time }) => (
  <div className="flex items-center justify-between p-4 bg-black/50 rounded-2xl border border-gray-800 hover:border-flex-blue/50 transition">
    <div>
      <p className="font-bold">{name}</p>
      <p className="text-sm text-gray-500">{sets}</p>
    </div>
    <span className="text-sm font-mono text-gray-400">{time}</span>
  </div>
);

const ClientDashboard = () => {
  const { user } = useApp();
  const displayName = user?.name || 'Habiba';
  const [currentPlan, setCurrentPlan] = useState(null);
  const [planLoading, setPlanLoading] = useState(true);
  const [progressData, setProgressData] = useState({ summary: null, history: [], aiInsights: null });
  const [progressLoading, setProgressLoading] = useState(true);
  const [progressError, setProgressError] = useState(null);
  const [logProgressOpen, setLogProgressOpen] = useState(false);
  const [logForm, setLogForm] = useState({ weight: '', muscleMass: '', bodyFatPercentage: '', notes: '' });
  const [logSubmitting, setLogSubmitting] = useState(false);
  const [planMessage, setPlanMessage] = useState(null);
  const [canChatWithCoach, setCanChatWithCoach] = useState(false);

  const fetchProgress = useCallback(() => {
    setProgressLoading(true);
    setProgressError(null);
    analyticsApi
      .getProgress()
      .then((data) => {
        setProgressData({
          summary: data.summary || null,
          history: data.history || [],
          aiInsights: data.aiInsights || null
        });
      })
      .catch((err) => {
        setProgressError(err.message || 'Failed to load progress data');
        setProgressData({ summary: null, history: [], aiInsights: null });
      })
      .finally(() => setProgressLoading(false));
  }, []);

  useEffect(() => {
    fetchProgress();
  }, [fetchProgress]);

  useEffect(() => {
    subscriptionsApi.getMe().then((data) => setCanChatWithCoach(!!data.canChatWithCoach)).catch(() => setCanChatWithCoach(false));
  }, []);

  const handleSubmitProgress = (e) => {
    e.preventDefault();
    const payload = {};
    if (logForm.weight !== '') payload.weight = Number(logForm.weight);
    if (logForm.muscleMass !== '') payload.muscleMass = Number(logForm.muscleMass);
    if (logForm.bodyFatPercentage !== '') payload.bodyFatPercentage = Number(logForm.bodyFatPercentage);
    if (logForm.notes?.trim()) payload.notes = logForm.notes.trim();
    if (Object.keys(payload).length === 0) return;
    setLogSubmitting(true);
    analyticsApi
      .submitProgress(payload)
      .then(() => {
        setLogForm({ weight: '', muscleMass: '', bodyFatPercentage: '', notes: '' });
        setLogProgressOpen(false);
        fetchProgress();
      })
      .catch(() => {})
      .finally(() => setLogSubmitting(false));
  };

  const fetchPlan = useCallback(() => {
    plansApi
      .getCurrent()
      .then((data) => setCurrentPlan(data.plan || null))
      .catch(() => setCurrentPlan(null))
      .finally(() => setPlanLoading(false));
  }, []);

  useEffect(() => {
    fetchPlan();
  }, [fetchPlan]);

  useEffect(() => {
    const wsUrl = import.meta.env.VITE_API_WS_URL || 'http://localhost:5000';
    let socket = null;
    let cancelled = false;
    import('socket.io-client').then(({ io }) => {
      if (!cancelled) {
        socket = io(wsUrl, { withCredentials: true });
        if (user?.id) socket.emit('join', user.id);
        socket.on('plan_ready', () => fetchPlan());
      }
    }).catch(() => {});
    return () => {
      cancelled = true;
      if (socket) socket.disconnect();
    };
  }, [user?.id, fetchPlan]);

  const exercises = currentPlan?.aiGeneratedContent?.exercises || [];
  const dietPlan = currentPlan?.aiGeneratedContent?.dietPlan;
  const coachNotes = currentPlan?.coachAdjustments;
  const { summary, history, aiInsights } = progressData;
  const chartData = history.map((r) => ({ date: r.date, weight: r.weight, muscle: r.muscle, bodyFatPercentage: r.bodyFatPercentage }));

  return (
    <div className="flex min-h-screen bg-flex-dark text-white font-sans">
      {/* Sidebar - FitnessAI style */}
      <aside className="w-64 bg-black border-r border-gray-800 p-6 flex flex-col shrink-0">
        <Link
          to="/"
          className="text-2xl font-black text-flex-blue mb-12 italic tracking-tight block hover:opacity-90"
        >
          FLEX ZONE
        </Link>
        <nav className="space-y-2 flex-1">
          <NavItem icon={<LayoutDashboard size={20} />} label="Dashboard" active />
          <NavItem icon={<Target size={20} />} label="Workout Plan" />
          <NavItem icon={<MessageSquare size={20} />} label="Coach Chat" to="/chat" disabled={!canChatWithCoach} />
          <NavItem icon={<ShoppingBag size={20} />} label="Supplements" to="/shop" />
        </nav>
        <div className="pt-6 border-t border-gray-800">
          <NavItem icon={<User size={20} />} label="My Profile" to="/profile" />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-y-auto">
        <header className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-10">
          <div>
            <h1 className="text-3xl font-bold">Welcome back, {displayName}! 👋</h1>
            <p className="text-gray-400 mt-1">Your AI Coach has updated your plan for today.</p>
          </div>
          <div className="flex flex-wrap gap-4">
            <Link
              to="/choose-coach"
              className="border border-flex-blue text-flex-blue px-5 py-2.5 rounded-xl font-bold hover:bg-flex-blue/10 transition"
            >
              Choose Coach & Plan
            </Link>
            <span className="border border-gray-600 px-5 py-2.5 rounded-xl font-bold text-gray-500 bg-gray-800/50" title="Only your coach can create plans. Subscribe to a coach, then they will generate and send plans for you.">
              Your coach creates your plan
            </span>
            <button type="button" className="border border-gray-600 px-5 py-2.5 rounded-xl font-bold hover:bg-gray-900 transition">
              Start Workout
            </button>
          </div>
        </header>

        {planMessage && (
          <div className="mb-6 p-4 rounded-2xl bg-flex-blue/20 border border-flex-blue text-flex-blue font-medium">
            {planMessage}
          </div>
        )}

        {/* Stats — from PROGRESS_REPORT when available, else profile */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <StatCard
            title="Current Weight"
            value={summary?.currentWeight != null ? `${summary.currentWeight} kg` : user?.weight != null ? `${user.weight} kg` : '—'}
            change={
              summary?.totalWeightChange != null
                ? `${summary.totalWeightChange > 0 ? '+' : ''}${summary.totalWeightChange} kg`
                : user?.bmi != null ? `BMI ${user.bmi}` : 'Log progress to track'
            }
            icon={<Activity className="w-6 h-6 text-blue-500" />}
          />
          <StatCard
            title="Status"
            value={summary?.currentStatus || '—'}
            change={summary?.muscleChange != null ? `Muscle: ${summary.muscleChange > 0 ? '+' : ''}${summary.muscleChange} kg` : 'Goal: ' + (user?.fitnessGoal || '—')}
            icon={<TrendingUp className="w-6 h-6 text-purple-500" />}
          />
          <StatCard
            title="BMI"
            value={user?.bmi != null ? String(user.bmi) : '—'}
            change={user?.fitnessGoal ? `Goal: ${user.fitnessGoal}` : 'Set in profile'}
            icon={<Target className="w-6 h-6 text-green-500" />}
          />
        </div>

        {/* Progress visualization — GET /api/analytics/progress */}
        <section className="bg-flex-card border border-gray-800 rounded-3xl p-8 mb-10">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <h2 className="text-xl font-bold">Performance Tracking</h2>
            <button
              type="button"
              onClick={() => setLogProgressOpen((v) => !v)}
              className="text-sm font-bold text-flex-blue hover:underline"
            >
              {logProgressOpen ? 'Cancel' : '+ Log progress'}
            </button>
          </div>
          {progressError && (
            <p className="text-amber-500 text-sm mb-4">{progressError}</p>
          )}
          {progressLoading ? (
            <p className="text-gray-500">Loading progress…</p>
          ) : (
            <>
              {logProgressOpen && (
                <form onSubmit={handleSubmitProgress} className="mb-6 p-4 bg-black/50 rounded-2xl border border-gray-800 flex flex-wrap gap-4 items-end">
                  <input
                    type="number"
                    step="0.1"
                    placeholder="Weight (kg)"
                    value={logForm.weight}
                    onChange={(e) => setLogForm((f) => ({ ...f, weight: e.target.value }))}
                    className="w-28 bg-gray-900 border border-gray-700 rounded-xl px-3 py-2 text-sm"
                  />
                  <input
                    type="number"
                    step="0.1"
                    placeholder="Muscle (kg)"
                    value={logForm.muscleMass}
                    onChange={(e) => setLogForm((f) => ({ ...f, muscleMass: e.target.value }))}
                    className="w-28 bg-gray-900 border border-gray-700 rounded-xl px-3 py-2 text-sm"
                  />
                  <input
                    type="number"
                    step="0.1"
                    placeholder="Body fat %"
                    value={logForm.bodyFatPercentage}
                    onChange={(e) => setLogForm((f) => ({ ...f, bodyFatPercentage: e.target.value }))}
                    className="w-28 bg-gray-900 border border-gray-700 rounded-xl px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Notes"
                    value={logForm.notes}
                    onChange={(e) => setLogForm((f) => ({ ...f, notes: e.target.value }))}
                    className="flex-1 min-w-[120px] bg-gray-900 border border-gray-700 rounded-xl px-3 py-2 text-sm"
                  />
                  <button type="submit" disabled={logSubmitting} className="bg-flex-blue px-4 py-2 rounded-xl font-bold text-sm disabled:opacity-70">
                    {logSubmitting ? 'Saving…' : 'Save'}
                  </button>
                </form>
              )}
              <ProgressChart chartData={chartData} />
              {aiInsights?.message && (
                <div className="mt-4 p-4 rounded-xl bg-flex-blue/10 border border-flex-blue/30 text-sm text-gray-300">
                  <span className="font-bold text-flex-blue block mb-1">AI Insights</span>
                  {aiInsights.message}
                </div>
              )}
            </>
          )}
        </section>

        {/* Current plan from coach (GET /api/plans/current) — updates on plan_ready */}
        <section className="bg-flex-card border border-gray-800 rounded-3xl p-8 mb-10">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <h2 className="text-xl font-bold">Today&apos;s AI Workout</h2>
            <span className="bg-flex-blue/20 text-flex-blue text-xs font-black px-3 py-1 rounded-full uppercase">
              {currentPlan ? 'Personalized' : 'No plan yet'}
            </span>
          </div>
          {planLoading ? (
            <p className="text-gray-500">Loading your plan…</p>
          ) : currentPlan && exercises.length > 0 ? (
            <>
              {coachNotes && (
                <div className="mb-4 p-3 bg-black/50 rounded-xl border border-gray-700 text-sm text-gray-300">
                  <span className="font-bold text-gray-400">Coach notes: </span>
                  {coachNotes}
                </div>
              )}
              <div className="space-y-4">
                {exercises.map((ex, i) => (
                  <WorkoutItem
                    key={i}
                    name={ex.name}
                    sets={`${ex.sets || 0} Sets x ${ex.reps || ''} ${ex.intensity ? ` · ${ex.intensity}` : ''}`}
                    time="—"
                  />
                ))}
              </div>
              {dietPlan && (
                <div className="mt-6 pt-6 border-t border-gray-800">
                  <h3 className="font-bold text-gray-400 mb-2">Diet (AI + Coach)</h3>
                  <p className="text-sm text-gray-500">
                    Calories: {dietPlan.calories} · P: {dietPlan.protein}g · C: {dietPlan.carbs}g · F: {dietPlan.fats}g
                  </p>
                </div>
              )}
            </>
          ) : (
            <p className="text-gray-500">Your coach will send your plan after review. Check back soon.</p>
          )}
        </section>

        {/* AI Assistant for Clients — recommendations, diet, calories */}
        <section className="max-w-md">
          <AIChatBotClient />
        </section>
      </main>
    </div>
  );
};

export default ClientDashboard;
