# FlexZone — Full-Stack Project Structure

هيكل المشروع الكامل (Backend + Frontend) جاهز للتشغيل.

---

## 1. هيكل المجلدات

```text
FLEXZONE444/
├── backend/                    # Node.js + Express (ESM)
│   ├── config/
│   │   └── postgres.js         # PostgreSQL pool, init products/orders/discounts
│   ├── controllers/
│   │   ├── aiPlanController.js # generateInitialPlan, coachApproval, Notification + Socket
│   │   ├── workoutController.js # generateAIPlan, listPendingReview, approve, reject, getCurrentPlan
│   │   ├── chatController.js
│   │   ├── orderController.js
│   │   ├── paymentController.js # processCheckout (inventory, Stripe, order_items, stock)
│   │   ├── productsController.js
│   │   ├── analyticsController.js # progress, coach report, gym attendance, admin sales
│   │   └── pg/
│   │       ├── userProfileController.js  # register, updateProfile BMI, getProfile
│   │       ├── sessionsController.js     # bookSession, recordAttendance, getCoachAttendanceReport
│   │       └── notificationController.js # send, listByUser, markRead
│   ├── database/
│   │   ├── schema_erd.sql      # Full ERD (users, clients, gyms, coaches, products, orders, sessions, attendance, notifications)
│   │   └── README.md
│   ├── middleware/
│   │   └── auth.js             # authenticate (JWT), requireRole(...)
│   ├── models/                 # MongoDB (Mongoose)
│   │   ├── User.js
│   │   ├── WorkoutPlan.js
│   │   ├── ChatMessage.js
│   │   ├── Notification.js
│   │   ├── ProgressReport.js
│   │   ├── Attendance.js
│   │   └── Session.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── workouts.js
│   │   ├── plans.js            # generate-basic-plan, pending, current, approve, reject
│   │   ├── chat.js
│   │   ├── orders.js           # checkout (POST /checkout)
│   │   ├── products.js
│   │   ├── analytics.js
│   │   ├── notifications.js
│   │   └── pg/
│   │       ├── index.js
│   │       ├── profile.js      # register, getProfile, updateProfile
│   │       ├── sessions.js    # book, attendance, report
│   │       └── notifications.js
│   ├── services/
│   │   ├── aiService.js       # fetchPlanFromAI, processNLP (Guardrails), generateProgressInsights
│   │   └── geminiService.js   # generateBasicPlan (Gemini API)
│   ├── socket/
│   │   └── socketHandler.js   # join, privateMessage, aiQuestion, plan_ready, new_ai_plan
│   ├── server.js              # Entry point (Express + Mongo + Postgres init + Socket.io)
│   ├── .env.example
│   └── package.json
│
└── frontend/                   # React + Vite + Tailwind
    ├── src/
    │   ├── api/
    │   │   └── api.js          # plansApi, productsApi, ordersApi, analyticsApi, notificationsApi
    │   ├── components/
    │   │   ├── coach/
    │   │   │   ├── FinalReview.jsx    # واجهة المراجعة النهائية (CONFIRM & SEND)
    │   │   │   ├── CoachNotifications.jsx
    │   │   │   └── AIPlanReview.jsx
    │   │   ├── chat/           # AIChatBotClient, AIChatBotCoach, PrivateChat, Message
    │   │   └── analytics/
    │   │       └── ProgressChart.jsx
    │   ├── context/
    │   │   └── AppContext.jsx  # user, cart, addToCart, clearCart
    │   ├── pages/
    │   │   ├── LandingPage.jsx
    │   │   ├── LoginPage.jsx
    │   │   ├── SignUpPage.jsx
    │   │   ├── OnboardingPage.jsx
    │   │   ├── ClientDashboard.jsx   # Plan, Progress chart, Ask AI for plan
    │   │   ├── CoachDashboard.jsx     # FinalReview, CoachNotifications, clients report
    │   │   ├── CoachClientProgressPage.jsx
    │   │   ├── SupplementShop.jsx
    │   │   ├── CheckoutPage.jsx
    │   │   ├── ChatPage.jsx
    │   │   ├── MyProfile.jsx
    │   │   ├── AdminDashboard.jsx
    │   │   ├── GymDashboard.jsx
    │   │   └── ShopDashboard.jsx
    │   ├── App.jsx
    │   └── main.jsx
    ├── package.json
    └── vite.config.js          # proxy /api → backend
```

---

## 2. الجزء الخلفي (Backend) — نقاط رئيسية

- **نقطة الدخول:** `server.js` — ربط Express، MongoDB، تهيئة PostgreSQL (إن وُجد `DATABASE_URL`)، Socket.io.
- **الذكاء الاصطناعي:**
  - `services/geminiService.js`: توليد الخطة الأساسية من Gemini (عند وجود `GEMINI_API_KEY`).
  - `services/aiService.js`: `fetchPlanFromAI` (Gemini أو mock)، `processNLP` مع **Guardrails** (نطاق الرياضة والتغذية فقط)، `generateProgressInsights`.
- **الخطط والمراجعة:** `POST /api/plans/generate-basic-plan` → جلب العميل، استدعاء AI، حفظ خطة `pending_review`، إشعار المدرب (Notification + Socket `new_ai_plan`). المدرب يراجع عبر Final Review ثم `PATCH /api/plans/:id/approve`.

---

## 3. الجزء الأمامي (Frontend) — نقاط رئيسية

- **الدخول:** `main.jsx` → `App.jsx` (Routes).
- **المراجعة النهائية:** `components/coach/FinalReview.jsx` — عرض مسودة الـ AI قابلة للتعديل (تمارين، Sets/Reps)، أزرار "CONFIRM & SEND" و "Refresh".
- **الإشعارات:** `CoachNotifications.jsx` — قائمة من API + تحديث فوري عبر Socket `new_ai_plan`.
- **العميل:** "Ask AI for plan" في الـ Dashboard يستدعي `POST /api/plans/generate-basic-plan`.

---

## 4. تعليمات التشغيل (Deployment Steps)

### Backend

```bash
cd backend
cp .env.example .env
# ضبط في .env: MONGO_URI, JWT_SECRET, (اختياري) DATABASE_URL, GEMINI_API_KEY, STRIPE_SECRET_KEY
npm install
npm run dev
# السيرفر يعمل على http://localhost:5000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
# التطبيق يعمل على http://localhost:3000 (Vite يوجه /api إلى الباك إند)
```

### قواعد البيانات

- **MongoDB:** مطلوب للتسجيل، الدردشة، الخطط، الإشعارات، التقدم، الحضور (حسب التصميم الحالي).
- **PostgreSQL:** اختياري للمتجر؛ إن وُجد `DATABASE_URL` يتم تهيئة جداول المنتجات والطلبات. لاستخدام الـ ERD الكامل: `psql "$DATABASE_URL" -f backend/database/schema_erd.sql`.

---

## 5. ما تم تحقيقه

- **نظام مغلق:** العميل يطلب خطة → الـ AI يولد مسودة → تُحفظ `pending_review` → المدرب يراجع في Final Review → يوافق أو يعدّل → الخطة تُرسل للعميل (Socket `plan_ready`).
- **ذكاء منضبط:** Guardrails في `processNLP` تحصر الردود في الرياضة والتغذية وترفض المواضيع الخارجة عن النطاق.
- **واجهات FlexZone:** Dark Mode، ألوان الهوية، Final Review، إشعارات المدرب، متجر ودفع وتقارير.
