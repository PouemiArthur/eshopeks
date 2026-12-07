# E-Commerce Platform (Node.js + React + PostgreSQL + Redis + Nginx)

Production-grade, containerized e-commerce catalog application.

## Stack
- **Backend**: Node.js / Express, JWT auth, PostgreSQL (`pg`), Redis caching
- **Frontend**: React (Vite), React Router, Axios, Context API for auth/cart state
- **Reverse proxy / static hosting**: Nginx (serves the built React app and proxies `/api/*` to the backend)
- **Orchestration**: Docker Compose

## Architecture

```
                         ┌────────────┐
   Browser  ───────────▶ │   Nginx    │  :80
                         │ (frontend) │
                         └─────┬──────┘
                   static      │  /api/* proxy
                   files       ▼
                         ┌────────────┐        ┌────────────┐
                         │  Backend   │◀──────▶│  Redis     │
                         │  (Express) │        │  (cache)   │
                         └─────┬──────┘        └────────────┘
                               │
                               ▼
                         ┌────────────┐
                         │ PostgreSQL │
                         └────────────┘
```

## Quick start

```bash
cp .env.example .env
cp backend/.env.example backend/.env
# edit both .env files - set real secrets, especially JWT_SECRET and DB password

docker compose up --build
```

- Frontend: http://localhost
- Backend API (direct, for debugging): http://localhost:4000/api
- Health check: http://localhost:4000/api/health

The Postgres container automatically runs `backend/src/db/migrations/*.sql` on first boot
(schema + seed data), because that folder is mounted to `/docker-entrypoint-initdb.d`.

## Default seeded accounts

| Role  | Email                | Password    |
|-------|-----------------------|------------|
| Admin | admin@example.com     | Admin123!  |

(Password hash is seeded via the migration; change it immediately in a real deployment.)

## Backend environment variables (`backend/.env`)

| Var | Description |
|---|---|
| `JWT_SECRET` | Secret used to sign access tokens (**required**, no default in prod) |
| `JWT_EXPIRES_IN` | e.g. `15m` |
| `REFRESH_TOKEN_SECRET` | Secret for refresh tokens |
| `REFRESH_TOKEN_EXPIRES_IN` | e.g. `7d` |
| `CORS_ORIGIN` | Allowed origin, e.g. `http://localhost` |
| `PRODUCT_CACHE_TTL_SECONDS` | Redis TTL for cached product responses (default 60) |

## API overview

- `POST /api/auth/register` / `POST /api/auth/login` / `GET /api/auth/me`
- `GET /api/categories` / `POST /api/categories` (admin)
- `GET /api/products?search=&category=&page=&limit=` / `GET /api/products/:id`
- `POST /api/products` / `PUT /api/products/:id` / `DELETE /api/products/:id` (admin)
- `GET /api/cart` / `POST /api/cart/items` / `PUT /api/cart/items/:id` / `DELETE /api/cart/items/:id`
- `POST /api/orders/checkout` / `GET /api/orders` / `GET /api/orders/:id`

## Local (non-Docker) development

```bash
# Terminal 1
cd backend && npm install && npm run dev

# Terminal 2
cd frontend && npm install && npm run dev
```

You'll need local Postgres/Redis instances or point the backend `.env` at reachable ones.

## Production notes

- Change `JWT_SECRET`, `REFRESH_TOKEN_SECRET`, and DB credentials before deploying.
- Put this whole stack behind TLS (terminate HTTPS at Nginx or an upstream load balancer).
- The `nginx.conf` here also sets basic security headers and gzip; extend for your CDN/WAF setup.
- Consider moving DB migrations to a proper migration tool (e.g. `node-pg-migrate`) for multi-environment rollout instead of the init-script approach used here for simplicity.
