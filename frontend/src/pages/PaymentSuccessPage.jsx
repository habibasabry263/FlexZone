import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle } from 'lucide-react';

/**
 * صفحة نجاح الدفع — بعد عودة المستخدم من Stripe Checkout.
 * الاشتراك يُفعَّل تلقائياً عبر Stripe Webhook.
 */
const PaymentSuccessPage = () => {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setInterval(() => setCountdown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [countdown]);

  useEffect(() => {
    if (countdown === 0) {
      window.location.href = '/dashboard';
    }
  }, [countdown]);

  return (
    <div className="min-h-screen bg-flex-dark text-white flex flex-col items-center justify-center p-6">
      <div className="max-w-md w-full text-center">
        <CheckCircle className="w-20 h-20 text-green-500 mx-auto mb-6" aria-hidden />
        <h1 className="text-2xl font-black italic mb-2">Payment successful</h1>
        <p className="text-gray-400 mb-6">
          Your subscription is active. You can now chat with your coach and use all features.
        </p>
        {sessionId && (
          <p className="text-gray-500 text-xs mb-6 font-mono truncate" title={sessionId}>
            Session: {sessionId.slice(0, 24)}…
          </p>
        )}
        <p className="text-gray-500 text-sm mb-8">
          Redirecting to dashboard in {countdown} second{countdown !== 1 ? 's' : ''}…
        </p>
        <Link
          to="/dashboard"
          className="inline-block bg-flex-blue text-white font-bold py-3 px-6 rounded-xl hover:opacity-90 transition"
        >
          Go to dashboard
        </Link>
      </div>
    </div>
  );
};

export default PaymentSuccessPage;
