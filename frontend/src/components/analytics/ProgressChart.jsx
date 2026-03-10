import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

/**
 * Progress visualization — Weight & Muscle over time from PROGRESS_REPORT.
 * chartData: [{ date, weight, muscle, bodyFatPercentage? }]
 */
const formatDate = (d) => {
  if (!d) return '';
  const date = new Date(d);
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
};

const ProgressChart = ({ chartData, height = 280 }) => {
  const data = (chartData || []).map((r) => ({
    name: formatDate(r.date),
    Weight: r.weight != null ? Number(r.weight) : null,
    Muscle: r.muscle != null ? Number(r.muscle) : null,
    'Body fat %': r.bodyFatPercentage != null ? Number(r.bodyFatPercentage) : null
  }));

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center rounded-2xl bg-black/30 border border-gray-800" style={{ height }}>
        <p className="text-gray-500 text-sm">Add progress entries to see your chart.</p>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#333" />
        <XAxis dataKey="name" stroke="#888" fontSize={11} tickLine={false} />
        <YAxis stroke="#888" fontSize={11} tickLine={false} />
        <Tooltip
          contentStyle={{ background: '#0f0f0f', border: '1px solid #333', borderRadius: '12px' }}
          labelStyle={{ color: '#94a3b8' }}
          formatter={(value) => (value != null ? value : '—')}
          labelFormatter={(label) => `Date: ${label}`}
        />
        <Legend wrapperStyle={{ fontSize: '12px' }} />
        <Line type="monotone" dataKey="Weight" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} name="Weight (kg)" />
        <Line type="monotone" dataKey="Muscle" stroke="#8b5cf6" strokeWidth={2} dot={{ r: 3 }} name="Muscle (kg)" />
        <Line type="monotone" dataKey="Body fat %" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} name="Body fat %" />
      </LineChart>
    </ResponsiveContainer>
  );
};

export default ProgressChart;
