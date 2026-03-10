import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { coachesApi, paymentApi } from '../api/api';
import CoachCard from '../components/coach/CoachCard';

const DURATIONS = [
  { months: 1, label: '1 Month', planDuration: '1 month' },
  { months: 3, label: '3 Months', planDuration: '3 months' },
  { months: 6, label: '6 Months', planDuration: '6 months' },
  { months: 12, label: '12 Months', planDuration: '12 months' }
];

const ChooseCoachPage = () => {
  const navigate = useNavigate();
  const { user } = useApp();
  const [step, setStep] = useState('coaches');
  const [coaches, setCoaches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCoach, setSelectedCoach] = useState(null);
  const [durationMonths, setDurationMonths] = useState(1);
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [error, setError] = useState(null);
  const [recommendLoading, setRecommendLoading] = useState(false);
  const [recommendation, setRecommendation] = useState(null);
  const [paymentRedirecting, setPaymentRedirecting] = useState(false);
  const recommendedCardRef = useRef(null);

  useEffect(() => {
    if (user?.role !== 'client') {
      navigate('/dashboard', { replace: true });
      return;
    }
    coachesApi
      .list()
      .then((data) => setCoaches(data.coaches || []))
      .catch(() => setCoaches([]))
      .finally(() => setLoading(false));
  }, [user?.role, navigate]);

  const handleSubscribe = (coach) => {
    setSelectedCoach(coach);
    setStep('pricing');
  };

  const handleHelpMeChoose = () => {
    setRecommendLoading(true);
    setRecommendation(null);
    coachesApi
      .recommend()
      .then((data) => {
        setRecommendation({ coachId: data.coachId, message: data.message });
        const el = recommendedCardRef.current;
        if (el && data.coachId) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      })
      .catch(() => setRecommendation({ coachId: null, message: 'Could not get recommendation.' }))
      .finally(() => setRecommendLoading(false));
  };

  const handleProceedToPayment = async () => {
    if (!selectedCoach) return;
    const packages = selectedCoach.subscriptionPackages || [];
    const usePackages = packages.length > 0;

    if (usePackages && selectedPackage != null) {
      const pkg = packages[selectedPackage];
      const price = Number(pkg.price);
      if (price < 0) {
        setError('Invalid price for this plan.');
        return;
      }
      setPaymentRedirecting(true);
      setError(null);
      try {
        const data = await paymentApi.createCheckoutSession({
          coachId: selectedCoach._id,
          coachName: selectedCoach.name,
          planDuration: pkg.durationLabel || `${pkg.durationWeeks} week(s)`,
          price
        });
        if (data.url) {
          window.location.href = data.url;
          return;
        }
        setError('No payment URL received.');
      } catch (err) {
        setError(err?.message || 'Failed to start checkout.');
      } finally {
        setPaymentRedirecting(false);
      }
      return;
    }

    const duration = DURATIONS.find((d) => d.months === durationMonths) || DURATIONS[0];
    const price = selectedCoach.planPricing?.[`month${duration.months}`];
    if (price == null || Number(price) < 0) {
      setError('Invalid price for this plan.');
      return;
    }
    setPaymentRedirecting(true);
    setError(null);
    try {
      const data = await paymentApi.createCheckoutSession({
        coachId: selectedCoach._id,
        coachName: selectedCoach.name,
        planDuration: duration.planDuration,
        price: Number(price)
      });
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      setError('No payment URL received.');
    } catch (err) {
      setError(err?.message || 'Failed to start checkout.');
    } finally {
      setPaymentRedirecting(false);
    }
  };

  if (user?.role !== 'client') return null;

  return (
    <div className="min-h-screen bg-flex-dark text-white p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <Link to="/dashboard" className="inline-block text-flex-blue font-bold hover:underline mb-8">
          ← Back to Dashboard
        </Link>
        <h1 className="text-3xl font-black italic mb-2">Choose your coach</h1>
        <p className="text-gray-400 mb-8">
          Subscribe to unlock chat and personalized plans. Pick a plan duration, pay, and you’re in.
        </p>

        {step === 'coaches' && (
          <>
            <div className="flex flex-wrap items-center gap-4 mb-8">
              <button
                type="button"
                onClick={handleHelpMeChoose}
                disabled={recommendLoading || coaches.length === 0}
                className="inline-flex items-center gap-2 bg-flex-blue/20 border border-flex-blue/50 text-flex-blue px-5 py-2.5 rounded-xl font-bold hover:bg-flex-blue/30 transition disabled:opacity-50"
              >
                <Sparkles size={18} />
                {recommendLoading ? 'Thinking…' : 'Help me choose'}
              </button>
            </div>
            {recommendation?.message && (
              <div
                className="mb-6 p-4 rounded-2xl bg-flex-blue/10 border border-flex-blue/30 text-gray-200 text-sm"
                role="status"
              >
                {recommendation.message}
                {recommendation.coachId && (
                  <span className="block mt-1 text-flex-blue font-medium">Scroll to the recommended coach below.</span>
                )}
              </div>
            )}
            {loading ? (
              <p className="text-gray-500">Loading coaches…</p>
            ) : coaches.length === 0 ? (
              <p className="text-gray-500">No coaches available yet. Check back later.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {coaches.map((c) => (
                  <div
                    key={c._id}
                    ref={recommendation?.coachId === String(c._id) ? recommendedCardRef : null}
                    className={recommendation?.coachId === String(c._id) ? 'ring-2 ring-flex-blue rounded-[2.5rem] ring-offset-2 ring-offset-flex-dark' : ''}
                  >
                    <CoachCard coach={c} onSubscribe={handleSubscribe} />
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {step === 'pricing' && selectedCoach && (
          <>
            <div className="flex items-center gap-4 p-4 bg-flex-card border border-gray-800 rounded-2xl mb-6">
              <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-800 shrink-0">
                {selectedCoach.profileImageUrl ? (
                  <img src={selectedCoach.profileImageUrl} alt={selectedCoach.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <User className="w-6 h-6 text-gray-500" />
                  </div>
                )}
              </div>
              <div>
                <p className="font-bold">{selectedCoach.name}</p>
                {selectedCoach.specialization && <p className="text-sm text-gray-400">{selectedCoach.specialization}</p>}
              </div>
            </div>
            <h2 className="text-xl font-bold mb-4">Select plan duration</h2>
            {(selectedCoach.subscriptionPackages || []).length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                {selectedCoach.subscriptionPackages.map((pkg, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedPackage(idx)}
                    className={`p-6 rounded-2xl border text-left transition ${
                      selectedPackage === idx
                        ? 'border-flex-blue bg-flex-blue/10 text-white'
                        : 'border-gray-800 bg-flex-card hover:border-gray-600'
                    }`}
                  >
                    <p className="font-bold">{pkg.name}</p>
                    <p className="text-sm text-gray-400 mt-1">{pkg.durationLabel}</p>
                    <p className="text-lg mt-1">{pkg.price != null ? `${Number(pkg.price).toLocaleString('en-EG')} EGP` : '—'}</p>
                    {pkg.description && <p className="text-xs text-gray-500 mt-2">{pkg.description}</p>}
                  </button>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 mb-8">
                {DURATIONS.map((d) => {
                  const price = selectedCoach.planPricing?.[`month${d.months}`];
                  return (
                    <button
                      key={d.months}
                      type="button"
                      onClick={() => { setDurationMonths(d.months); setSelectedPackage(null); }}
                      className={`p-6 rounded-2xl border text-left transition ${
                        !selectedCoach.subscriptionPackages?.length && durationMonths === d.months
                          ? 'border-flex-blue bg-flex-blue/10 text-white'
                          : 'border-gray-800 bg-flex-card hover:border-gray-600'
                      }`}
                    >
                      <p className="font-bold">{d.label}</p>
                      <p className="text-lg mt-1">{price != null ? `${Number(price).toLocaleString('en-EG')} EGP` : '—'}</p>
                    </button>
                  );
                })}
              </div>
            )}
            {(selectedCoach.subscriptionPackages || []).length > 0 && selectedPackage == null && (
              <p className="text-amber-500 mb-4">Select a package above.</p>
            )}
            {error && <p className="text-amber-500 mb-4">{error}</p>}
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => setStep('coaches')}
                className="border border-gray-600 px-6 py-3 rounded-2xl font-bold hover:bg-gray-800 transition"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleProceedToPayment}
                disabled={paymentRedirecting || ((selectedCoach.subscriptionPackages || []).length > 0 && selectedPackage == null)}
                className="bg-flex-blue px-6 py-3 rounded-2xl font-bold hover:opacity-90 disabled:opacity-60 transition"
              >
                {paymentRedirecting ? 'Redirecting…' : 'Proceed to payment'}
              </button>
            </div>
          </>
        )}

      </div>
    </div>
  );
};

export default ChooseCoachPage;
