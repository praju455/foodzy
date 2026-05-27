import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { errorHandler } from './middleware/errorHandler';

// Import Routes
import authRoutes from './modules/auth/auth.routes';
import restaurantRoutes from './modules/restaurants/restaurant.routes';
import menuRoutes from './modules/menu/menu.routes';
import orderRoutes from './modules/orders/order.routes';
import adminRoutes from './modules/admin/admin.routes';
import addressRoutes from './modules/addresses/address.routes';
import favouriteRoutes from './modules/favourites/favourites.routes';
import couponRoutes from './modules/coupons/coupon.routes';
import supportRoutes from './modules/support/support.routes';

import webhookRoutes from './modules/webhooks/clerk.routes';

const app = express();

// Security and utility middlewares
app.use(helmet());
app.use(cors());

// Webhooks MUST be registered before express.json() so they can parse raw bodies
app.use('/api/webhooks', webhookRoutes);

app.use(express.json());

// Routes
app.use('/api/users', authRoutes);
app.use('/api/restaurants', restaurantRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/stats', adminRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api/favourites', favouriteRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/support', supportRoutes);

// Temporary migration endpoint to update the production DB
import { pool } from './config/db';
app.get('/api/migrate', async (req, res) => {
  try {
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS clerk_user_id VARCHAR(255) UNIQUE`);
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT FALSE`);
    res.json({ success: true, message: 'Database migrated: added clerk_user_id and is_admin columns.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Global Error Handler
app.use(errorHandler);

export default app;
