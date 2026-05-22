import { Router, Request, Response } from 'express';
import { pool } from '../../config/db';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/ApiResponse';
import { authenticate } from '../../middleware/auth';
import { ApiError } from '../../utils/ApiError';

export class OrderService {
  static async placeOrder(userId: number, restaurantId: number, items: any[]) {
    const result = await pool.query('CALL place_order($1, $2, $3, null)', [userId, restaurantId, JSON.stringify(items)]);
    return result.rows[0].p_order_id;
  }

  static async getUserOrders(userId: number) {
    const result = await pool.query('SELECT * FROM order_summary_view WHERE order_id IN (SELECT order_id FROM orders WHERE user_id = $1) ORDER BY created_at DESC', [userId]);
    return result.rows;
  }

  static async assignDelivery(orderId: number) {
    await pool.query('CALL assign_delivery($1)', [orderId]);
  }

  static async trackOrder(orderId: number) {
    const orderResult = await pool.query('SELECT * FROM order_summary_view WHERE order_id = $1', [orderId]);
    const deliveryResult = await pool.query(`
      SELECT d.*, a.name as agent_name, a.phone as agent_phone, a.vehicle, a.rating 
      FROM deliveries d 
      LEFT JOIN delivery_agents a ON d.agent_id = a.agent_id 
      WHERE d.order_id = $1`, [orderId]);
      
    if (orderResult.rows.length === 0) throw new ApiError(404, 'Order not found');
    
    return {
      order: orderResult.rows[0],
      delivery: deliveryResult.rows[0] || null
    };
  }

  static async getTrackingLocation(orderId: number) {
    const result = await pool.query(`
      SELECT
        o.status,
        d.agent_lat,
        d.agent_lng,
        d.agent_last_updated,
        d.pickup_time,
        d.delivered_time,
        a.name as agent_name,
        a.phone as agent_phone,
        a.vehicle,
        a.rating as agent_rating,
        r.name as restaurant_name,
        r.city as restaurant_city
      FROM orders o
      LEFT JOIN deliveries d ON o.order_id = d.order_id
      LEFT JOIN delivery_agents a ON d.agent_id = a.agent_id
      LEFT JOIN restaurants r ON o.restaurant_id = r.restaurant_id
      WHERE o.order_id = $1
    `, [orderId]);

    if (!result.rows[0]) throw new ApiError(404, 'Order not found');
    return result.rows[0];
  }

  static async simulateAgentMove(orderId: number) {
    const current = await pool.query(
      'SELECT agent_lat, agent_lng FROM deliveries WHERE order_id = $1',
      [orderId]
    );

    if (!current.rows[0]?.agent_lat) {
      await pool.query(
        `UPDATE deliveries
         SET agent_lat = 12.9716,
             agent_lng = 77.5946,
             agent_last_updated = NOW()
         WHERE order_id = $1`,
        [orderId]
      );
      return;
    }

    await pool.query(`
      UPDATE deliveries
      SET agent_lat = agent_lat + (random() * 0.002 - 0.001),
          agent_lng = agent_lng + (random() * 0.002 - 0.001),
          agent_last_updated = NOW()
      WHERE order_id = $1
    `, [orderId]);
  }

  static async getOrderItems(orderId: number, userId: number) {
    const result = await pool.query(`
      SELECT
        oi.item_id,
        oi.quantity,
        oi.unit_price,
        mi.name,
        mi.description,
        mi.price,
        mi.category,
        mi.is_veg,
        mi.is_available,
        mi.image_url,
        mi.restaurant_id,
        o.restaurant_id as order_restaurant_id
      FROM order_items oi
      JOIN menu_items mi ON oi.item_id = mi.item_id
      JOIN orders o ON oi.order_id = o.order_id
      WHERE oi.order_id = $1 AND o.user_id = $2
    `, [orderId, userId]);

    return result.rows;
  }
}

export class OrderController {
  static placeOrder = asyncHandler(async (req: Request, res: Response) => {
    const { restaurant_id, items } = req.body;
    const order_id = await OrderService.placeOrder(req.user.user_id, restaurant_id, items);
    
    // Auto-assign delivery for simulation
    try {
        await OrderService.assignDelivery(order_id);
    } catch(e) {
        console.error("Delivery assignment failed, order still placed.", e);
    }
    
    res.status(201).json(new ApiResponse(201, { order_id }, 'Order placed successfully'));
  });

  static getUserOrders = asyncHandler(async (req: Request, res: Response) => {
    const orders = await OrderService.getUserOrders(req.user.user_id);
    res.json(new ApiResponse(200, orders));
  });

  static trackOrder = asyncHandler(async (req: Request, res: Response) => {
    const orderId = Number(req.params.id);
    const tracking = await OrderService.trackOrder(orderId);
    res.json(new ApiResponse(200, tracking));
  });

  static getTrackingLocation = asyncHandler(async (req: Request, res: Response) => {
    const orderId = Number(req.params.id);
    const order = await OrderService.trackOrder(orderId);

    if (order.order.status === 'Out for Delivery') {
      await OrderService.simulateAgentMove(orderId);
    }

    const location = await OrderService.getTrackingLocation(orderId);
    res.json(new ApiResponse(200, location));
  });

  static getOrderItems = asyncHandler(async (req: Request, res: Response) => {
    const items = await OrderService.getOrderItems(Number(req.params.id), req.user.user_id);
    res.json(new ApiResponse(200, items));
  });
}

const router = Router();
router.use(authenticate); // Protect all order routes
router.post('/', OrderController.placeOrder);
router.get('/history', OrderController.getUserOrders);
router.get('/:id/location', OrderController.getTrackingLocation);
router.get('/:id/items', OrderController.getOrderItems);
router.get('/:id/track', OrderController.trackOrder);

export default router;
