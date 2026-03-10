# FlexZone Backend — Hybrid Architecture

Node.js + Express. **MongoDB** (users, chat, workout plans + AI). **PostgreSQL** (orders, marketplace). JWT auth + role-based middleware.

## Project structure

```
backend/
├── config/
│   └── postgres.js       # Pool + init orders / order_items
├── controllers/
│   ├── workoutController.js   # generateAIPlan, listPending, approve, reject
│   ├── aiPlanController.js    # generateInitialPlan, coachApproval
│   ├── chatController.js      # send, history
│   └── orderController.js     # create order, list orders
├── middleware/
│   └── auth.js           # authenticate (JWT), requireRole(...)
├── models/
│   ├── User.js            # USER + CLIENT; assignedCoach (ref)
│   ├── WorkoutPlan.js     # pending_review | approved | rejected; updatedAt
│   ├── ChatMessage.js     # CHAT_MESSAGE (MongoDB)
│   └── ProgressReport.js  # ERD: Weight, MuscleMass for AI adjustment
├── routes/
│   ├── auth.js           # register, login
│   ├── workouts.js       # generate, pending, approve, reject
│   ├── chat.js           # send, history/:userId
│   └── orders.js         # POST /, GET /
├── services/
│   └── aiService.js     # AI recommendation logic (mock → replace with GPT)
├── server.js
└── .env.example
```

## Setup

```bash
cd backend
cp .env.example .env
# MONGO_URI, JWT_SECRET; optional: DATABASE_URL for PostgreSQL
npm install
npm run dev
```

## Database

### MongoDB
- **User:** name, email, passwordHash, role (client|coach|admin|gym_owner), fitnessGoal, weight, height, bmi, medicalNotes, assignedCoach (ref).
- **WorkoutPlan:** clientId, coachId, status (pending_review | approved | rejected), aiGeneratedContent { exercises[], dietPlan { calories, protein, carbs, fats } }, coachAdjustments.
- **ChatMessage:** senderId, receiverId, content.

### PostgreSQL (optional)
- **orders:** order_id, user_id (VARCHAR for Mongo id), total_amount, status, created_at.
- **order_items:** item_id, order_id, product_id, quantity, price.

## API

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/auth/register | — | name, email, password, role [, weight, height, fitnessGoal ]. Returns user + token. |
| POST | /api/auth/login | — | email, password. Returns user + token. |
| POST | /api/workouts/generate | — | clientId?, clientName?, weight?, height?, fitnessGoal?. AI → pending_review. |
| POST | /api/workouts/generate-initial | — | **Body: clientId.** Fetch client from DB, BMI, fetchPlanFromAI, save; coachId from client.assignedCoach. |
| GET | /api/workouts/pending | — | List plans with status pending_review. |
| POST | /api/workouts/coach-approval | Coach/Admin | **Body: planId, status ('approved'\|'rejected'), adjustments.** Coach confirmation API. |
| PUT | /api/workouts/:id/approve | Coach/Admin | coachAdjustments?. Set status approved. |
| PUT | /api/workouts/:id/reject | Coach/Admin | reason?. Set status rejected. |
| POST | /api/chat/send | JWT | receiverId, content. Save to CHAT_MESSAGE. |
| GET | /api/chat/history/:userId | JWT | Conversation with userId. |
| POST | /api/orders | JWT | items: [{ productId, quantity, price }]. Create order (checkout). |
| GET | /api/orders | JWT | List orders for current user. |

## AI flow

1. Client data (weight, height, goal) from profile.
2. BMI computed in controller.
3. `aiService.fetchPlanFromAI({ goal, bmi, medicalNotes })` → aiProposal (replace with OpenAI/NLP).
4. Plan saved with status **pending_review**; coach sees in dashboard.
5. Coach approves or rejects → status **approved** / **rejected**; approved plans visible to client.

## Real-time Chat (Socket.io)

Connect to `http://localhost:5000` with Socket.io client.

| Event (client → server) | Payload | Description |
|------------------------|---------|-------------|
| join | userId | Join private room for userId |
| privateMessage | { senderId, receiverId, text } | Save to CHAT_MESSAGE, emit newMessage to receiver; if offline, create NOTIFICATION |
| aiQuestion | { userId, question } | NLP reply via aiService.processNLP; server emits aiResponse |
| markRead | messageId | Set ChatMessage.isRead = true |

| Event (server → client) | Payload |
|-------------------------|---------|
| newMessage | { _id, senderId, receiverId, content, isRead, createdAt } |
| aiResponse | { text, type: 'bot' } |
| chatError | { error } |

## Notifications (View Notification)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/notifications | JWT | List notifications for current user |
| PATCH | /api/notifications/:id/read | JWT | Mark as read |

## Next

- Stripe/PayPal for payment after order creation.
- PRODUCT table + QuantityInStock check before creating order.
