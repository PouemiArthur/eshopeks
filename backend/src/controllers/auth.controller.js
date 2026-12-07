import bcrypt from 'bcryptjs';
import Joi from 'joi';
import { query } from '../config/db.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.js';
import { ApiError } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).max(72).required(),
  fullName: Joi.string().min(2).max(255).required(),
});

export const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

function toPublicUser(row) {
  return { id: row.id, email: row.email, fullName: row.full_name, role: row.role };
}

export const register = asyncHandler(async (req, res) => {
  const { email, password, fullName } = req.body;

  const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rowCount > 0) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const result = await query(
    `INSERT INTO users (email, password_hash, full_name, role)
     VALUES ($1, $2, $3, 'customer')
     RETURNING id, email, full_name, role`,
    [email, passwordHash, fullName]
  );

  const user = toPublicUser(result.rows[0]);
  res.status(201).json({
    user,
    accessToken: signAccessToken(user),
    refreshToken: signRefreshToken(user),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const result = await query(
    'SELECT id, email, password_hash, full_name, role FROM users WHERE email = $1',
    [email]
  );
  if (result.rowCount === 0) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const row = result.rows[0];
  const passwordMatches = await bcrypt.compare(password, row.password_hash);
  if (!passwordMatches) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const user = toPublicUser(row);
  res.json({
    user,
    accessToken: signAccessToken(user),
    refreshToken: signRefreshToken(user),
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) throw new ApiError(400, 'refreshToken is required');

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const result = await query('SELECT id, email, full_name, role FROM users WHERE id = $1', [payload.sub]);
  if (result.rowCount === 0) throw new ApiError(401, 'User no longer exists');

  const user = toPublicUser(result.rows[0]);
  res.json({ accessToken: signAccessToken(user) });
});

export const me = asyncHandler(async (req, res) => {
  const result = await query('SELECT id, email, full_name, role FROM users WHERE id = $1', [req.user.id]);
  if (result.rowCount === 0) throw new ApiError(404, 'User not found');
  res.json({ user: toPublicUser(result.rows[0]) });
});
