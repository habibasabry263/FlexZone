import React, { useState } from 'react';
import { Send, AlertTriangle, RefreshCw } from 'lucide-react';

/**
 * Final Review Interface — بيانات Gemini في حقول قابلة للتعديل، لمسات الكوتش ثم CONFIRM & SEND.
 */
const FinalReview = ({ planId, clientName = 'Client', initialExercises = [], dietPlan: initialDiet, onConfirm, onRegenerate }) => {
  const [exercises, setExercises] = useState(
    initialExercises.length
      ? initialExercises.map((e) => ({
          name: e.name || '',
          sets: String(e.sets ?? 3),
          reps: String(e.reps ?? '10'),
          intensity: e.intensity || 'moderate'
        }))
      : [{ name: '', sets: '3', reps: '10', intensity: 'moderate' }]
  );
  const [dietPlan, setDietPlan] = useState(
    initialDiet
      ? {
          calories: initialDiet.calories ?? 2000,
          protein: initialDiet.protein ?? 120,
          carbs: initialDiet.carbs ?? 220,
          fats: initialDiet.fats ?? 65
        }
      : null
  );

  const handleUpdate = (index, field, value) => {
    setExercises((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleConfirm = () => {
    onConfirm?.(exercises);
  };

  return (
    <div className="bg-flex-card border border-gray-800 rounded-[2.5rem] p-8 max-w-4xl mx-auto shadow-2xl">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8 border-b border-gray-800 pb-6">
        <div>
          <h2 className="text-2xl font-black italic">FINAL REVIEW</h2>
          <p className="text-gray-500 text-sm">
            Reviewing AI Draft for <span className="text-flex-blue">{clientName}</span>
          </p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => onRegenerate?.()}
            className="p-3 bg-gray-900 rounded-2xl text-gray-400 hover:text-white transition"
            aria-label="Regenerate"
          >
            <RefreshCw size={20} />
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="bg-flex-blue text-white px-6 py-3 rounded-2xl font-black italic flex items-center gap-2 hover:bg-blue-600 transition shadow-lg shadow-blue-900/40"
          >
            <Send size={18} /> CONFIRM & SEND
          </button>
        </div>
      </div>

      {/* Workout Adjustments */}
      <div className="space-y-6">
        <h3 className="text-flex-blue font-bold tracking-widest text-xs uppercase">Workout Adjustments</h3>
        {exercises.map((ex, idx) => (
          <div
            key={idx}
            className="p-5 bg-black/40 rounded-3xl border border-gray-800 group hover:border-flex-blue/30 transition"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input
                className="bg-transparent border-b border-gray-700 p-2 font-bold focus:border-flex-blue outline-none text-white placeholder-gray-500"
                placeholder="Exercise name"
                value={ex.name}
                onChange={(e) => handleUpdate(idx, 'name', e.target.value)}
              />
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  className="w-14 bg-transparent border-b border-gray-700 p-2 text-gray-400 focus:border-flex-blue outline-none"
                  placeholder="Sets"
                  value={ex.sets}
                  onChange={(e) => handleUpdate(idx, 'sets', e.target.value)}
                />
                <span className="text-gray-600">x</span>
                <input
                  type="text"
                  className="w-16 bg-transparent border-b border-gray-700 p-2 text-gray-400 focus:border-flex-blue outline-none"
                  placeholder="Reps"
                  value={ex.reps}
                  onChange={(e) => handleUpdate(idx, 'reps', e.target.value)}
                />
              </div>
              <div className="flex items-center gap-2 text-yellow-500 bg-yellow-500/10 px-3 py-1.5 rounded-xl text-[10px] font-bold w-fit">
                <AlertTriangle size={12} /> AI SUGGESTED
              </div>
            </div>
            {ex.intensity && (
              <p className="text-xs text-gray-500 mt-2">
                Intensity: <span className="text-gray-400">{ex.intensity}</span>
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Nutrition (if available) */}
      {dietPlan && (
        <div className="mt-8 pt-6 border-t border-gray-800">
          <h3 className="text-flex-blue font-bold tracking-widest text-xs uppercase mb-4">Nutrition (AI Draft)</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-black/40 rounded-2xl border border-gray-800">
            <div>
              <span className="text-gray-500 text-xs block">Calories</span>
              <span className="font-bold">{dietPlan.calories}</span>
            </div>
            <div>
              <span className="text-gray-500 text-xs block">Protein (g)</span>
              <span className="font-bold">{dietPlan.protein}</span>
            </div>
            <div>
              <span className="text-gray-500 text-xs block">Carbs (g)</span>
              <span className="font-bold">{dietPlan.carbs}</span>
            </div>
            <div>
              <span className="text-gray-500 text-xs block">Fats (g)</span>
              <span className="font-bold">{dietPlan.fats}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FinalReview;
