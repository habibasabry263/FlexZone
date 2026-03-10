import React, { useState } from 'react';
import { Send, Paperclip, MoreVertical } from 'lucide-react';
import Message from './Message';

/**
 * Client ↔ Coach chat — CHAT_MESSAGE table, human-to-human.
 * Flex Blue = outgoing, dark = incoming.
 */
const PrivateChat = ({ receiverName = 'Coach Ahmed', role = 'Coach' }) => {
  const [input, setInput] = useState('');

  return (
    <div className="flex flex-col h-[600px] bg-flex-card rounded-[2.5rem] border border-gray-800 overflow-hidden">
      {/* Chat Header */}
      <div className="p-6 bg-black border-b border-gray-800 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-flex-blue rounded-full flex items-center justify-center font-bold text-lg">
            {receiverName[0]}
          </div>
          <div>
            <h3 className="font-bold">{receiverName}</h3>
            <p className="text-xs text-green-500 font-bold uppercase tracking-widest">{role}</p>
          </div>
        </div>
        <button type="button" aria-label="More options" className="text-gray-500 hover:text-white p-1">
          <MoreVertical size={20} />
        </button>
      </div>

      {/* Messages Area */}
      <div className="flex-1 p-6 overflow-y-auto space-y-4 bg-flex-dark/50">
        <Message
          bubble="Welcome! How is the new workout plan going?"
          isOwn={false}
          time="10:00 AM"
        />
        <Message
          bubble="It's challenging but I feel great. Especially the squats!"
          isOwn={true}
          time="10:05 AM"
        />
      </div>

      {/* Input Area */}
      <div className="p-6 bg-black border-t border-gray-800 flex items-center gap-4 shrink-0">
        <button
          type="button"
          className="text-gray-500 hover:text-white p-1"
          aria-label="Attach file"
        >
          <Paperclip size={20} />
        </button>
        <input
          type="text"
          placeholder="Write a message..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-1 bg-flex-card border border-gray-800 rounded-2xl py-3 px-6 text-white placeholder-gray-500 outline-none focus:border-flex-blue transition"
        />
        <button
          type="button"
          className="bg-flex-blue p-3 rounded-2xl shadow-lg shadow-blue-900/40 hover:opacity-90 transition"
          aria-label="Send"
        >
          <Send size={20} className="text-white" />
        </button>
      </div>
    </div>
  );
};

export default PrivateChat;
