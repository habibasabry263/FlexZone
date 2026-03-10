import React, { useState, useEffect, useRef } from 'react';
import { Send, Bot, Sparkles } from 'lucide-react';
import { chatApi } from '../../api/api';

const wsUrl = import.meta.env.VITE_API_WS_URL || 'http://localhost:5000';

/**
 * غرفة الدردشة المشتركة — عميل + مدرب + AI.
 * تميّز بوضوح بين ردود المدرب وردود الـ AI مع Socket.io للوصول الفوري.
 */
const SharedChatRoom = ({ coachId, coachName, clientId }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);
  const socketRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // تحميل السجل من الـ API
  useEffect(() => {
    if (!coachId || !clientId) return;
    setLoading(true);
    chatApi
      .getHistory(coachId)
      .then((list) => {
        const normalized = (list || []).map((m) => ({
          _id: m._id,
          content: m.content,
          sender: m.isFromAi ? 'ai' : m.senderId?.toString() === clientId.toString() ? 'client' : 'coach',
          createdAt: m.createdAt,
          isFromAi: m.isFromAi
        }));
        setMessages(normalized);
      })
      .catch(() => setMessages([]))
      .finally(() => setLoading(false));
  }, [coachId, clientId]);

  // Socket: اتصال + join + استقبال الرسائل
  useEffect(() => {
    if (!clientId) return;
    let s = null;
    import('socket.io-client').then(({ io }) => {
      s = io(wsUrl, { withCredentials: true });
      socketRef.current = s;
      setSocket(s);
      s.emit('join', clientId);

      s.on('newMessage', (payload) => {
        const sender =
          payload.senderId?.toString() === clientId.toString() ? 'client' : 'coach';
        setMessages((prev) => {
          if (prev.some((m) => m._id === payload._id)) return prev;
          return [
            ...prev,
            {
              _id: payload._id,
              content: payload.content,
              sender,
              createdAt: payload.createdAt,
              isFromAi: payload.isFromAi === true
            }
          ];
        });
      });

      s.on('aiResponse', (payload) => {
        setAiLoading(false);
        const text = payload.text || payload.content;
        if (!text) return;
        setMessages((prev) => {
          if (payload._id && prev.some((m) => m._id === payload._id)) return prev;
          return [
            ...prev,
            {
              _id: payload._id || `ai-${Date.now()}`,
              content: text,
              sender: 'ai',
              createdAt: payload.createdAt || new Date().toISOString(),
              isFromAi: true
            }
          ];
        });
      });

      s.on('chatError', (err) => {
        setError(err?.error || 'Chat error');
      });
    });
    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, [clientId]);

  const sendMessage = (type = 'standard') => {
    const text = (input || '').trim();
    if (!text) return;

    setInput('');
    setError(null);

    if (type === 'ai') {
      setAiLoading(true);
      const userMsg = {
        _id: `temp-${Date.now()}`,
        content: text,
        sender: 'client',
        createdAt: new Date().toISOString(),
        isFromAi: false
      };
      setMessages((prev) => [...prev, userMsg]);
      if (socketRef.current) {
        socketRef.current.emit('aiQuestion', {
          userId: clientId,
          coachId,
          question: text
        });
      } else {
        setAiLoading(false);
        setError('Connection not ready.');
      }
      return;
    }

    // إرسال للمدرب
    const userMsg = {
      _id: `temp-${Date.now()}`,
      content: text,
      sender: 'client',
      createdAt: new Date().toISOString(),
      isFromAi: false
    };
    setMessages((prev) => [...prev, userMsg]);
    if (socketRef.current) {
      socketRef.current.emit('privateMessage', {
        senderId: clientId,
        receiverId: coachId,
        text
      });
    } else {
      setError('Connection not ready.');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage('standard');
    }
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  return (
    <div className="flex flex-col h-[600px] bg-flex-card rounded-[2.5rem] border border-gray-800 overflow-hidden">
      {/* Header */}
      <div className="p-5 border-b border-gray-800 flex justify-between items-center bg-black/40 shrink-0">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-full border-2 border-flex-blue bg-gray-800 flex items-center justify-center font-bold text-flex-blue">
              {(coachName || 'Coach')[0]}
            </div>
            <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-flex-card" title="Online" />
          </div>
          <div>
            <h4 className="text-white font-black text-sm uppercase italic">{coachName || 'Coach'}</h4>
            <p className="text-[10px] text-green-500 font-bold uppercase tracking-widest">Online</p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-flex-blue/10 px-3 py-1.5 rounded-full border border-flex-blue/20">
          <Bot size={14} className="text-flex-blue" />
          <span className="text-[10px] text-flex-blue font-black uppercase">AI Assistant Active</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-flex-dark/50">
        {loading ? (
          <p className="text-gray-500 text-sm">Loading conversation…</p>
        ) : (
          messages.map((m) => (
            <div
              key={m._id}
              className={`flex ${m.sender === 'client' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] p-4 rounded-3xl ${
                  m.sender === 'client'
                    ? 'bg-flex-blue text-white rounded-tr-none'
                    : m.sender === 'ai'
                      ? 'bg-gray-800 border border-flex-blue/30 text-gray-100 rounded-tl-none'
                      : 'bg-black/60 text-gray-200 border border-gray-700 rounded-tl-none'
                }`}
              >
                {m.sender === 'ai' && (
                  <div className="flex items-center gap-1 mb-1 text-[10px] font-black text-flex-blue uppercase">
                    <Sparkles size={10} /> AI Advice
                  </div>
                )}
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{m.content}</p>
                <p className={`text-[10px] mt-1 ${m.sender === 'client' ? 'text-white/80' : 'text-gray-500'}`}>
                  {formatTime(m.createdAt)}
                </p>
              </div>
            </div>
          ))
        )}
        {aiLoading && (
          <div className="flex justify-start">
            <div className="bg-gray-800 border border-flex-blue/30 rounded-3xl rounded-tl-none px-4 py-2 text-gray-400 text-sm">
              <span className="animate-pulse">AI is thinking…</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 bg-black/40 border-t border-gray-800 shrink-0">
        {error && (
          <p className="text-amber-500 text-xs mb-2" role="alert">{error}</p>
        )}
        <div className="flex gap-2">
          <input
            className="flex-1 bg-flex-card border border-gray-800 rounded-2xl px-4 py-3 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-flex-blue transition"
            placeholder="Type your message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button
            type="button"
            onClick={() => sendMessage('ai')}
            disabled={aiLoading}
            className="p-3 bg-gray-800 text-flex-blue rounded-2xl hover:bg-gray-700 transition disabled:opacity-50"
            title="Ask AI"
          >
            <Bot size={20} />
          </button>
          <button
            type="button"
            onClick={() => sendMessage('standard')}
            className="p-3 bg-flex-blue text-white rounded-2xl hover:opacity-90 transition"
            title="Send to coach"
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default SharedChatRoom;
