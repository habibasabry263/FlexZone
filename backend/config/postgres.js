import pg from 'pg';

const { Pool } = pg;

/** SASL/SCRAM يطلب أن تكون كلمة المرور string — لا نمرر أبداً غير ذلك. */
function toStr(v) {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  return String(v);
}

/**
 * Build pool config: host, port, user, password, database فقط.
 * SASL/SCRAM requires password and user to be string primitives — never undefined or non-string.
 */
function getPoolConfig() {
  const defaults = { max: 10, idleTimeoutMillis: 30000, host: 'localhost', port: 5432, database: 'flexzone', user: '', password: '' };
  const raw = process.env.DATABASE_URL;
  if (!raw || typeof raw !== 'string' || raw.trim() === '') {
    return { ...defaults };
  }
  try {
    const urlLike = raw.trim().replace(/^postgres(?:ql)?:\/\//i, 'http://');
    const u = new URL(urlLike);
    const host = toStr(u.hostname).trim() || 'localhost';
    const port = parseInt(u.port || '5432', 10) || 5432;
    const user = toStr(u.username ?? '').trim();
    const database = (u.pathname || '/').replace(/^\/+/, '').replace(/\/+$/, '').trim() || 'flexzone';
    const password = toStr(u.password ?? '');
    return {
      ...defaults,
      host,
      port,
      user: typeof user === 'string' ? user : '',
      password: typeof password === 'string' ? password : String(password),
      database
    };
  } catch (_) {
    return { ...defaults };
  }
}

const poolConfig = getPoolConfig();
const pool = new Pool({
  host: poolConfig.host,
  port: poolConfig.port,
  database: poolConfig.database,
  user: typeof poolConfig.user === 'string' ? poolConfig.user : '',
  password: typeof poolConfig.password === 'string' ? poolConfig.password : '',
  max: poolConfig.max,
  idleTimeoutMillis: poolConfig.idleTimeoutMillis
});

/**
 * PRODUCT — Category, Price, QuantityInStock, Description, Image (shop_manager managed).
 */
export async function initProductsTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      image_url TEXT,
      price DECIMAL(10, 2) NOT NULL,
      category VARCHAR(100),
      quantity_in_stock INT DEFAULT 0
    );
  `);
  await client.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS description TEXT');
  await client.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS image_url TEXT');
}

/**
 * DISCOUNT — Promo codes for checkout.
 */
export async function initDiscountsTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS discounts (
      code VARCHAR(50) PRIMARY KEY,
      type VARCHAR(20) DEFAULT 'percent',
      value DECIMAL(10, 2) NOT NULL,
      valid_until TIMESTAMP
    );
  `);
}

/**
 * Subscriptions — اشتراك العميل مع المدرب (مدة، تاريخ، حالة الدفع).
 * user_id/coach_id كـ VARCHAR(24) لربطها مع MongoDB ObjectId.
 */
export async function initSubscriptionsTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS subscriptions (
      id SERIAL PRIMARY KEY,
      user_id VARCHAR(24) NOT NULL,
      coach_id VARCHAR(24) NOT NULL,
      plan_duration VARCHAR(50) NOT NULL,
      start_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      expiry_date TIMESTAMP,
      is_active BOOLEAN DEFAULT FALSE,
      payment_status VARCHAR(20) DEFAULT 'pending'
    );
  `);
}

/**
 * Orders + order_items (ORDER_ITEM links order to product and quantity).
 */
export async function initOrdersTable() {
  const client = await pool.connect();
  try {
    await initProductsTable(client);
    await initDiscountsTable(client);
    await client.query(`
      CREATE TABLE IF NOT EXISTS orders (
        order_id SERIAL PRIMARY KEY,
        user_id VARCHAR(24),
        total_amount DECIMAL(10, 2) NOT NULL,
        status VARCHAR(50) DEFAULT 'pending',
        discount_code VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS order_items (
        item_id SERIAL PRIMARY KEY,
        order_id INT REFERENCES orders(order_id),
        product_id INT REFERENCES products(id),
        quantity INT NOT NULL,
        price DECIMAL(10, 2) NOT NULL
      );
    `);
    await initSubscriptionsTable(client);
    await seedProductsIfEmpty(client);
  } finally {
    client.release();
  }
}

/** Seed default products when table is empty. */
async function seedProductsIfEmpty(client) {
  const r = await client.query('SELECT 1 FROM products LIMIT 1');
  if (r.rows.length > 0) return;
  await client.query(`
    INSERT INTO products (name, description, image_url, price, category, quantity_in_stock) VALUES
    ('Whey Protein 1kg', 'Premium whey protein isolate', NULL, 450.00, 'supplements', 50),
    ('Pre-Workout 300g', 'Energy and focus blend', NULL, 180.00, 'supplements', 30),
    ('BCAA 400g', 'Branch chain amino acids', NULL, 220.00, 'supplements', 25),
    ('Resistance Bands Set', 'Multi-level resistance bands for strength training', NULL, 120.00, 'equipments', 40)
  `);
}

export default pool;
