-- =============================================================================
-- FlexZone — ERD Schema (PostgreSQL)
-- Strict relations: Users, Clients, Shops, Products, Orders, Sessions, Attendance
-- Run order: as-is (tables created in dependency order)
-- =============================================================================

-- 1. Users (base table for all roles)
CREATE TABLE IF NOT EXISTS users (
    user_id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    password_hash TEXT NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('client', 'coach', 'admin', 'gym_owner', 'shop_manager')),
    profile_image_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP
);

-- 2. Clients (physical data for AI / progress analysis)
CREATE TABLE IF NOT EXISTS clients (
    client_id INT PRIMARY KEY REFERENCES users(user_id) ON DELETE CASCADE,
    fitness_goal TEXT,
    weight FLOAT,
    height FLOAT,
    medical_notes TEXT,
    preferred_workout_types TEXT
);

-- 3. Gyms (Nearby Gym Locator, branch management)
CREATE TABLE IF NOT EXISTS gyms (
    gym_id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    location TEXT NOT NULL,
    contact_number VARCHAR(20),
    capacity INT,
    manager_id INT REFERENCES users(user_id) ON DELETE SET NULL,
    opening_hours TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Coaches (Simplified client management, Admin approval)
CREATE TABLE IF NOT EXISTS coaches (
    coach_id INT PRIMARY KEY REFERENCES users(user_id) ON DELETE CASCADE,
    specialization VARCHAR(255),
    certifications TEXT,
    hourly_rate DECIMAL(10, 2),
    experience_years INT,
    rating FLOAT DEFAULT 0.0,
    is_approved BOOLEAN DEFAULT FALSE
);

-- 5. Shops (marketplace)
CREATE TABLE IF NOT EXISTS shops (
    shop_id SERIAL PRIMARY KEY,
    shop_name VARCHAR(255) NOT NULL,
    location TEXT,
    contact_number VARCHAR(20),
    manager_id INT REFERENCES users(user_id)
);

-- 6. Products & inventory (Secure Marketplace)
CREATE TABLE IF NOT EXISTS products (
    product_id SERIAL PRIMARY KEY,
    shop_id INT REFERENCES shops(shop_id),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    quantity_in_stock INT DEFAULT 0,
    category VARCHAR(100)
);

-- 7. Discounts (promo codes: product, session, membership)
CREATE TABLE IF NOT EXISTS discounts (
    discount_id SERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    percentage FLOAT NOT NULL,
    valid_from DATE,
    valid_to DATE,
    applicable_to VARCHAR(50) CHECK (applicable_to IN ('product', 'session', 'membership'))
);

-- 8. Orders (financial transparency)
CREATE TABLE IF NOT EXISTS orders (
    order_id SERIAL PRIMARY KEY,
    client_id INT REFERENCES clients(client_id),
    order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    total_amount DECIMAL(10, 2),
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'shipped', 'cancelled')),
    discount_code VARCHAR(50) REFERENCES discounts(code)
);

-- 9. Order items (order–product link)
CREATE TABLE IF NOT EXISTS order_items (
    order_item_id SERIAL PRIMARY KEY,
    order_id INT NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
    product_id INT NOT NULL REFERENCES products(product_id),
    quantity INT NOT NULL,
    price_at_time DECIMAL(10, 2) NOT NULL
);

-- 10. Sessions (coach–client, payment status)
CREATE TABLE IF NOT EXISTS sessions (
    session_id SERIAL PRIMARY KEY,
    coach_id INT NOT NULL REFERENCES users(user_id),
    client_id INT NOT NULL REFERENCES clients(client_id),
    date DATE NOT NULL,
    start_time TIME,
    end_time TIME,
    status VARCHAR(50) CHECK (status IN ('scheduled', 'completed', 'cancelled')),
    payment_status VARCHAR(50)
);

-- 11. Attendance (commitment tracking)
CREATE TABLE IF NOT EXISTS attendance (
    attendance_id SERIAL PRIMARY KEY,
    session_id INT REFERENCES sessions(session_id) ON DELETE CASCADE,
    date DATE DEFAULT CURRENT_DATE,
    time_in TIME,
    time_out TIME
);

-- 12. Gym classes (Class Diagram: coach + gym + schedule)
CREATE TABLE IF NOT EXISTS gym_classes (
    class_id SERIAL PRIMARY KEY,
    gym_id INT NOT NULL REFERENCES gyms(gym_id) ON DELETE CASCADE,
    class_name VARCHAR(255) NOT NULL,
    description TEXT,
    schedule TIMESTAMP,
    capacity INT,
    coach_id INT REFERENCES coaches(coach_id)
);

-- 13. Notifications (View Notification, AI alerts)
CREATE TABLE IF NOT EXISTS notifications (
    notification_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    type VARCHAR(50) CHECK (type IN ('system', 'chat', 'ai_alert')),
    is_read BOOLEAN DEFAULT FALSE,
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 14. Subscriptions (Client–Coach, plan duration, payment)
CREATE TABLE IF NOT EXISTS subscriptions (
    id SERIAL PRIMARY KEY,
    user_id VARCHAR(24) NOT NULL,
    coach_id VARCHAR(24) NOT NULL,
    plan_duration VARCHAR(50) NOT NULL,
    start_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expiry_date TIMESTAMP,
    is_active BOOLEAN DEFAULT FALSE,
    payment_status VARCHAR(20) DEFAULT 'pending' CHECK (payment_status IN ('pending', 'completed', 'failed'))
);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_coach_id ON subscriptions(coach_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_payment_status ON subscriptions(payment_status);

-- Optional: indexes for frequent lookups
CREATE INDEX IF NOT EXISTS idx_orders_client_id ON orders(client_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_products_shop_id ON products(shop_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_sessions_client_id ON sessions(client_id);
CREATE INDEX IF NOT EXISTS idx_sessions_coach_id ON sessions(coach_id);
CREATE INDEX IF NOT EXISTS idx_attendance_session_id ON attendance(session_id);
CREATE INDEX IF NOT EXISTS idx_gyms_manager_id ON gyms(manager_id);
CREATE INDEX IF NOT EXISTS idx_gym_classes_gym_id ON gym_classes(gym_id);
CREATE INDEX IF NOT EXISTS idx_gym_classes_coach_id ON gym_classes(coach_id);
CREATE INDEX IF NOT EXISTS idx_discounts_code ON discounts(code);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
