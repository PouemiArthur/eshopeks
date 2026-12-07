import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';

import { checkDbConnection } from './config/db.js';
import { ensureRedisConnected } from './config/redis.js';
import { generalLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/auth.routes.js';
import categoriesRoutes from './routes/categories.routes.js';
import productsRoutes from './routes/products.routes.js';
import cartRoutes from './routes/cart.routes.js';
import ordersRoutes from './routes/orders.routes.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1); // behind Nginx

app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost',
  credentials: true,
}));
app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(generalLimiter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/health/deep', async (_req, res) => {
  const checks = { database: 'unknown', redis: 'unknown' };
  try {
    await checkDbConnection();
    checks.database = 'ok';
  } catch (err) {
    checks.database = `error: ${err.message}`;
  }
  try {
    await ensureRedisConnected();
    checks.redis = 'ok';
  } catch (err) {
    checks.redis = `error: ${err.message}`;
  }
  const healthy = checks.database === 'ok' && checks.redis === 'ok';
  res.status(healthy ? 200 : 503).json({ status: healthy ? 'ok' : 'degraded', checks });
});

app.use('/api/auth', authRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', ordersRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const PORT = process.env.PORT || 4000;

const server = app.listen(PORT, async () => {
  console.log(`Backend listening on port ${PORT}`);
  try {
    await checkDbConnection();
    console.log('Database connection established');
  } catch (err) {
    console.error('Failed to connect to database on startup:', err.message);
  }
  try {
    await ensureRedisConnected();
    console.log('Redis connection established');
  } catch (err) {
    console.error('Failed to connect to Redis on startup:', err.message);
  }
});

async function shutdown(signal) {
  console.log(`${signal} received, shutting down gracefully...`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
