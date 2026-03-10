import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ruler, Weight, Target, ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { onboardingApi } from '../api/api';

/**
 * Profile Setup & Goal Selection — System Design: collects Weight, Height (CLIENT ERD),
 * computes BMI in the frontend, prepares data for AI analysis.
 * BMI = weight(kg) / height(m)^2
 */
const GOALS = [
  { id: 'lose_fat', title: 'Lose Fat', desc: 'Burn calories & get lean' },
  { id: 'build_muscle', title: 'Build Muscle', desc: 'Increase strength & mass' },
  { id: 'stay_fit', title: 'Stay Fit', desc: 'Maintain healthy lifestyle' }
];

function getBmiCategory(bmi) {
  if (bmi <= 0) return '—';
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Healthy Weight';
  return 'Overweight';
}

const GoalCard = ({ title, desc, active, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`p-6 rounded-3xl border-2 transition-all cursor-pointer text-left w-full ${
      active
        ? 'border-flex-blue bg-flex-blue/10'
        : 'border-gray-800 bg-flex-card hover:border-gray-600'
    }`}
  >
    <h3 className="font-black text-lg mb-1">{title}</h3>
    <p className="text-gray-500 text-sm font-medium">{desc}</p>
  </button>
);

const OnboardingPage = () => {
  const navigate = useNavigate();
  const { user, setUser } = useApp();
  const [weight, setWeight] = useState(70);
  const [height, setHeight] = useState(175);
  const [bmi, setBmi] = useState(0);
  const [selectedGoal, setSelectedGoal] = useState('build_muscle');

  // BMI = weight(kg) / height(m)^2 — recalc when weight or height changes
  useEffect(() => {
    const heightInMeters = height / 100;
    const value = heightInMeters > 0 ? weight / (heightInMeters * heightInMeters) : 0;
    setBmi(Number(value.toFixed(1)));
  }, [weight, height]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleContinue = async () => {
    setError('');
    setSaving(true);
    try {
      const payload = {
        weight: Number(weight),
        height: Number(height),
        goal: selectedGoal
      };
      const data = await onboardingApi.save(payload);
      const u = data.user || {};
      setUser((prev) =>
        prev
          ? {
              ...prev,
              isNew: false,
              weight: u.weight,
              height: u.height,
              fitnessGoal: u.fitnessGoal,
              bmi: u.bmi,
              onboarding: {
                weight: payload.weight,
                height: payload.height,
                goal: selectedGoal,
                bmi
              }
            }
          : prev
      );
      navigate('/dashboard');
    } catch (err) {
      setError(err?.message || 'Failed to save. Try again.');
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    navigate('/login');
    return null;
  }

  return (
    <div className="min-h-screen bg-flex-dark text-white flex flex-col items-center py-12 px-4">
      {/* Progress Bar */}
      <div className="w-full max-w-md bg-gray-800 h-2 rounded-full mb-12">
        <div
          className="bg-flex-blue h-full w-2/3 rounded-full shadow-[0_0_15px_rgba(0,71,255,0.6)] transition-all duration-300"
          aria-hidden
        />
      </div>

      <div className="w-full max-w-2xl">
        <h1 className="text-4xl font-black mb-2 italic">BODY PROFILE</h1>
        <p className="text-gray-400 mb-10 font-medium">Let our AI calculate your starting point.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Inputs Section */}
          <div className="space-y-8">
            {/* Height Slider */}
            <div className="bg-flex-card p-6 rounded-[2rem] border border-gray-800">
              <div className="flex justify-between mb-4">
                <span className="flex items-center text-gray-400">
                  <Ruler size={18} className="mr-2" /> Height
                </span>
                <span className="font-bold text-flex-blue">{height} cm</span>
              </div>
              <input
                type="range"
                min="120"
                max="220"
                value={height}
                onChange={(e) => setHeight(Number(e.target.value))}
                className="w-full h-2 bg-black rounded-lg appearance-none cursor-pointer accent-flex-blue"
                aria-label="Height in cm"
              />
            </div>

            {/* Weight Slider */}
            <div className="bg-flex-card p-6 rounded-[2rem] border border-gray-800">
              <div className="flex justify-between mb-4">
                <span className="flex items-center text-gray-400">
                  <Weight size={18} className="mr-2" /> Weight
                </span>
                <span className="font-bold text-flex-blue">{weight} kg</span>
              </div>
              <input
                type="range"
                min="40"
                max="150"
                value={weight}
                onChange={(e) => setWeight(Number(e.target.value))}
                className="w-full h-2 bg-black rounded-lg appearance-none cursor-pointer accent-flex-blue"
                aria-label="Weight in kg"
              />
            </div>
          </div>

          {/* BMI Result Card (AI Analysis Prep) */}
          <div className="bg-gradient-to-br from-flex-blue to-flex-purple p-8 rounded-[2.5rem] flex flex-col justify-center items-center text-center shadow-2xl">
            <span className="text-white/80 font-bold text-sm uppercase tracking-widest mb-2">
              Your BMI Score
            </span>
            <div className="text-7xl font-black mb-4">{bmi || '—'}</div>
            <div className="bg-black/20 backdrop-blur-md px-4 py-2 rounded-full text-sm font-bold">
              {getBmiCategory(bmi)}
            </div>
            <p className="mt-6 text-white/70 text-sm italic">&quot;Data prepared for AI analysis&quot;</p>
          </div>
        </div>

        {/* Goal Selection */}
        <h2 className="text-2xl font-black mt-12 mb-6 flex items-center italic">
          <Target className="mr-3 text-flex-blue" /> CHOOSE YOUR GOAL
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {GOALS.map((g) => (
            <GoalCard
              key={g.id}
              title={g.title}
              desc={g.desc}
              active={selectedGoal === g.id}
              onClick={() => setSelectedGoal(g.id)}
            />
          ))}
        </div>

        {error && (
          <p className="mt-4 text-red-400 text-sm font-medium" role="alert">{error}</p>
        )}
        <button
          type="button"
          onClick={handleContinue}
          disabled={saving}
          className="w-full mt-12 bg-white text-black py-5 rounded-2xl font-black text-xl flex items-center justify-center group hover:bg-flex-blue hover:text-white transition-all disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {saving ? 'Saving…' : 'CONTINUE TO DASHBOARD'}
          <ChevronRight className="ml-2 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    </div>
  );
};

export default OnboardingPage;
