import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { sendMessage, getHistory, aiReply } from '../controllers/chatController.js';

const router = Router();

router.use(authenticate);

/** POST /api/chat/ai — AI chatbot reply with user profile context. Body: { message } */
router.post('/ai', aiReply);

/** POST /api/chat/send — save to CHAT_MESSAGE */
router.post('/send', sendMessage);

/** GET /api/chat/history/:userId — conversation with userId */
router.get('/history/:userId', getHistory);

export default router;
