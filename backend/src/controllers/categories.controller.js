import Joi from 'joi';
import { query } from '../config/db.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { ApiError } from '../middleware/auth.js';
import { cacheGet, cacheSet, cacheDelByPrefix } from '../config/redis.js';

const CACHE_PREFIX = 'categories:';

export const createCategorySchema = Joi.object({
  name: Joi.string().min(2).max(120).required(),
  slug: Joi.string().min(2).max(140).pattern(/^[a-z0-9-]+$/).required(),
  description: Joi.string().allow('', null),
});

export const listCategories = asyncHandler(async (_req, res) => {
  const cacheKey = `${CACHE_PREFIX}all`;
  const cached = await cacheGet(cacheKey);
  if (cached) return res.json(cached);

  const result = await query('SELECT id, name, slug, description FROM categories ORDER BY name ASC');
  const payload = { categories: result.rows };
  await cacheSet(cacheKey, payload, 300);
  res.json(payload);
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, slug, description } = req.body;
  const existing = await query('SELECT id FROM categories WHERE slug = $1', [slug]);
  if (existing.rowCount > 0) throw new ApiError(409, 'A category with this slug already exists');

  const result = await query(
    'INSERT INTO categories (name, slug, description) VALUES ($1, $2, $3) RETURNING id, name, slug, description',
    [name, slug, description || null]
  );
  await cacheDelByPrefix(CACHE_PREFIX);
  res.status(201).json({ category: result.rows[0] });
});
