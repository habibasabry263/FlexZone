import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import SharedChatRoom from '../components/chat/SharedChatRoom';
import { useApp } from '../context/AppContext';
import { subscriptionsApi, coachesApi } from '../api/api';

/**
 * Client ↔ Coach ↔ AI — غرفة الدردشة المشتركة.
 * تُفعّل فقط عند وجود اشتراك مدفوع (canChatWithCoach).
 */
const ChatPage = () => {
  const { user } = useApp();
  const [canChatWithCoach, setCanChatWithCoach] = useState(false);
  const [subscription, setSubscription] = useState(null);
  const [coachName, setCoachName] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    subscriptionsApi
      .getMe()
      .then((data) => {
        setCanChatWithCoach(!!data.canChatWithCoach);
        setSubscription(data.subscription || null);
      })
      .catch(() => setCanChatWithCoach(false))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!subscription?.coachId) return;
    coachesApi
      .getById(subscription.coachId)
      .then((coach) => setCoachName(coach?.name || 'Coach'))
      .catch(() => setCoachName('Coach'));
  }, [subscription?.coachId]);

  return (
    <div className="min-h-screen bg-flex-dark text-white p-6 md:p-8">
      <div className="max-w-2xl mx-auto">
        <Link
          to="/dashboard"
          className="inline-block text-flex-blue font-bold hover:underline mb-6"
        >
          ← Back to Dashboard
        </Link>
        {loading ? (
          <p className="text-gray-400">Loading…</p>
        ) : !canChatWithCoach ? (
          <div className="bg-flex-card border border-gray-800 rounded-2xl p-8 text-center">
            <p className="text-gray-300 font-medium mb-4">Chat with your coach is available after you subscribe to a plan.</p>
            <Link
              to="/choose-coach"
              className="inline-block bg-flex-blue text-white px-6 py-3 rounded-xl font-bold hover:opacity-90 transition"
            >
              Choose Coach & Subscribe
            </Link>
          </div>
        ) : subscription?.coachId && user?.id ? (
          <SharedChatRoom
            coachId={subscription.coachId}
            coachName={coachName}
            clientId={user.id}
          />
        ) : (
          <p className="text-gray-400">Loading chat…</p>
        )}
      </div>
    </div>
  );
};

export default ChatPage;
