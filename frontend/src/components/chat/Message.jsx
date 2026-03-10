import React from 'react';

/**
 * Single message bubble — Flex Blue for outgoing, dark for incoming (CHAT_MESSAGE).
 */
const Message = ({ bubble, isOwn, time }) => (
  <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
    <div
      className={`max-w-[85%] rounded-2xl px-4 py-3 ${
        isOwn
          ? 'bg-flex-blue text-white rounded-br-md'
          : 'bg-black/60 text-white border border-gray-800 rounded-bl-md'
      }`}
    >
      <p className="text-sm leading-relaxed">{bubble}</p>
      <p className={`text-xs mt-1 ${isOwn ? 'text-white/80' : 'text-gray-500'}`}>{time}</p>
    </div>
  </div>
);

export default Message;
