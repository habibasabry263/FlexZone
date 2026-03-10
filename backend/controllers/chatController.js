import ChatMessage from '../models/ChatMessage.js';
import User from '../models/User.js';
import { processNLP } from '../services/aiService.js';

/**
 * POST /api/chat/send — Save message to CHAT_MESSAGE.
 */
export async function sendMessage(req, res) {
  try {
    const { receiverId, content } = req.body;
    const senderId = req.user.userId;

    if (!receiverId || !content?.trim()) {
      return res.status(400).json({ error: 'receiverId and content are required.' });
    }

    const msg = new ChatMessage({ senderId, receiverId, content: content.trim() });
    await msg.save();

    res.status(201).json({ message: 'Message sent', msg });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * POST /api/chat/ai — رد الشات بوت (مع سياق المستخدم). Body: { message }
 */
export async function aiReply(req, res) {
  try {
    const userId = req.user?.userId;
    const { message } = req.body || {};
    const q = (message || '').trim();
    if (!q) return res.status(400).json({ error: 'message is required.' });

    let userContext = null;
    if (userId) {
      const user = await User.findById(userId).select('weight height fitnessGoal bmi').lean();
      if (user) userContext = { weight: user.weight, height: user.height, fitnessGoal: user.fitnessGoal, bmi: user.bmi };
    }
    const reply = await processNLP(q, userContext);
    res.json({ reply });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * GET /api/chat/history/:userId — Retrieve conversation with userId.
 */
export async function getHistory(req, res) {
  try {
    const me = req.user.userId;
    const other = req.params.userId;

    const messages = await ChatMessage.find({
      $or: [
        { senderId: me, receiverId: other },
        { senderId: other, receiverId: me }
      ]
    })
      .sort({ createdAt: 1 })
      .lean()
      .populate('senderId', 'name')
      .populate('receiverId', 'name');

    const list = messages.map((m) => ({
      _id: m._id,
      senderId: m.senderId?._id || m.senderId,
      receiverId: m.receiverId?._id || m.receiverId,
      content: m.content,
      isRead: m.isRead,
      isFromAi: m.isFromAi === true,
      createdAt: m.createdAt
    }));
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
