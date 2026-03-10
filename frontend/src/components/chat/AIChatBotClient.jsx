import React from 'react';

/**
 * AI Assistant for clients — recommendations, diet plans, calories (Use Case / NLP).
 */
const QuickAction = ({ label }) => (
  <button
    type="button"
    className="bg-flex-card border border-gray-800 rounded-xl py-3 px-4 text-sm font-bold hover:border-flex-blue hover:bg-flex-blue/10 transition text-left"
  >
    {label}
  </button>
);

const AIChatBotClient = () => {
  return (
    <div className="bg-black border-2 border-flex-blue/30 rounded-[2.5rem] p-6 shadow-[0_0_30px_rgba(0,71,255,0.1)]">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-flex-blue rounded-xl animate-pulse">
          <span className="text-xs font-black italic text-white">AI</span>
        </div>
        <h2 className="font-black italic text-xl text-white">FLEX AI ASSISTANT</h2>
      </div>

      <div className="space-y-4 mb-6">
        <div className="bg-flex-card p-4 rounded-2xl border-l-4 border-flex-blue">
          <p className="text-sm leading-relaxed text-gray-200">
            Based on your BMI of <strong className="text-white">22.4</strong>, I recommend
            increasing your protein intake to <strong className="text-white">140g</strong> today.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <QuickAction label="Suggest Lunch" />
        <QuickAction label="Modify Workout" />
      </div>
    </div>
  );
};

export default AIChatBotClient;
