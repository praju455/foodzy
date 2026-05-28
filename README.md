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
| Deployment | Vercel frontend, Render backend, Supabase PostgreSQL |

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
  docs/
    diagrams/
      architecture_diagram.svg
      database_hierarchy.svg
      er_diagram.svg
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

## Visual Diagrams

These diagrams are committed as repo image assets so they render on GitHub and can be reused in reports or presentations.

### Application Architecture

![CraveBite architecture](docs/diagrams/architecture_diagram.svg)

### Database Hierarchy

![CraveBite database hierarchy](docs/diagrams/database_hierarchy.svg)

### Entity Relationship Diagram

![CraveBite ER diagram](docs/diagrams/er_diagram.svg)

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

## SQL Feature Breakdown

CraveBite is intentionally SQL-heavy. The database does more than store rows; it enforces data integrity, powers analytics, and coordinates order fulfilment.

### SQL Files

| File | Purpose |
|---|---|
| `backend/db/schema.sql` | Full schema for a clean database: enums, tables, constraints, indexes, triggers, views, and stored procedures |
| `backend/db/seed.sql` | Bangalore demo data for users, restaurants, menu items, agents, orders, payments, deliveries, and reviews |
| `backend/db/feature_migration.sql` | Incremental migration for live tracking, addresses, favourites, coupons, wallet, refunds, support tickets, chatbot logs, and review photos |

### SQL Enums

| Enum | Values | Used by |
|---|---|---|
| `order_status` | `Placed`, `Confirmed`, `Preparing`, `Out for Delivery`, `Delivered`, `Cancelled` | `orders.status` |
| `vehicle_type` | `Bike`, `Bicycle`, `Scooter` | `delivery_agents.vehicle` |
| `payment_method` | `UPI`, `Card`, `Cash`, `Wallet` | `payments.method` |
| `payment_status` | `Pending`, `Success`, `Failed` | `payments.status` |

### ER Diagram Source

GitHub renders this Mermaid ER source directly. The SVG asset above is a hand-crafted image version committed to `docs/diagrams/er_diagram.svg`.

```mermaid
erDiagram
    USERS ||--o{ ORDERS : places
    USERS ||--o{ USER_ADDRESSES : saves
    USERS ||--o{ REVIEWS : writes
    USERS ||--o{ FAVOURITES : hearts
    USERS ||--|| WALLETS : owns
    USERS ||--o{ WALLET_TRANSACTIONS : receives
    USERS ||--o{ REFUND_REQUESTS : raises
    USERS ||--o{ SUPPORT_TICKETS : opens
    USERS ||--o{ CHATBOT_MESSAGES : sends

    RESTAURANTS ||--o{ MENU_ITEMS : has
    RESTAURANTS ||--o{ ORDERS : receives
    RESTAURANTS ||--o{ REVIEWS : receives
    RESTAURANTS ||--o{ FAVOURITES : favourited_as

    ORDERS ||--o{ ORDER_ITEMS : contains
    MENU_ITEMS ||--o{ ORDER_ITEMS : selected_as

    ORDERS ||--|| PAYMENTS : paid_by
    ORDERS ||--o| DELIVERIES : assigned_to
    DELIVERY_AGENTS ||--o{ DELIVERIES : handles

    COUPONS ||--o{ COUPON_REDEMPTIONS : redeemed_as
    USERS ||--o{ COUPON_REDEMPTIONS : redeems
    ORDERS ||--o{ COUPON_REDEMPTIONS : applies_to

    ORDERS ||--o{ REFUND_REQUESTS : refund_for
    ORDERS ||--o{ SUPPORT_TICKETS : ticket_for
    ORDERS ||--o{ CHATBOT_MESSAGES : context_for
```

### Architecture Diagram Source

```mermaid
flowchart LR
    subgraph Client["Frontend on Vercel"]
      Customer["Customer UI\nRestaurants, Cart, Profile, Tracking"]
      Admin["Admin Dashboard\nOps, Refunds, Coupons, Agents"]
      Chat["Floating Support Chatbot"]
    end

    subgraph Auth["Clerk"]
      ClerkJWT["JWT + user metadata"]
    end

    subgraph API["Express API on Render"]
      Restaurants["Restaurant/Menu APIs"]
      Orders["Orders/Tracking APIs"]
      CustomerOps["Addresses, Favourites, Coupons"]
      Support["Support Chat, Wallet, Refunds"]
      AdminAPI["Admin APIs"]
    end

    subgraph AI["AI Providers"]
      Grok["Grok / xAI"]
      Gemini["Gemini"]
      Fallback["Local fallback"]
    end

    subgraph DB["PostgreSQL"]
      Tables["Normalized tables"]
      Procedures["Stored procedures"]
      Triggers["Triggers"]
      Views["Analytics views"]
    end

    Customer --> API
    Admin --> API
    Chat --> Support
    Client --> ClerkJWT
    ClerkJWT --> API
    API --> DB
    Support --> Grok
    Support --> Gemini
    Support --> Fallback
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

### Table Responsibilities

| Table | Responsibility | Important SQL behavior |
|---|---|---|
| `users` | Customer/admin identity mapped to Clerk | Unique `clerk_user_id`, `email`, `is_admin` flag |
| `restaurants` | Restaurant catalogue | Rating updated by review trigger |
| `menu_items` | Restaurant dishes | Linked to restaurant, supports veg/availability filters |
| `orders` | Order header and lifecycle status | Uses `order_status` enum |
| `order_items` | Items inside an order | Quantity check prevents invalid line items |
| `payments` | One payment row per order | Unique `order_id`, payment method/status enums |
| `delivery_agents` | Delivery partner pool | Availability toggled by delivery assignment and delivered trigger |
| `deliveries` | Delivery assignment and live location | Stores `agent_lat`, `agent_lng`, `agent_last_updated` |
| `reviews` | Restaurant reviews with optional photo | One review per user per restaurant, rating check |
| `user_addresses` | Home/Work/Other saved addresses | Indexed by `user_id`, default address flag |
| `favourites` | Favourite restaurants | Unique `user_id + restaurant_id` |
| `coupons` | Promo-code catalogue | Active/expiry/usage-limit fields |
| `coupon_redemptions` | Coupon audit trail | Links coupon, user, order, discount amount |
| `wallets` | User wallet balance | Unique wallet per user |
| `wallet_transactions` | Wallet ledger | Credit/debit history with reason |
| `refund_requests` | Refund/dispute workflow | Admin status review and wallet credit |
| `support_tickets` | Human handoff records | Urgency, status, CSAT |
| `chatbot_messages` | Bot conversation audit log | Stores role, content, and action |

### Important Views

- `top_restaurants_view`
- `popular_items_view`
- `order_summary_view`

### Views in Detail

| View | SQL feature used | Purpose |
|---|---|---|
| `top_restaurants_view` | `LEFT JOIN`, `COUNT`, `RANK() OVER`, `GROUP BY` | Ranks restaurants by rating and review count for discovery |
| `popular_items_view` | Multi-table joins, `SUM(oi.quantity)`, `RANK() OVER` | Finds best-selling menu items for admin analytics |
| `order_summary_view` | Joins orders, users, restaurants, payments | Gives frontend/admin readable order rows without repeating joins |

### Important Stored Procedures

- `place_order(...)`
- `assign_delivery(...)`

### Stored Procedures in Detail

#### `place_order(p_user_id, p_restaurant_id, p_items, p_order_id)`

Takes a JSON array of cart items and performs the full order write:

1. Loops through JSON items with `json_populate_recordset`.
2. Calculates total order amount in SQL.
3. Inserts into `orders`.
4. Inserts each line into `order_items`.
5. Creates a pending `payments` row.
6. Returns the generated `order_id`.

#### `assign_delivery(p_order_id)`

Assigns an available delivery partner:

1. Finds an available delivery agent with `ORDER BY RANDOM()`.
2. Inserts a `deliveries` row.
3. Marks the agent unavailable.
4. Updates the order status to `Out for Delivery`.
5. Raises an exception if no agent is available.

### Important Triggers

- `after_review_insert`: recalculates restaurant rating after review insert/update.
- `after_order_delivered`: marks delivery agent available when an order becomes Delivered.

### Triggers in Detail

| Trigger | Function | Fires when | Result |
|---|---|---|---|
| `after_review_insert` | `update_restaurant_rating()` | Review inserted or updated | Recalculates restaurant average rating |
| `after_order_delivered` | `update_agent_availability()` | Order status changes | If Delivered, marks assigned agent available and writes delivered timestamp |

### Indexes and Constraints

| Object | Purpose |
|---|---|
| `idx_orders_user_id` | Speeds up order history lookups |
| `idx_orders_status` | Speeds up admin order status analytics |
| `idx_menu_items_restaurant_id` | Speeds up restaurant menu loading |
| `idx_user_addresses_user_id` | Speeds up saved-address lookup |
| `idx_refund_requests_status` | Speeds up admin refund queues |
| `idx_chatbot_messages_user_id` | Speeds up chatbot conversation history |
| `UNIQUE users.email` | Prevents duplicate users |
| `UNIQUE users.clerk_user_id` | Maps one Clerk user to one SQL user |
| `UNIQUE deliveries.order_id` | One delivery assignment per order |
| `UNIQUE payments.order_id` | One payment record per order |
| `UNIQUE favourites(user_id, restaurant_id)` | Prevents duplicate favourites |
| `UNIQUE reviews(user_id, restaurant_id)` | One restaurant review per user |
| `CHECK order_items.quantity > 0` | Prevents invalid order quantities |
| `CHECK reviews.rating BETWEEN 1 AND 5` | Keeps review ratings valid |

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

## Deployment: Render Backend + Supabase PostgreSQL

### 1. Create PostgreSQL on Supabase

1. Create a Supabase project.
2. Go to Database Settings -> Connection String. Select **Session pooler** (IPv4, Port 5432).
3. Load schema, seed, and migration:

```bash
psql "YOUR_SUPABASE_CONNECTION_STRING" -f backend/db/schema.sql
psql "YOUR_SUPABASE_CONNECTION_STRING" -f backend/db/seed.sql
psql "YOUR_SUPABASE_CONNECTION_STRING" -f backend/db/feature_migration.sql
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
DATABASE_URL=your_supabase_session_pooler_url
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
| 500 Error connecting to Supabase | IPv6 restriction or special chars in password | Render does not support IPv6. Use the **Session pooler** (IPv4) connection string. Also, URL-encode special chars in your password (e.g., `@` to `%40`). |

## Why This Is a SQL Project

CraveBite is not just frontend screens around mock data. PostgreSQL owns core business state:

- Orders, payments, deliveries, agents, restaurants, menus, coupons, wallet credits, support tickets, and reviews live in normalized tables.
- Stored procedures create orders and assign delivery agents.
- Triggers recalculate ratings and release delivery agents.
- Views power admin reports and order summaries.
- Constraints protect order quantities, ratings, one-review-per-user-per-restaurant, one payment per order, and one delivery per order.
- The backend remains explicit and readable with raw SQL instead of ORM abstractions.
