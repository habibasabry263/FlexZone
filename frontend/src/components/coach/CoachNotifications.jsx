import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { Bell, CheckCircle, ArrowRight } from 'lucide-react';
import { notificationsApi } from '../../api/api';

function formatTime(dateStr) {
  if (!dateStr) return 'Just now';
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now - d;
  if (diffMs < 60000) return 'Just now';
  if (diffMs < 3600000) return `${Math.floor(diffMs / 60000)}m ago`;
  if (diffMs < 86400000) return `${Math.floor(diffMs / 3600000)}h ago`;
  return d.toLocaleDateString();
}

export default function CoachNotifications({ onReviewClick, userId }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const pendingSectionRef = useRef(null);

  const fetchNotifications = () => {
    notificationsApi
      .list()
      .then((list) => {
        const mapped = (Array.isArray(list) ? list : []).map((n) => ({
          id: n._id,
          type: 'AI_PLAN',
          clientName: n.title === 'خطة جديدة للمراجعة' ? (n.message?.match(/لـ\s+(.+?)\s+بانتظار/)?.[1] || 'Client') : (n.title || 'Notification'),
          message: n.message || 'AI has generated a new Basic Plan for your review.',
          time: formatTime(n.createdAt),
          isRead: n.isRead
        }));
        setNotifications(mapped);
      })
      .catch(() => setNotifications([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  useEffect(() => {
    if (!userId) return;
    const wsUrl = import.meta.env.VITE_API_WS_URL || 'http://localhost:5000';
    const socket = io(wsUrl, { withCredentials: true });
    socket.emit('join', userId);
    socket.on('new_ai_plan', (data) => {
      setNotifications((prev) => [
        {
          id: `rt-${Date.now()}`,
          type: 'AI_PLAN',
          clientName: data.clientName || 'Client',
          message: 'AI Plan generated. Verification required.',
          time: 'Now',
          isRead: false
        },
        ...prev
      ]);
      fetchNotifications();
    });
    return () => socket.disconnect();
  }, [userId]);

  const handleMarkRead = (notif) => {
    if (notif.id.startsWith('rt-')) {
      setNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n)));
      return;
    }
    notificationsApi.markRead(notif.id).then(() => {
      setNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n)));
    }).catch(() => {});
  };

  const handleReview = (notif) => {
    handleMarkRead(notif);
    if (typeof onReviewClick === 'function') {
      onReviewClick();
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="bg-flex-card rounded-[2.5rem] p-6 border border-gray-800 shadow-2xl">
      <div className="flex items-center justify-between mb-6 px-2">
        <h3 className="text-xl font-bold flex items-center gap-2">
          <Bell className="text-flex-blue" size={24} />
          Activity Feed
        </h3>
        {unreadCount > 0 && (
          <span className="bg-red-500 text-[10px] px-2 py-0.5 rounded-full font-black animate-pulse">
            NEW
          </span>
        )}
      </div>

      {loading ? (
        <p className="text-gray-500 text-sm">Loading…</p>
      ) : (
        <div className="space-y-4">
          {notifications.length === 0 ? (
            <p className="text-gray-500 text-sm">No notifications yet.</p>
          ) : (
            notifications.map((notif) => (
              <div
                key={notif.id}
                className={`p-5 rounded-3xl border transition-all ${
                  notif.isRead ? 'bg-transparent border-gray-800' : 'bg-flex-blue/5 border-flex-blue/20'
                } hover:border-flex-blue/50 group`}
              >
                <div className="flex gap-4 items-start">
                  <div className="bg-flex-blue/20 p-3 rounded-2xl text-flex-blue shrink-0">
                    <CheckCircle size={20} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start gap-2">
                      <p className="font-bold text-sm text-gray-300 uppercase tracking-tighter truncate">
                        {notif.clientName}
                      </p>
                      <span className="text-[10px] text-gray-500 font-medium shrink-0">{notif.time}</span>
                    </div>
                    <p className="text-sm text-white mt-1 font-medium">{notif.message}</p>

                    <button
                      type="button"
                      onClick={() => handleReview(notif)}
                      className="mt-4 flex items-center gap-2 text-xs font-black text-flex-blue italic hover:text-white transition group/btn"
                    >
                      REVIEW AI PLAN
                      <ArrowRight size={14} className="group-hover/btn:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
