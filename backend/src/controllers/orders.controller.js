import Joi from 'joi';
import { query, withTransaction } from '../config/db.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { ApiError } from '../middleware/auth.js';
import { cacheDelByPrefix } from '../config/redis.js';

export const checkoutSchema = Joi.object({
  shippingName: Joi.string().min(2).max(255).required(),
  shippingAddress: Joi.string().min(5).max(1000).required(),
});

function toPublicOrder(order, items) {
  return {
    id: order.id,
    status: order.status,
    totalCents: order.total_cents,
    currency: order.currency,
    shippingName: order.shipping_name,
    shippingAddress: order.shipping_address,
    createdAt: order.created_at,
    items: items.map((i) => ({
      productId: i.product_id,
      productName: i.product_name,
      unitPriceCents: i.unit_price_cents,
      quantity: i.quantity,
    })),
  };
}

export const checkout = asyncHandler(async (req, res) => {
  const { shippingName, shippingAddress } = req.body;
  const userId = req.user.id;

  const order = await withTransaction(async (client) => {
    // Lock the cart's referenced product rows to prevent overselling under concurrency.
    const cartResult = await client.query(
      `SELECT ci.id AS cart_item_id, ci.quantity, p.id AS product_id, p.name, p.price_cents, p.stock
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.user_id = $1
       FOR UPDATE OF p`,
      [userId]
    );

    if (cartResult.rowCount === 0) {
      throw new ApiError(400, 'Cart is empty');
    }

    for (const row of cartResult.rows) {
      if (row.quantity > row.stock) {
        throw new ApiError(400, `Not enough stock for "${row.name}" (available: ${row.stock})`);
      }
    }

    const totalCents = cartResult.rows.reduce((sum, r) => sum + r.quantity * r.price_cents, 0);

    const orderResult = await client.query(
      `INSERT INTO orders (user_id, status, total_cents, shipping_name, shipping_address)
       VALUES ($1, 'paid', $2, $3, $4)
       RETURNING id, status, total_cents, currency, shipping_name, shipping_address, created_at`,
      [userId, totalCents, shippingName, shippingAddress]
    );
    const newOrder = orderResult.rows[0];

    const insertedItems = [];
    for (const row of cartResult.rows) {
      const itemResult = await client.query(
        `INSERT INTO order_items (order_id, product_id, product_name, unit_price_cents, quantity)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING product_id, product_name, unit_price_cents, quantity`,
        [newOrder.id, row.product_id, row.name, row.price_cents, row.quantity]
      );
      insertedItems.push(itemResult.rows[0]);

      await client.query('UPDATE products SET stock = stock - $1 WHERE id = $2', [row.quantity, row.product_id]);
    }

    await client.query('DELETE FROM cart_items WHERE user_id = $1', [userId]);

    return { newOrder, insertedItems };
  });

  await cacheDelByPrefix('products:');
  res.status(201).json({ order: toPublicOrder(order.newOrder, order.insertedItems) });
});

export const listMyOrders = asyncHandler(async (req, res) => {
  const ordersResult = await query(
    'SELECT id, status, total_cents, currency, shipping_name, shipping_address, created_at FROM orders WHERE user_id = $1 ORDER BY created_at DESC',
    [req.user.id]
  );

  const orders = [];
  for (const order of ordersResult.rows) {
    const itemsResult = await query(
      'SELECT product_id, product_name, unit_price_cents, quantity FROM order_items WHERE order_id = $1',
      [order.id]
    );
    orders.push(toPublicOrder(order, itemsResult.rows));
  }

  res.json({ orders });
});

export const getMyOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const orderResult = await query(
    'SELECT id, status, total_cents, currency, shipping_name, shipping_address, created_at FROM orders WHERE id = $1 AND user_id = $2',
    [id, req.user.id]
  );
  if (orderResult.rowCount === 0) throw new ApiError(404, 'Order not found');

  const itemsResult = await query(
    'SELECT product_id, product_name, unit_price_cents, quantity FROM order_items WHERE order_id = $1',
    [id]
  );

  res.json({ order: toPublicOrder(orderResult.rows[0], itemsResult.rows) });
});
