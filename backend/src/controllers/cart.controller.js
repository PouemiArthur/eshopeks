import Joi from 'joi';
import { query } from '../config/db.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { ApiError } from '../middleware/auth.js';

export const addItemSchema = Joi.object({
  productId: Joi.string().uuid().required(),
  quantity: Joi.number().integer().min(1).max(99).default(1),
});

export const updateItemSchema = Joi.object({
  quantity: Joi.number().integer().min(1).max(99).required(),
});

async function getCartForUser(userId) {
  const result = await query(
    `SELECT ci.id, ci.quantity, p.id AS product_id, p.name, p.slug, p.price_cents,
            p.currency, p.image_url, p.stock
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     WHERE ci.user_id = $1
     ORDER BY ci.created_at ASC`,
    [userId]
  );

  const items = result.rows.map((row) => ({
    id: row.id,
    quantity: row.quantity,
    product: {
      id: row.product_id,
      name: row.name,
      slug: row.slug,
      priceCents: row.price_cents,
      currency: row.currency,
      imageUrl: row.image_url,
      stock: row.stock,
    },
    subtotalCents: row.quantity * row.price_cents,
  }));

  const totalCents = items.reduce((sum, item) => sum + item.subtotalCents, 0);
  return { items, totalCents };
}

export const getCart = asyncHandler(async (req, res) => {
  res.json(await getCartForUser(req.user.id));
});

export const addItem = asyncHandler(async (req, res) => {
  const { productId, quantity } = req.body;

  const product = await query('SELECT id, stock FROM products WHERE id = $1 AND is_active = true', [productId]);
  if (product.rowCount === 0) throw new ApiError(404, 'Product not found');
  if (product.rows[0].stock < quantity) throw new ApiError(400, 'Not enough stock available');

  await query(
    `INSERT INTO cart_items (user_id, product_id, quantity)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, product_id)
     DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity`,
    [req.user.id, productId, quantity]
  );

  res.status(201).json(await getCartForUser(req.user.id));
});

export const updateItem = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { quantity } = req.body;

  const result = await query(
    'UPDATE cart_items SET quantity = $1 WHERE id = $2 AND user_id = $3 RETURNING id',
    [quantity, id, req.user.id]
  );
  if (result.rowCount === 0) throw new ApiError(404, 'Cart item not found');

  res.json(await getCartForUser(req.user.id));
});

export const removeItem = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await query(
    'DELETE FROM cart_items WHERE id = $1 AND user_id = $2 RETURNING id',
    [id, req.user.id]
  );
  if (result.rowCount === 0) throw new ApiError(404, 'Cart item not found');

  res.json(await getCartForUser(req.user.id));
});

export const clearCart = asyncHandler(async (req, res) => {
  await query('DELETE FROM cart_items WHERE user_id = $1', [req.user.id]);
  res.status(204).send();
});
