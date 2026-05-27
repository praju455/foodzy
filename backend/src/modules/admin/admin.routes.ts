import { Router, Request, Response } from 'express';
import { pool } from '../../config/db';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/ApiResponse';
import { authenticate, adminOnly } from '../../middleware/auth';

export class AdminController {
  static getDashboardStats = asyncHandler(async (req: Request, res: Response) => {
    const totalOrdersResult = await pool.query("SELECT COUNT(*) FROM orders WHERE DATE(created_at) = CURRENT_DATE");
    const revenueResult = await pool.query("SELECT SUM(total_amount) FROM orders WHERE DATE(created_at) = CURRENT_DATE AND status = 'Delivered'");
    const activeDeliveriesResult = await pool.query("SELECT COUNT(*) FROM orders WHERE status IN ('Confirmed', 'Preparing', 'Out for Delivery')");
    const usersResult = await pool.query("SELECT COUNT(*) FROM users");
    const recentOrders = await pool.query("SELECT * FROM order_summary_view ORDER BY created_at DESC LIMIT 5");

    res.json(new ApiResponse(200, {
      totalOrdersToday: parseInt(totalOrdersResult.rows[0].count) || 0,
      revenueToday: parseFloat(revenueResult.rows[0].sum) || 0,
      activeDeliveries: parseInt(activeDeliveriesResult.rows[0].count) || 0,
      totalUsers: parseInt(usersResult.rows[0].count) || 0,
      recentOrders: recentOrders.rows
    }));
  });

  static getPopularItems = asyncHandler(async (req: Request, res: Response) => {
    const result = await pool.query('SELECT * FROM popular_items_view');
    res.json(new ApiResponse(200, result.rows));
  });

  static getRevenueStats = asyncHandler(async (req: Request, res: Response) => {
    const result = await pool.query(`
      SELECT DATE(created_at) as date, SUM(total_amount) as revenue 
      FROM orders 
      WHERE status = 'Delivered' 
      GROUP BY DATE(created_at) 
      ORDER BY date ASC 
      LIMIT 7
    `);
    res.json(new ApiResponse(200, result.rows));
  });

  static getOrdersToday = asyncHandler(async (req: Request, res: Response) => {
    const result = await pool.query(`
      SELECT status, COUNT(*) as count 
      FROM orders 
      WHERE DATE(created_at) = CURRENT_DATE 
      GROUP BY status
    `);
    res.json(new ApiResponse(200, result.rows));
  });
  static getAllUsers = asyncHandler(async (req: Request, res: Response) => {
    const result = await pool.query(
      `SELECT user_id, name, email, phone, address, created_at FROM users ORDER BY created_at DESC`
    );
    res.json(new ApiResponse(200, result.rows));
  });

  static getAllOrders = asyncHandler(async (req: Request, res: Response) => {
    const result = await pool.query(
      `SELECT * FROM order_summary_view ORDER BY created_at DESC LIMIT 50`
    );
    res.json(new ApiResponse(200, result.rows));
  });

  static getRestaurants = asyncHandler(async (req: Request, res: Response) => {
    const result = await pool.query(`
      SELECT
        r.*,
        COUNT(DISTINCT o.order_id) as total_orders,
        COALESCE(SUM(o.total_amount) FILTER (WHERE o.status = 'Delivered'), 0) as total_revenue
      FROM restaurants r
      LEFT JOIN orders o ON r.restaurant_id = o.restaurant_id
      GROUP BY r.restaurant_id
      ORDER BY total_orders DESC
    `);
    res.json(new ApiResponse(200, result.rows));
  });

  static toggleRestaurant = asyncHandler(async (req: Request, res: Response) => {
    const result = await pool.query(
      'UPDATE restaurants SET is_open = NOT is_open WHERE restaurant_id = $1 RETURNING restaurant_id, name, is_open',
      [req.params.id]
    );
    res.json(new ApiResponse(200, result.rows[0]));
  });

  static updateRestaurant = asyncHandler(async (req: Request, res: Response) => {
    const { delivery_time_mins } = req.body;
    const result = await pool.query(
      'UPDATE restaurants SET delivery_time_mins = $1 WHERE restaurant_id = $2 RETURNING *',
      [delivery_time_mins, req.params.id]
    );
    res.json(new ApiResponse(200, result.rows[0]));
  });

  static toggleMenuItem = asyncHandler(async (req: Request, res: Response) => {
    const result = await pool.query(
      'UPDATE menu_items SET is_available = NOT is_available WHERE item_id = $1 RETURNING item_id, name, is_available',
      [req.params.id]
    );
    res.json(new ApiResponse(200, result.rows[0]));
  });

  static getRestaurantMenu = asyncHandler(async (req: Request, res: Response) => {
    const result = await pool.query(
      'SELECT * FROM menu_items WHERE restaurant_id = $1 ORDER BY category, name',
      [req.params.id]
    );
    res.json(new ApiResponse(200, result.rows));
  });

  static createMenuItem = asyncHandler(async (req: Request, res: Response) => {
    const { name, description, price, category, is_veg, is_available, image_url } = req.body;
    const result = await pool.query(
      `INSERT INTO menu_items (restaurant_id, name, description, price, category, is_veg, is_available, image_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        req.params.id,
        name,
        description || '',
        price,
        category || 'Recommended',
        is_veg ?? true,
        is_available ?? true,
        image_url || null,
      ]
    );
    res.status(201).json(new ApiResponse(201, result.rows[0]));
  });

  static updateMenuItem = asyncHandler(async (req: Request, res: Response) => {
    const { name, description, price, category, is_veg, is_available, image_url } = req.body;
    const result = await pool.query(
      `UPDATE menu_items
       SET name = COALESCE($1, name),
           description = COALESCE($2, description),
           price = COALESCE($3, price),
           category = COALESCE($4, category),
           is_veg = COALESCE($5, is_veg),
           is_available = COALESCE($6, is_available),
           image_url = COALESCE($7, image_url)
       WHERE item_id = $8
       RETURNING *`,
      [name, description, price, category, is_veg, is_available, image_url, req.params.id]
    );
    res.json(new ApiResponse(200, result.rows[0]));
  });

  static getAgents = asyncHandler(async (req: Request, res: Response) => {
    const result = await pool.query(`
      SELECT
        a.*,
        COUNT(DISTINCT d.delivery_id) as total_deliveries,
        o.order_id as current_order_id,
        o.status as current_order_status,
        r.name as current_restaurant
      FROM delivery_agents a
      LEFT JOIN deliveries d ON a.agent_id = d.agent_id
      LEFT JOIN orders o ON d.order_id = o.order_id AND o.status = 'Out for Delivery'
      LEFT JOIN restaurants r ON o.restaurant_id = r.restaurant_id
      GROUP BY a.agent_id, o.order_id, o.status, r.name
      ORDER BY a.is_available DESC, a.rating DESC
    `);
    res.json(new ApiResponse(200, result.rows));
  });

  static toggleAgent = asyncHandler(async (req: Request, res: Response) => {
    const result = await pool.query(
      'UPDATE delivery_agents SET is_available = NOT is_available WHERE agent_id = $1 RETURNING agent_id, name, is_available',
      [req.params.id]
    );
    res.json(new ApiResponse(200, result.rows[0]));
  });

  static getRefunds = asyncHandler(async (_req: Request, res: Response) => {
    const result = await pool.query(`
      SELECT rr.*, u.name as user_name, r.name as restaurant_name
      FROM refund_requests rr
      JOIN users u ON rr.user_id = u.user_id
      LEFT JOIN orders o ON rr.order_id = o.order_id
      LEFT JOIN restaurants r ON o.restaurant_id = r.restaurant_id
      ORDER BY rr.created_at DESC
      LIMIT 100
    `);
    res.json(new ApiResponse(200, result.rows));
  });

  static resolveRefund = asyncHandler(async (req: Request, res: Response) => {
    const { status, admin_note, credit_wallet } = req.body;
    const refund = await pool.query(
      `UPDATE refund_requests
       SET status = $1, admin_note = $2, resolved_at = NOW()
       WHERE refund_id = $3
       RETURNING *`,
      [status, admin_note || null, req.params.id]
    );

    if (status === 'Approved' && credit_wallet && refund.rows[0]) {
      await pool.query(
        `INSERT INTO wallets (user_id, balance) VALUES ($1, $2)
         ON CONFLICT (user_id) DO UPDATE SET balance = wallets.balance + EXCLUDED.balance, updated_at = NOW()`,
        [refund.rows[0].user_id, refund.rows[0].amount || 0]
      );
      await pool.query(
        'INSERT INTO wallet_transactions (user_id, amount, type, reason) VALUES ($1, $2, $3, $4)',
        [refund.rows[0].user_id, refund.rows[0].amount || 0, 'credit', `Refund #${refund.rows[0].refund_id}`]
      );
    }

    res.json(new ApiResponse(200, refund.rows[0]));
  });

  static getCoupons = asyncHandler(async (_req: Request, res: Response) => {
    const result = await pool.query(`
      SELECT c.*, COUNT(cr.redemption_id) as actual_uses, COALESCE(SUM(cr.discount_amount), 0) as total_discount
      FROM coupons c
      LEFT JOIN coupon_redemptions cr ON c.coupon_id = cr.coupon_id
      GROUP BY c.coupon_id
      ORDER BY c.created_at DESC
    `);
    res.json(new ApiResponse(200, result.rows));
  });

  static createCoupon = asyncHandler(async (req: Request, res: Response) => {
    const { code, description, discount_type, discount_value, min_order_amount, max_discount, free_delivery, cashback_amount, target_segment, usage_limit, expires_at } = req.body;
    const result = await pool.query(
      `INSERT INTO coupons (code, description, discount_type, discount_value, min_order_amount, max_discount, free_delivery, cashback_amount, target_segment, usage_limit, expires_at)
       VALUES (UPPER($1), $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [code, description, discount_type || 'percent', discount_value || 0, min_order_amount || 0, max_discount || null, free_delivery || false, cashback_amount || 0, target_segment || 'all', usage_limit || null, expires_at || null]
    );
    res.status(201).json(new ApiResponse(201, result.rows[0]));
  });

  static toggleCoupon = asyncHandler(async (req: Request, res: Response) => {
    const result = await pool.query(
      'UPDATE coupons SET is_active = NOT is_active WHERE coupon_id = $1 RETURNING *',
      [req.params.id]
    );
    res.json(new ApiResponse(200, result.rows[0]));
  });

  static getAdvancedAnalytics = asyncHandler(async (_req: Request, res: Response) => {
    const revenue = await pool.query(`
      SELECT DATE(o.created_at) as day, r.name as restaurant_name, COUNT(*) as orders, SUM(o.total_amount) as revenue
      FROM orders o JOIN restaurants r ON o.restaurant_id = r.restaurant_id
      GROUP BY DATE(o.created_at), r.name
      ORDER BY day DESC
      LIMIT 60
    `);
    const churn = await pool.query(`
      SELECT COUNT(*) FILTER (WHERE last_order < NOW() - INTERVAL '30 days') as at_risk_users,
             COUNT(*) as total_customers
      FROM (
        SELECT user_id, MAX(created_at) as last_order FROM orders GROUP BY user_id
      ) t
    `);
    res.json(new ApiResponse(200, { revenue: revenue.rows, churn: churn.rows[0] }));
  });

  static exportOrdersCsv = asyncHandler(async (_req: Request, res: Response) => {
    const result = await pool.query('SELECT * FROM order_summary_view ORDER BY created_at DESC LIMIT 500');
    const header = ['order_id', 'created_at', 'restaurant_name', 'user_name', 'total_amount', 'status'];
    const rows = result.rows.map(row => header.map(key => `"${String(row[key] ?? '').replace(/"/g, '""')}"`).join(','));
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="orders.csv"');
    res.send([header.join(','), ...rows].join('\n'));
  });

  static getChatbotStats = asyncHandler(async (_req: Request, res: Response) => {
    const conversations = await pool.query(`
      SELECT cm.user_id, u.name as user_name, MAX(cm.created_at) as last_message,
             COUNT(*) as message_count,
             COUNT(*) FILTER (WHERE cm.action = 'ESCALATE_TO_AGENT') as escalations
      FROM chatbot_messages cm
      JOIN users u ON cm.user_id = u.user_id
      GROUP BY cm.user_id, u.name
      ORDER BY last_message DESC
      LIMIT 50
    `);
    const tickets = await pool.query('SELECT * FROM support_tickets ORDER BY created_at DESC LIMIT 50');
    res.json(new ApiResponse(200, { conversations: conversations.rows, tickets: tickets.rows }));
  });
}

const router = Router();

// All admin stats routes require authentication + admin role
router.use(authenticate, adminOnly);

router.get('/dashboard', AdminController.getDashboardStats);
router.get('/popular-items', AdminController.getPopularItems);
router.get('/revenue', AdminController.getRevenueStats);
router.get('/orders-today', AdminController.getOrdersToday);
router.get('/users', AdminController.getAllUsers);
router.get('/orders', AdminController.getAllOrders);
router.get('/restaurants', AdminController.getRestaurants);
router.patch('/restaurants/:id/toggle', AdminController.toggleRestaurant);
router.patch('/restaurants/:id', AdminController.updateRestaurant);
router.get('/restaurants/:id/menu', AdminController.getRestaurantMenu);
router.post('/restaurants/:id/menu', AdminController.createMenuItem);
router.patch('/menu-items/:id/toggle', AdminController.toggleMenuItem);
router.patch('/menu-items/:id', AdminController.updateMenuItem);
router.get('/agents', AdminController.getAgents);
router.patch('/agents/:id/toggle', AdminController.toggleAgent);
router.get('/refunds', AdminController.getRefunds);
router.patch('/refunds/:id', AdminController.resolveRefund);
router.get('/coupons', AdminController.getCoupons);
router.post('/coupons', AdminController.createCoupon);
router.patch('/coupons/:id/toggle', AdminController.toggleCoupon);
router.get('/analytics/advanced', AdminController.getAdvancedAnalytics);
router.get('/analytics/orders.csv', AdminController.exportOrdersCsv);
router.get('/chatbot', AdminController.getChatbotStats);

export default router;
