# PostgreSQL API Controllers (ERD)

These controllers assume the **full ERD** is applied (`backend/database/schema_erd.sql`): tables `users`, `clients`, `sessions`, `attendance`, `notifications`.

## 1. User & Profile (`userProfileController.js`)

| Action | Route | Description |
|--------|--------|-------------|
| Register | `POST /api/pg/profile/register` | Insert `users`; if role=client, insert `clients`. Body: name, email, password, phone?, role? |
| Get profile | `GET /api/pg/profile` or `GET /api/pg/profile/:userId` | Returns user + client profile (weight, height, BMI, fitness_goal). Requires auth for own profile. |
| Update profile | `PUT /api/pg/profile` or `PUT /api/pg/profile/:userId` | Updates `clients` (weight, height, fitness_goal, medical_notes). **BMI** computed as `weight / (height/100)²` and returned. |

## 2. Sessions & Attendance (`sessionsController.js`)

| Action | Route | Description |
|--------|--------|-------------|
| Book session | `POST /api/pg/sessions/book` | Insert `sessions` (coach_id, client_id, date, start_time?, end_time?, payment_status?). Status = `scheduled`. |
| Record attendance | `POST /api/pg/sessions/attendance` | Insert `attendance` (session_id, date?, time_in?, time_out?). |
| Coach report | `GET /api/pg/sessions/report?coach_id=&client_id=&limit=` | Sessions + attendance rows and summary (total, completed, with_attendance). Coach/Admin only. |

## 3. Notifications (`notificationController.js`)

| Action | Route | Description |
|--------|--------|-------------|
| List | `GET /api/pg/notifications` | Notifications for current user (req.user.userId). View Notification. |
| Send | `POST /api/pg/notifications/send` | Body: user_id, message, type? (system|chat|ai_alert). |
| Mark read | `PATCH /api/pg/notifications/:id/read` | Set `is_read = true` for notification (and user_id from auth). |

## 4. Marketplace & Orders

Handled by existing controllers and routes:

- **Products**: `GET /api/products` — `productsController.js` (table `products` from current init or ERD).
- **Checkout**: `POST /api/orders/checkout` — `paymentController.js`: creates `orders` + `order_items`, decrements `quantity_in_stock`.

When using full ERD, ensure `orders.client_id` is used (integer) and `products.product_id` if your schema uses those column names; the current init uses `orders.user_id` (VARCHAR) and `products.id`.
