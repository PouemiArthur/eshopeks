import Joi from 'joi';
import { query } from '../config/db.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { ApiError } from '../middleware/auth.js';
import { cacheGet, cacheSet, cacheDelByPrefix } from '../config/redis.js';

const CACHE_PREFIX = 'products:';
const TTL = Number(process.env.PRODUCT_CACHE_TTL_SECONDS) || 60;

function toPublicProduct(row) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    priceCents: row.price_cents,
    currency: row.currency,
    stock: row.stock,
    imageUrl: row.image_url,
    isActive: row.is_active,
    category: row.category_id
      ? { id: row.category_id, name: row.category_name, slug: row.category_slug }
      : null,
  };
}

export const createProductSchema = Joi.object({
  name: Joi.string().min(2).max(255).required(),
  slug: Joi.string().min(2).max(280).pattern(/^[a-z0-9-]+$/).required(),
  description: Joi.string().allow('', null),
  priceCents: Joi.number().integer().min(0).required(),
  currency: Joi.string().length(3).default('USD'),
  stock: Joi.number().integer().min(0).default(0),
  imageUrl: Joi.string().uri().allow('', null),
  categoryId: Joi.number().integer().allow(null),
  isActive: Joi.boolean().default(true),
});

export const updateProductSchema = createProductSchema.fork(
  ['name', 'slug', 'priceCents'],
  (s) => s.optional()
);

export const listProducts = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 100);
  const offset = (page - 1) * limit;
  const search = (req.query.search || '').trim();
  const category = (req.query.category || '').trim();

  const cacheKey = `${CACHE_PREFIX}list:${page}:${limit}:${search}:${category}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return res.json(cached);

  const conditions = ['p.is_active = true'];
  const params = [];

  if (search) {
    params.push(`%${search}%`);
    conditions.push(`p.name ILIKE $${params.length}`);
  }
  if (category) {
    params.push(category);
    conditions.push(`c.slug = $${params.length}`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await query(
    `SELECT COUNT(*)::int AS total
     FROM products p LEFT JOIN categories c ON c.id = p.category_id
     ${whereClause}`,
    params
  );
  const total = countResult.rows[0].total;

  params.push(limit, offset);
  const result = await query(
    `SELECT p.id, p.name, p.slug, p.description, p.price_cents, p.currency, p.stock,
            p.image_url, p.is_active, p.category_id,
            c.name AS category_name, c.slug AS category_slug
     FROM products p LEFT JOIN categories c ON c.id = p.category_id
     ${whereClause}
     ORDER BY p.created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  const payload = {
    products: result.rows.map(toPublicProduct),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
  await cacheSet(cacheKey, payload, TTL);
  res.json(payload);
});

export const getProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

  const cacheKey = `${CACHE_PREFIX}item:${id}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return res.json(cached);

  const result = await query(
    `SELECT p.id, p.name, p.slug, p.description, p.price_cents, p.currency, p.stock,
            p.image_url, p.is_active, p.category_id,
            c.name AS category_name, c.slug AS category_slug
     FROM products p LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.slug = $1 ${isUuid ? 'OR p.id = $2' : ''}`,
    isUuid ? [id, id] : [id]
  );
  if (result.rowCount === 0) throw new ApiError(404, 'Product not found');

  const payload = { product: toPublicProduct(result.rows[0]) };
  await cacheSet(cacheKey, payload, TTL);
  res.json(payload);
});

export const createProduct = asyncHandler(async (req, res) => {
  const { name, slug, description, priceCents, currency, stock, imageUrl, categoryId, isActive } = req.body;

  const existing = await query('SELECT id FROM products WHERE slug = $1', [slug]);
  if (existing.rowCount > 0) throw new ApiError(409, 'A product with this slug already exists');

  const result = await query(
    `INSERT INTO products (name, slug, description, price_cents, currency, stock, image_url, category_id, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING id`,
    [name, slug, description || null, priceCents, currency, stock, imageUrl || null, categoryId || null, isActive]
  );

  await cacheDelByPrefix(CACHE_PREFIX);
  req.params.id = result.rows[0].id;
  return getProduct(req, res);
});

export const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const fields = req.body;

  const existing = await query('SELECT id FROM products WHERE id = $1', [id]);
  if (existing.rowCount === 0) throw new ApiError(404, 'Product not found');

  const columnMap = {
    name: 'name',
    slug: 'slug',
    description: 'description',
    priceCents: 'price_cents',
    currency: 'currency',
    stock: 'stock',
    imageUrl: 'image_url',
    categoryId: 'category_id',
    isActive: 'is_active',
  };

  const setClauses = [];
  const params = [];
  for (const [key, column] of Object.entries(columnMap)) {
    if (fields[key] !== undefined) {
      params.push(fields[key]);
      setClauses.push(`${column} = $${params.length}`);
    }
  }

  if (setClauses.length === 0) throw new ApiError(400, 'No fields provided to update');

  params.push(id);
  await query(`UPDATE products SET ${setClauses.join(', ')} WHERE id = $${params.length}`, params);

  await cacheDelByPrefix(CACHE_PREFIX);
  return getProduct(req, res);
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await query('DELETE FROM products WHERE id = $1 RETURNING id', [id]);
  if (result.rowCount === 0) throw new ApiError(404, 'Product not found');
  await cacheDelByPrefix(CACHE_PREFIX);
  res.status(204).send();
});
