# FlexZone — Full-Stack Fitness Platform

منصة FlexZone: Backend (Node.js) + Frontend (React) مع ذكاء اصطناعي (Gemini)، مراجعة المدرب، متجر، ودفع.

---

## Features

- **Customized workout and nutrition plans** with real-time feedback.
- **Activity tracking**, progress visualization, and AI recommendations.
- **Simplified client management tools** for coaches.
- **Privacy & Security:** Secure and protected user data.
- **Ecosystem integration:** Connects the entire fitness ecosystem — clients, trainers, gyms, and fitness shops.
- **Goal:** Create an organized, interactive, data-driven, and privacy-conscious fitness experience that supports long-term success.

---

## التشغيل السريع

### رن واحد (Backend + Frontend معاً للتجربة)

من **جذر المشروع** بعد تثبيت الاعتماديات في `backend` و `frontend` مرة واحدة:

```bash
npm install          # تثبيت concurrently في الجذر (مرة واحدة)
npm run dev          # يشغّل الباك والفرونت معاً في طرفية واحدة
```

- الباك إند: **http://localhost:5000**
- الفرونت إند: **http://localhost:5173** (أو المنفذ الذي يظهر في الطرفية)

### تشغيل كل جزء لوحده

**1. Backend**

```bash
cd backend
cp .env.example .env
# عدّل .env: MONGO_URI, JWT_SECRET؛ (اختياري) GEMINI_API_KEY؛ DATABASE_URL, STRIPE_SECRET_KEY
npm install
npm run dev
```

السيرفر يعمل على **http://localhost:5000**

**2. Frontend**

```bash
cd frontend
npm install
npm run dev
```

التطبيق يعمل على **http://localhost:5173** (Vite يوجّه `/api` إلى الباك إند)

---

## التوثيق

- **[هيكل المشروع الكامل](PROJECT_STRUCTURE.md)** — المجلدات، الملفات الجوهرية، مسار الخطة والـ AI والمراجعة، وتعليمات التشغيل المفصّلة.
- **Backend:** [backend/README.md](backend/README.md) — API، قاعدة البيانات، Socket.io.
- **قاعدة البيانات (ERD):** [backend/database/](backend/database/) — `schema_erd.sql` وملفات ذات صلة.

---

## ما تم تحقيقه

- **نظام مغلق:** العميل يطلب خطة → الـ AI يولد مسودة → المدرب يراجع في Final Review → الموافقة والإرسال للعميل.
- **ذكاء منضبط (Guardrails):** الردود محصورة في الرياضة والتغذية والصحة فقط.
- **واجهات احترافية:** هوية FlexZone، لوحة مراجعة المدرب، إشعارات فورية، متجر ودفع.
- **خرائط مجانية:** عرض مواقع الجيمات في الويلكم ولوحة الصالة عبر **Leaflet + OpenStreetMap** — بدون أي مفتاح API. (اختياري: إضافة `VITE_GOOGLE_MAPS_API_KEY` لاستخدام Google Maps بدلاً منها.)
- **الخصوصية والأمان:** صفحة سياسة الخصوصية (`/privacy`)، التحقق الثنائي (2FA) اختياري من البروفايل، ومراجعة صلاحيات الأدمن (إدارة المستخدمين والأدوار من لوحة الأدمن).
- **الداتا والتشغيل العادي:** سكربت `npm run seed` (من مجلد backend) لإنشاء حسابات تجريبية وبيانات أولية؛ لوحة الأدمن → **Database (MongoDB)** لعرض الإحصائيات والخطط من قاعدة البيانات. للتفاصيل: **[دليل الداتا](DATA_GUIDE.md)**.
- **ربط OpenAI (مثل Gemini):** في `backend/.env` ضبط `OPENAI_API_KEY` (مفتاح من [platform.openai.com](https://platform.openai.com/api-keys)) — يُستخدم تلقائياً لتوليد **الخطة** و**ردود الشات بوت**. إن وُجد OPENAI يُستخدم أولاً، وإلا Gemini إن وُجد مفتاحه. اختياري: `OPENAI_MODEL=gpt-4o-mini`, `OPENAI_CHAT_MODEL=gpt-4o-mini`.
