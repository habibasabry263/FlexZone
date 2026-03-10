import pool from '../config/postgres.js';

/**
 * Checkout workflow:
 * 1. Verify stock (PRODUCT.QuantityInStock) — here we mock
 * 2. Create order + order_items (digital contract record)
 * 3. Payment gateway (Stripe/PayPal) — placeholder
 * 4. Update stock + notify client — placeholder
 */
export async function createOrder(req, res) {
  try {
    const userId = req.user?.userId?.toString?.() || req.body.userId || null;
    const { items } = req.body; // [{ productId, quantity, price }]

    if (!items?.length) {
      return res.status(400).json({ error: 'items array required.' });
    }

    const total = items.reduce((sum, i) => sum + Number(i.quantity) * Number(i.price), 0);

    const client = await pool.connect();
    try {
      const orderResult = await client.query(
        `INSERT INTO orders (user_id, total_amount, status) VALUES ($1, $2, 'pending') RETURNING order_id, total_amount, status, created_at`,
        [userId, total]
      );
      const orderId = orderResult.rows[0].order_id;

      for (const item of items) {
        await client.query(
          `INSERT INTO order_items (order_id, product_id, quantity, price) VALUES ($1, $2, $3, $4)`,
          [orderId, item.productId || null, item.quantity, item.price]
        );
      }

      res.status(201).json({
        message: 'Order created; proceed to payment',
        order: { orderId, totalAmount: total, status: 'pending' }
      });
    } finally {
      client.release();
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function listOrders(req, res) {
  try {
    const userId = req.user?.userId?.toString?.() || req.query.userId;
    const client = await pool.connect();
    try {
      const result = userId
        ? await client.query(
            'SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC',
            [userId]
          )
        : await client.query('SELECT * FROM orders ORDER BY created_at DESC');
      res.json(result.rows);
    } finally {
      client.release();
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * Full checkout: inventory check, create order + order_items, (payment placeholder).
 * كان مستورداً من paymentController — نقله هنا لتفادي تعارض مع دفع الاشتراك.
 */
export async function processCheckout(req, res) {
  try {
    const userId = req.user?.userId?.toString?.() || req.body.userId || null;
    const { items } = req.body || {};
    if (!items?.length) return res.status(400).json({ error: 'items array required.' });

    const total = items.reduce((sum, i) => sum + Number(i.quantity || 0) * Number(i.price || 0), 0);
    const client = await pool.connect();
    try {
      const orderResult = await client.query(
        `INSERT INTO orders (user_id, total_amount, status) VALUES ($1, $2, 'pending') RETURNING order_id, total_amount, status, created_at`,
        [userId, total]
      );
      const orderId = orderResult.rows[0].order_id;
      for (const item of items) {
        await client.query(
          `INSERT INTO order_items (order_id, product_id, quantity, price) VALUES ($1, $2, $3, $4)`,
          [orderId, item.productId ?? null, item.quantity, item.price]
        );
      }
      res.status(201).json({
        message: 'Order created; proceed to payment',
        order: { orderId, totalAmount: total, status: 'pending' }
      });
    } finally {
      client.release();
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
