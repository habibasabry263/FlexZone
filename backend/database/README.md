# FlexZone — Database

## ERD schema (full PostgreSQL)

File **`schema_erd.sql`** creates the full ERD in dependency order:

| Table          | Purpose |
|----------------|--------|
| `users`        | Base table for all roles (client, coach, admin, gym_owner, shop_manager) |
| `clients`      | Client-specific data (fitness_goal, weight, height, medical_notes) for AI |
| `gyms`         | Nearby Gym Locator; branches, capacity, opening_hours; `manager_id` → users |
| `coaches`      | Coach profile (specialization, certifications, hourly_rate, rating, **is_approved**) |
| `shops`        | Shop/marketplace metadata; `manager_id` → users |
| `products`     | Products and `quantity_in_stock`; optional `shop_id` → shops |
| `discounts`    | Promo codes: `code`, `percentage`, `valid_from`/`valid_to`, `applicable_to` (product/session/membership) |
| `orders`       | Orders; `client_id` → clients; `discount_code` → discounts(code) |
| `order_items`  | Order line items; links orders to products with quantity and price_at_time |
| `sessions`     | Coach–client sessions (date, start_time, end_time, status, payment_status) |
| `attendance`   | Per-session attendance (time_in, time_out) |
| `gym_classes`  | Classes per gym; `gym_id`, `coach_id`, schedule, capacity |
| `notifications`| View Notification; `user_id`, message, type (system/chat/ai_alert), is_read, sent_at |

### How to run

```bash
# From project root (set DATABASE_URL first)
psql "$DATABASE_URL" -f backend/database/schema_erd.sql
```

Or from Node (one-off):

```js
import pg from 'pg';
import { readFileSync } from 'fs';
const sql = readFileSync('backend/database/schema_erd.sql', 'utf8');
const client = await pool.connect();
await client.query(sql);
client.release();
```

### Hybrid setup (current app)

The app currently uses **MongoDB** for users, clients (User model), workout plans, chat, progress reports, and **PostgreSQL** for marketplace only. The runtime init in `config/postgres.js` creates a **simplified** schema:

- `products` (id, name, price, category, quantity_in_stock) — no `shop_id` for quick start
- `discounts`
- `orders` (user_id as VARCHAR for MongoDB _id)
- `order_items` (product_id → products.id)

Use **schema_erd.sql** when you want a single PostgreSQL database with strict relations (users, clients, orders, sessions, attendance all in PG). In that case, point the app at this schema and adapt API to use `client_id` (integer) and the new table names where needed.
