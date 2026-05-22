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

export default router;
