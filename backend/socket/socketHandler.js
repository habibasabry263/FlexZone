import { Server } from 'socket.io';
import ChatMessage from '../models/ChatMessage.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { processNLP } from '../services/aiService.js';

const userSockets = new Map(); // userId -> Set(socketId) for multi-tab

/**
 * Real-time Chat: privateMessage (client–coach), aiQuestion (AI chatbot).
 * Notifications when receiver is offline (View Notification).
 */
export function attachSocket(server) {
  const io = new Server(server, {
    cors: { origin: true }
  });

  io.on('connection', (socket) => {
    console.log('User connected to chat:', socket.id);

    socket.on('join', (userId) => {
      if (!userId) return;
      const id = String(userId);
      socket.join(id);
      if (!userSockets.has(id)) userSockets.set(id, new Set());
      userSockets.get(id).add(socket.id);
    });

    socket.on('privateMessage', async (data) => {
      try {
        const { senderId, receiverId, text } = data;
        if (!senderId || !receiverId || !text?.trim()) return;

        const message = new ChatMessage({
          senderId,
          receiverId,
          content: text.trim(),
          isRead: false
        });
        await message.save();

        const receiverIdStr = String(receiverId);
        const payload = {
          _id: message._id,
          senderId: message.senderId,
          receiverId: message.receiverId,
          content: message.content,
          isRead: message.isRead,
          createdAt: message.createdAt
        };

        const isReceiverOnline = userSockets.has(receiverIdStr);
        if (isReceiverOnline) {
          io.to(receiverIdStr).emit('newMessage', payload);
        } else {
          const sender = await User.findById(senderId).select('name').lean();
          await Notification.create({
            userId: receiverId,
            senderId,
            title: 'New message',
            message: `New message from ${sender?.name || 'Someone'}`,
            isRead: false
          });
        }

        socket.emit('newMessage', payload);
      } catch (err) {
        socket.emit('chatError', { error: err.message });
      }
    });

    socket.on('aiQuestion', async (data) => {
      try {
        const { userId, coachId, question } = data;
        const q = (question || '').trim();
        if (!q) return;

        let userContext = null;
        if (userId) {
          const user = await User.findById(userId).select('weight height fitnessGoal bmi').lean();
          if (user) userContext = { weight: user.weight, height: user.height, fitnessGoal: user.fitnessGoal, bmi: user.bmi };
        }
        const aiText = await processNLP(q, userContext);

        if (coachId && userId) {
          const aiMessage = new ChatMessage({
            senderId: coachId,
            receiverId: userId,
            content: aiText,
            isFromAi: true,
            isRead: false
          });
          await aiMessage.save();
          const payload = {
            _id: aiMessage._id,
            senderId: aiMessage.senderId,
            receiverId: aiMessage.receiverId,
            content: aiMessage.content,
            isFromAi: true,
            createdAt: aiMessage.createdAt
          };
          socket.emit('aiResponse', { ...payload, text: aiText, type: 'bot' });
        } else {
          socket.emit('aiResponse', { text: aiText, type: 'bot' });
        }
      } catch (err) {
        socket.emit('aiResponse', {
          text: 'عذراً، حدث خطأ. جرّب سؤالاً آخر.',
          type: 'bot'
        });
      }
    });

    socket.on('markRead', async (messageId) => {
      try {
        await ChatMessage.findByIdAndUpdate(messageId, { isRead: true });
      } catch (_) {}
    });

    socket.on('disconnect', () => {
      for (const [userId, set] of userSockets) {
        set.delete(socket.id);
        if (set.size === 0) userSockets.delete(userId);
      }
      console.log('User disconnected:', socket.id);
    });
  });

  return io;
}
