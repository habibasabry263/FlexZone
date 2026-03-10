import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { CreditCard, CheckCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { subscriptionsApi } from '../api/api';

/**
 * صفحة الدفع للاشتراك — بعد اختيار المدرب والمدة.
 * تستقبل من state: { subscriptionId, coachName, planDuration }.
 * زر "Confirm payment" يفعّل الاشتراك (PATCH completed) ثم التوجيه للداشبورد.
 */
const CheckoutSubscriptionPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useApp();
  const state = location.state || {};
  const { subscriptionId, coachName, planDuration } = state;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (user?.role !== 'client') {
      navigate('/dashboard', { replace: true });
      return;
    }
    if (!subscriptionId) {
      navigate('/choose-coach', { replace: true });
    }
  }, [user?.role, subscriptionId, navigate]);

  const handleConfirmPayment = async () => {
    if (!subscriptionId) return;
    setError(null);
    setLoading(true);
    try {
      await subscriptionsApi.completePayment(subscriptionId);
      setDone(true);
      setTimeout(() => navigate('/dashboard', { replace: true }), 1500);
    } catch (err) {
      setError(err?.message || 'Payment failed.');
      setLoading(false);
    }
  };

  if (!subscriptionId) return null;

  return (
    <div className="min-h-screen bg-flex-dark text-white p-6 md:p-8 flex flex-col items-center justify-center">
      <div className="max-w-md w-full bg-flex-card border border-gray-800 rounded-[2.5rem] p-8">
        {done ? (
          <div className="text-center">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-xl font-black italic mb-2">Payment successful</h2>
            <p className="text-gray-400">Redirecting to dashboard…</p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-flex-blue/20 rounded-2xl">
                <CreditCard className="w-8 h-8 text-flex-blue" />
              </div>
              <h1 className="text-2xl font-black italic">Complete subscription</h1>
            </div>
            <div className="bg-black/40 rounded-2xl p-4 mb-6 border border-gray-800 space-y-2">
              {coachName && <p className="text-gray-300"><span className="text-gray-500">Coach:</span> {coachName}</p>}
              {planDuration && <p className="text-gray-300"><span className="text-gray-500">Plan:</span> {planDuration}</p>}
            </div>
            {error && <p className="text-amber-500 text-sm mb-4" role="alert">{error}</p>}
            <button
              type="button"
              onClick={handleConfirmPayment}
              disabled={loading}
              className="w-full bg-flex-blue hover:bg-flex-blue/90 text-white font-black py-4 rounded-xl italic transition disabled:opacity-60"
            >
              {loading ? 'Processing…' : 'Confirm payment'}
            </button>
            <p className="text-gray-500 text-xs text-center mt-4">
              In production this step would redirect to Stripe/Fawry. Here we simulate success.
            </p>
          </>
        )}
      </div>
      <Link to="/choose-coach" className="mt-6 text-flex-blue font-bold hover:underline">
        ← Back to coaches
      </Link>
    </div>
  );
};

export default CheckoutSubscriptionPage;
