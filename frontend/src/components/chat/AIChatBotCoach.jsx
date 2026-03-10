import React from 'react';
import { TrendingUp } from 'lucide-react';

/**
 * AI for coaches — monitor progress, alerts, generate reports (simplified client management).
 */
const AIChatBotCoach = () => {
  return (
    <div className="bg-flex-card border border-purple-500/30 rounded-[2.5rem] p-6">
      <h3 className="text-purple-400 font-black italic mb-4 flex items-center gap-2">
        <TrendingUp size={18} /> COACH INSIGHTS AI
      </h3>
      <div className="bg-black/50 p-4 rounded-2xl space-y-3">
        <p className="text-xs text-gray-400 font-medium">
          ⚠️ <strong className="text-gray-300">Alert:</strong> Client &quot;Habiba&quot; hasn&apos;t
          logged her weight in 3 days.
        </p>
        <button
          type="button"
          className="w-full py-2 bg-purple-600/20 border border-purple-500/50 rounded-xl text-xs font-bold hover:bg-purple-600/30 transition text-purple-300"
        >
          Generate Progress Report
        </button>
      </div>
    </div>
  );
};

export default AIChatBotCoach;
