import React, { useState } from 'react';

const EditableExercise = ({ exercise, onChange }) => {
  const { name, sets, reps, duration, note } = exercise;

  return (
    <div className="p-4 bg-black rounded-2xl border border-gray-800 group hover:border-flex-blue transition">
      <div className="flex flex-wrap justify-between items-start gap-4">
        <div className="flex-1 min-w-[180px]">
          <input
            type="text"
            value={name}
            onChange={(e) => onChange({ ...exercise, name: e.target.value })}
            className="font-bold text-lg bg-transparent outline-none w-full border-b border-transparent focus:border-flex-blue pb-1"
            placeholder="Exercise name"
          />
          <input
            type="text"
            value={note}
            onChange={(e) => onChange({ ...exercise, note: e.target.value })}
            className="text-sm text-gray-500 italic bg-transparent outline-none w-full mt-1 border-b border-transparent focus:border-gray-600 pb-0.5"
            placeholder="Note (e.g. AI suggested...)"
          />
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={sets}
            onChange={(e) => onChange({ ...exercise, sets: e.target.value })}
            className="w-12 bg-gray-900 border border-gray-700 rounded-lg text-center p-1.5 text-sm"
            placeholder="Sets"
          />
          <span className="text-gray-600">x</span>
          <input
            type="text"
            value={reps || duration}
            onChange={(e) => onChange({ ...exercise, reps: e.target.value, duration: e.target.value })}
            className="w-16 bg-gray-900 border border-gray-700 rounded-lg text-center p-1.5 text-sm"
            placeholder="Reps/duration"
          />
        </div>
      </div>
    </div>
  );
};

/**
 * Coach Review Interface — AI-generated plan pending coach verification.
 * Workflow: AI Generation → Coach Review (edit/verify) → Confirm & Send to Client.
 */
const AIPlanReview = ({ clientName = 'Habiba', initialExercises, onConfirm, onRegenerate }) => {
  const [exercises, setExercises] = useState(
    initialExercises ?? [
      { name: 'Deadlift', sets: '3', reps: '10', note: 'AI suggested high intensity' },
      { name: 'Plank', sets: '3', duration: '60s', reps: '60s', note: "Safe for client's back" }
    ]
  );

  const updateExercise = (index, updated) => {
    setExercises((prev) => {
      const next = [...prev];
      next[index] = updated;
      return next;
    });
  };

  const handleConfirm = () => {
    onConfirm?.(exercises);
  };

  return (
    <div className="bg-flex-card border border-flex-blue/20 rounded-[2.5rem] p-8">
      <div className="flex flex-wrap justify-between items-start gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold flex flex-wrap items-center gap-2">
            <span className="bg-flex-blue text-[10px] px-2 py-1 rounded-md italic text-white">
              AI GENERATED
            </span>
            Review Plan for {clientName}
          </h2>
          <p className="text-sm text-gray-400 mt-1">
            Please verify the intensity before sending to client.
          </p>
        </div>
      </div>

      <div className="space-y-4 mb-8">
        {exercises.map((ex, index) => (
          <EditableExercise
            key={index}
            exercise={ex}
            onChange={(updated) => updateExercise(index, updated)}
          />
        ))}
      </div>

      <div className="flex flex-wrap gap-4">
        <button
          type="button"
          onClick={handleConfirm}
          className="flex-1 bg-flex-blue py-4 rounded-2xl font-black hover:bg-blue-700 transition shadow-lg shadow-blue-900/40"
        >
          CONFIRM & SEND TO CLIENT
        </button>
        <button
          type="button"
          onClick={() => onRegenerate?.()}
          className="px-8 border border-gray-700 rounded-2xl font-bold hover:bg-gray-900 transition"
        >
          Regenerate
        </button>
      </div>
    </div>
  );
};

export default AIPlanReview;
