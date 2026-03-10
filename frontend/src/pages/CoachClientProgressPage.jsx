import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ProgressChart from '../components/analytics/ProgressChart';
import { analyticsApi } from '../api/api';

/**
 * Coach view: progress report for a single client (GET /api/analytics/progress/:clientId).
 */
const CoachClientProgressPage = () => {
  const [searchParams] = useSearchParams();
  const clientId = searchParams.get('clientId');
  const [data, setData] = useState({ summary: null, history: [], aiInsights: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!clientId) {
      setError('No client selected.');
      setLoading(false);
      return;
    }
    analyticsApi
      .getProgress(clientId)
      .then(setData)
      .catch((err) => setError(err.message || 'Failed to load progress'))
      .finally(() => setLoading(false));
  }, [clientId]);

  const chartData = (data.history || []).map((r) => ({
    date: r.date,
    weight: r.weight,
    muscle: r.muscle,
    bodyFatPercentage: r.bodyFatPercentage
  }));

  return (
    <div className="min-h-screen bg-flex-dark text-white p-6 md:p-8">
      <div className="max-w-4xl mx-auto">
        <Link to="/coach" className="inline-block text-flex-blue font-bold hover:underline mb-8">
          ← Back to Coach Dashboard
        </Link>
        <h1 className="text-2xl font-bold mb-6">Client Progress Report</h1>
        {error && <p className="text-amber-500 mb-6">{error}</p>}
        {loading ? (
          <p className="text-gray-500">Loading…</p>
        ) : data.summary || chartData.length > 0 ? (
          <>
            {data.summary && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                <div className="bg-flex-card p-4 rounded-2xl border border-gray-800">
                  <p className="text-gray-500 text-xs uppercase">Current Weight</p>
                  <p className="text-xl font-bold">{data.summary.currentWeight ?? '—'} kg</p>
                </div>
                <div className="bg-flex-card p-4 rounded-2xl border border-gray-800">
                  <p className="text-gray-500 text-xs uppercase">Change</p>
                  <p className="text-xl font-bold">{data.summary.totalWeightChange != null ? `${data.summary.totalWeightChange > 0 ? '+' : ''}${data.summary.totalWeightChange}` : '—'} kg</p>
                </div>
                <div className="bg-flex-card p-4 rounded-2xl border border-gray-800">
                  <p className="text-gray-500 text-xs uppercase">Status</p>
                  <p className="text-xl font-bold">{data.summary.currentStatus || '—'}</p>
                </div>
                <div className="bg-flex-card p-4 rounded-2xl border border-gray-800">
                  <p className="text-gray-500 text-xs uppercase">Muscle change</p>
                  <p className="text-xl font-bold">{data.summary.muscleChange != null ? `${data.summary.muscleChange > 0 ? '+' : ''}${data.summary.muscleChange}` : '—'} kg</p>
                </div>
              </div>
            )}
            <div className="bg-flex-card border border-gray-800 rounded-3xl p-8 mb-6">
              <h2 className="text-lg font-bold mb-4">Progress over time</h2>
              <ProgressChart chartData={chartData} height={300} />
            </div>
            {data.aiInsights?.message && (
              <div className="p-4 rounded-xl bg-flex-blue/10 border border-flex-blue/30 text-sm text-gray-300">
                <span className="font-bold text-flex-blue block mb-1">AI Insights</span>
                {data.aiInsights.message}
              </div>
            )}
          </>
        ) : (
          <p className="text-gray-500">No progress data for this client yet.</p>
        )}
      </div>
    </div>
  );
};

export default CoachClientProgressPage;
