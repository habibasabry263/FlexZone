import pool from '../config/postgres.js';

const PRODUCT_COLUMNS = 'id, name, description, image_url, price, category, quantity_in_stock';

export async function listProducts(req, res) {
  try {
    const category = req.query.category;
    const client = await pool.connect();
    try {
      const query = category
        ? `SELECT ${PRODUCT_COLUMNS} FROM products WHERE category = $1`
        : `SELECT ${PRODUCT_COLUMNS} FROM products`;
      const params = category ? [category] : [];
      const result = await client.query(query, params);
      res.json(result.rows);
    } finally {
      client.release();
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/** Shop manager only: create product */
export async function createProduct(req, res) {
  try {
    const { name, description, image_url, price, category, quantity_in_stock } = req.body || {};
    if (!name || price == null) {
      return res.status(400).json({ error: 'name and price are required.' });
    }
    const client = await pool.connect();
    try {
      const r = await client.query(
        `INSERT INTO products (name, description, image_url, price, category, quantity_in_stock)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING ${PRODUCT_COLUMNS}`,
        [
          String(name).trim(),
          description != null ? String(description).trim() : null,
          image_url != null ? String(image_url).trim() : null,
          Number(price),
          category != null ? String(category).trim() : null,
          quantity_in_stock != null ? Math.max(0, parseInt(quantity_in_stock, 10)) : 0
        ]
      );
      res.status(201).json(r.rows[0]);
    } finally {
      client.release();
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/** Shop manager only: update product */
export async function updateProduct(req, res) {
  try {
    const id = req.params.id;
    const body = req.body || {};
    const client = await pool.connect();
    try {
      const updates = [];
      const values = [];
      let idx = 1;
      if (body.name !== undefined) { updates.push(`name = $${idx++}`); values.push(String(body.name).trim()); }
      if (body.description !== undefined) { updates.push(`description = $${idx++}`); values.push(body.description != null ? String(body.description).trim() : null); }
      if (body.image_url !== undefined) { updates.push(`image_url = $${idx++}`); values.push(body.image_url != null ? String(body.image_url).trim() : null); }
      if (body.price !== undefined) { updates.push(`price = $${idx++}`); values.push(Number(body.price)); }
      if (body.category !== undefined) { updates.push(`category = $${idx++}`); values.push(body.category != null ? String(body.category).trim() : null); }
      if (body.quantity_in_stock !== undefined) { updates.push(`quantity_in_stock = $${idx++}`); values.push(Math.max(0, parseInt(body.quantity_in_stock, 10) || 0)); }
      if (updates.length === 0) {
        const r = await client.query(`SELECT ${PRODUCT_COLUMNS} FROM products WHERE id = $1`, [id]);
        if (r.rows.length === 0) return res.status(404).json({ error: 'Product not found.' });
        return res.json(r.rows[0]);
      }
      values.push(id);
      const r = await client.query(
        `UPDATE products SET ${updates.join(', ')} WHERE id = $${idx} RETURNING ${PRODUCT_COLUMNS}`,
        values
      );
      if (r.rows.length === 0) return res.status(404).json({ error: 'Product not found.' });
      res.json(r.rows[0]);
    } finally {
      client.release();
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/** Shop manager only: delete product */
export async function deleteProduct(req, res) {
  try {
    const id = req.params.id;
    const client = await pool.connect();
    try {
      const r = await client.query('DELETE FROM products WHERE id = $1 RETURNING id', [id]);
      if (r.rows.length === 0) return res.status(404).json({ error: 'Product not found.' });
      res.status(200).json({ message: 'Product deleted.', id: r.rows[0].id });
    } finally {
      client.release();
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
