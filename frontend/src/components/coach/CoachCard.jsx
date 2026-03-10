import React from 'react';
import { Star, ShieldCheck } from 'lucide-react';

/**
 * بطاقة مدرب — هوية FlexZone (Dark Mode + أزرق حيوي).
 * تعرض: صورة، تخصص، تقييم، خبرة، سعر شهري، وزر الاشتراك.
 */
const CoachCard = ({ coach, onSubscribe, isLoading }) => {
  const price = coach.planPricing?.month1 ?? coach.price ?? 0;
  const rating = coach.rating ?? 4.5;
  const exp = coach.experienceYears ?? coach.exp ?? 5;
  const specialty = coach.specialization || coach.specialty || 'Fitness Coach';
  const isCertified = coach.isCertified ?? (Array.isArray(coach.certifications) && coach.certifications.length > 0);
  const imageUrl = coach.profileImageUrl || coach.image;

  return (
    <div className="relative bg-flex-card border border-gray-800 rounded-[2.5rem] p-6 hover:border-flex-blue/50 transition-all duration-300 group overflow-hidden">
      {/* خلفية تجميلية عند التحويم */}
      <div className="absolute -top-10 -right-10 w-32 h-32 bg-flex-blue/10 blur-[50px] group-hover:bg-flex-blue/20 transition-all" />

      <div className="relative flex flex-col items-center">
        {/* صورة المدرب */}
        <div className="relative mb-4">
          <img
            src={imageUrl || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + encodeURIComponent(coach.name || 'coach')}
            alt={coach.name}
            className="w-24 h-24 rounded-full object-cover border-2 border-flex-blue p-1 bg-gray-800"
          />
          {isCertified && (
            <div className="absolute bottom-0 right-0 bg-flex-blue p-1.5 rounded-full border-2 border-flex-card">
              <ShieldCheck size={14} className="text-white" />
            </div>
          )}
        </div>

        {/* تفاصيل المدرب */}
        <h3 className="text-xl font-black italic text-white uppercase tracking-tighter">{coach.name}</h3>
        <p className="text-flex-blue text-xs font-bold mb-3 uppercase tracking-widest">{specialty}</p>

        {/* التقييم والخبرة */}
        <div className="flex gap-4 mb-6">
          <div className="flex flex-col items-center">
            <span className="text-white font-bold text-sm flex items-center gap-1">
              {Number(rating).toFixed(1)} <Star size={12} className="text-yellow-500 fill-yellow-500" />
            </span>
            <span className="text-gray-500 text-[10px] uppercase">Rating</span>
          </div>
          <div className="w-px h-8 bg-gray-800" />
          <div className="flex flex-col items-center">
            <span className="text-white font-bold text-sm">{exp}+ Yrs</span>
            <span className="text-gray-500 text-[10px] uppercase">Exp</span>
          </div>
        </div>

        {/* السعر والاشتراك */}
        <div className="w-full bg-black/40 rounded-2xl p-4 mb-4 border border-gray-800">
          <div className="flex justify-between items-center">
            <span className="text-gray-400 text-xs font-bold uppercase">Monthly</span>
            <span className="text-white font-black text-lg">
              {price > 0 ? `${Number(price).toLocaleString('en-EG')} EGP` : '—'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSubscribe?.(coach)}
          disabled={isLoading}
          className="w-full bg-flex-blue hover:bg-flex-blue/90 text-white font-black py-3 rounded-xl italic transition-all shadow-lg shadow-flex-blue/20 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isLoading ? '…' : 'SUBSCRIBE NOW'}
        </button>
      </div>
    </div>
  );
};

export default CoachCard;
