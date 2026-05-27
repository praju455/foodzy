# CraveBite - Online Food Delivery Platform

CraveBite is a full-stack food delivery system inspired by modern apps such as Swiggy and Zomato. It includes a customer ordering experience, live delivery tracking, saved addresses, coupons, wallet credits, reviews, favourites, a customer care chatbot, and an admin operations dashboard.

The project uses a SQL-first backend with PostgreSQL. There is no ORM; the Express API talks to PostgreSQL using raw `pg` queries, stored procedures, views, triggers, constraints, and indexes.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS, Framer Motion, Zustand, TanStack Query, Recharts, Leaflet, Clerk |
| Backend | Node.js, Express, TypeScript, PostgreSQL `pg`, Zod, Clerk auth |
| Database | PostgreSQL, PL/pgSQL, views, triggers, stored procedures, SQL migrations |
| AI support | Grok/xAI Chat Completions, Gemini `generateContent`, local fallback |
| Deployment | Vercel frontend, Render backend and PostgreSQL |

## Customer Features

- Browse restaurants and menus.
- Search by restaurant, cuisine, or dish.
- Smart filters for open now, rating 4+, delivery under 30 minutes, and pure veg.
- Cart checkout with UPI/card/cash/wallet style payment choices.
- Offers and coupons with promo-code input and auto-apply best offer.
- Free delivery and cashback support through coupon metadata.
- Saved addresses with Home/Work/Other labels.
- GPS autofill for checkout address.
- Live order tracking map using Leaflet and OpenStreetMap.
- Simulated delivery agent movement every 10 seconds.
- Order status stepper from Placed to Delivered.
- Order history in Profile.
- One-tap reorder from past orders.
- Downloadable text invoice from order history.
- Post-delivery rating and review.
- Review photo upload preview stored as a data URL.
- Favourite restaurants with heart button and Favourites tab.
- Wallet credits and wallet transaction support.
- Floating customer care chatbot on logged-in customer pages.
- Chatbot supports tracking, cancellation, refunds, missing/wrong item reports, reorder, reviews, address help, and live-agent escalation.

## Admin Dashboard Features

The admin dashboard is available at:

```text
/admin/dashboard
```

Legacy routes also redirect correctly:

```text
/dashboard
/admin
/admin/login
```

Admin tabs:

- Overview: revenue, orders, active deliveries, users, charts, recent orders, popular items.
- Users: registered customers.
- All Orders: operational order list.
- Restaurants: list restaurants, toggle open/closed, edit delivery time, manage menu items, add menu items.
- Agents: delivery agent list, availability toggle, ratings, active order assignment.
- Refunds: review refund requests, approve/reject, optionally credit wallet.
- Coupons: create/expire promo codes and view usage analytics.
- Chatbot: view bot conversation counts, escalations, and support tickets.

Admin access checks both:

- Clerk `publicMetadata.role = "admin"`
- Database `users.is_admin = TRUE`

If the admin dashboard redirects to the customer restaurant page, mark the user as admin in the database:

```sql
UPDATE users SET is_admin = TRUE WHERE email = 'your-email@example.com';
```

## AI Customer Care Chatbot

The chatbot uses backend route:

```text
POST /api/support/chat
```

Provider priority:

1. Grok/xAI if `GROK_API_KEY` is present.
2. Gemini if `GEMINI_API_KEY` is present.
3. Local fallback replies if neither key is configured.

Supported actions:

- `REQUEST_REFUND`
- `APPLY_WALLET_CREDIT`
- `ESCALATE_TO_AGENT`
- `SHOW_ORDER_DETAILS`
- `REORDER`

Generated actions are logged in `chatbot_messages`. Escalations create records in `support_tickets`. Refund requests create records in `refund_requests`.

## Folder Structure

```text
online food delivery/
  backend/
    db/
      schema.sql
      seed.sql
      feature_migration.sql
    src/
      config/
      middleware/
      modules/
        addresses/
        admin/
        auth/
        coupons/
        favourites/
        menu/
        orders/
        restaurants/
        support/
        webhooks/
      utils/
  frontend/
    public/
    src/
      api/
      components/
      hooks/
      pages/
      store/
      types/
```

## Database

Main schema:

```text
backend/db/schema.sql
```

Seed data:

```text
backend/db/seed.sql
```

Incremental migration for the newest features:

```text
backend/db/feature_migration.sql
```

### Main Tables

- `users`
- `restaurants`
- `menu_items`
- `orders`
- `order_items`
- `delivery_agents`
- `deliveries`
- `reviews`
- `payments`
- `user_addresses`
- `favourites`
- `coupons`
- `coupon_redemptions`
- `wallets`
- `wallet_transactions`
- `refund_requests`
- `support_tickets`
- `chatbot_messages`

### Important Views

- `top_restaurants_view`
- `popular_items_view`
- `order_summary_view`

### Important Stored Procedures

- `place_order(...)`
- `assign_delivery(...)`

### Important Triggers

- `after_review_insert`: recalculates restaurant rating after review insert/update.
- `after_order_delivered`: marks delivery agent available when an order becomes Delivered.

## Local Setup

### 1. Install dependencies

```bash
cd "/Users/venkat/Desktop/online food delivery/backend"
npm install

cd "/Users/venkat/Desktop/online food delivery/frontend"
npm install
```

### 2. Create backend environment

Create `backend/.env`:

```env
NODE_ENV=development
PORT=5001

DB_USER=postgres
DB_PASSWORD=postgres
DB_HOST=localhost
DB_PORT=5432
DB_NAME=food_delivery

JWT_SECRET=change-this-local-secret
REFRESH_TOKEN_SECRET=change-this-refresh-secret

# Optional AI providers for chatbot
GROK_API_KEY=
GROK_MODEL=grok-3-mini
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
```

For Render or any hosted PostgreSQL, you can use:

```env
DATABASE_URL=your_postgres_url
```

### 3. Create and seed database

Fresh local DB:

```bash
createdb food_delivery
psql -d food_delivery -f backend/db/schema.sql
psql -d food_delivery -f backend/db/seed.sql
```

Apply latest feature migration:

```bash
cd "/Users/venkat/Desktop/online food delivery"

set -a
source backend/.env
set +a

PGPASSWORD="$DB_PASSWORD" psql \
  -h "${DB_HOST:-localhost}" \
  -p "${DB_PORT:-5432}" \
  -U "${DB_USER:-postgres}" \
  -d "${DB_NAME:-food_delivery}" \
  -f backend/db/feature_migration.sql
```

If using `DATABASE_URL`:

```bash
psql "$DATABASE_URL" -f backend/db/feature_migration.sql
```

### 4. Run backend

```bash
cd "/Users/venkat/Desktop/online food delivery/backend"
npm run dev
```

Backend runs on:

```text
http://localhost:5001
```

### 5. Run frontend

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5001/api
```

Run:

```bash
cd "/Users/venkat/Desktop/online food delivery/frontend"
npm run dev
```

Frontend runs on:

```text
http://localhost:5173
```

Open:

```text
http://localhost:5173/restaurants
http://localhost:5173/admin/dashboard
```

## Useful Commands

Backend build:

```bash
cd backend
npm run build
```

Frontend build:

```bash
cd frontend
npm run build
```

Run both dev servers in separate terminals:

```bash
cd "/Users/venkat/Desktop/online food delivery/backend"
npm run dev
```

```bash
cd "/Users/venkat/Desktop/online food delivery/frontend"
npm run dev
```

## Demo Admin Access

Seeded admin:

```text
Email: admin@cravebite.com
Password: admin123
```

If using Clerk login, make sure the signed-in user has admin access:

```sql
UPDATE users SET is_admin = TRUE WHERE email = 'your-email@example.com';
```

## API Routes Added

Customer:

- `GET /api/addresses`
- `POST /api/addresses`
- `DELETE /api/addresses/:id`
- `PATCH /api/addresses/:id/set-default`
- `GET /api/favourites`
- `POST /api/favourites/:restaurantId`
- `DELETE /api/favourites/:restaurantId`
- `GET /api/coupons`
- `POST /api/coupons/apply`
- `POST /api/coupons/best`
- `POST /api/support/chat`
- `GET /api/support/wallet`
- `POST /api/support/refunds`
- `GET /api/orders/:id/location`
- `GET /api/orders/:id/items`
- `POST /api/restaurants/reviews`
- `GET /api/restaurants/search`

Admin:

- `GET /api/admin/restaurants`
- `PATCH /api/admin/restaurants/:id/toggle`
- `PATCH /api/admin/restaurants/:id`
- `GET /api/admin/restaurants/:id/menu`
- `POST /api/admin/restaurants/:id/menu`
- `PATCH /api/admin/menu-items/:id`
- `PATCH /api/admin/menu-items/:id/toggle`
- `GET /api/admin/agents`
- `PATCH /api/admin/agents/:id/toggle`
- `GET /api/admin/refunds`
- `PATCH /api/admin/refunds/:id`
- `GET /api/admin/coupons`
- `POST /api/admin/coupons`
- `PATCH /api/admin/coupons/:id/toggle`
- `GET /api/admin/chatbot`
- `GET /api/admin/analytics/advanced`
- `GET /api/admin/analytics/orders.csv`

## Deployment: Render Backend + PostgreSQL

### 1. Create PostgreSQL on Render

1. Create a Render PostgreSQL database.
2. Copy the external database URL.
3. Load schema, seed, and migration:

```bash
psql "YOUR_RENDER_DATABASE_URL" -f backend/db/schema.sql
psql "YOUR_RENDER_DATABASE_URL" -f backend/db/seed.sql
psql "YOUR_RENDER_DATABASE_URL" -f backend/db/feature_migration.sql
```

### 2. Create backend web service

| Setting | Value |
|---|---|
| Root directory | `backend` |
| Build command | `npm install && npm run build` |
| Start command | `npm start` |
| Runtime | Node |

### 3. Render environment variables

```env
NODE_ENV=production
PORT=10000
DATABASE_URL=your_render_postgres_external_database_url
JWT_SECRET=use-a-long-random-secret
REFRESH_TOKEN_SECRET=use-another-long-random-secret
GROK_API_KEY=optional_grok_key
GROK_MODEL=grok-3-mini
GEMINI_API_KEY=optional_gemini_key
GEMINI_MODEL=gemini-2.5-flash
```

Check:

```text
https://your-render-service.onrender.com/api/restaurants
```

## Deployment: Vercel Frontend

| Setting | Value |
|---|---|
| Framework preset | Vite |
| Root directory | `frontend` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Install command | `npm install` |

Frontend env:

```env
VITE_API_URL=https://your-render-service.onrender.com/api
```

## Common Issues

| Problem | Cause | Fix |
|---|---|---|
| Admin goes to restaurants page | User is not admin or login redirect was not using admin URL | Visit `/admin/dashboard` and ensure `users.is_admin = TRUE` or Clerk role is admin |
| `database "venkat" does not exist` | `DATABASE_URL` was empty, so `psql` used your Mac username | Use the `PGPASSWORD ... psql -h ... -d food_delivery` command |
| Tables missing after pull | Migration not applied | Run `backend/db/feature_migration.sql` |
| Chatbot gives fallback replies only | No AI API keys configured | Set `GROK_API_KEY` or `GEMINI_API_KEY` in backend env |
| Frontend calls localhost in production | Missing Vercel env | Set `VITE_API_URL` to the Render backend URL |
| Vite port busy | Another frontend server is running | Use the alternate URL Vite prints, such as `5174` |

## Why This Is a SQL Project

CraveBite is not just frontend screens around mock data. PostgreSQL owns core business state:

- Orders, payments, deliveries, agents, restaurants, menus, coupons, wallet credits, support tickets, and reviews live in normalized tables.
- Stored procedures create orders and assign delivery agents.
- Triggers recalculate ratings and release delivery agents.
- Views power admin reports and order summaries.
- Constraints protect order quantities, ratings, one-review-per-user-per-restaurant, one payment per order, and one delivery per order.
- The backend remains explicit and readable with raw SQL instead of ORM abstractions.
