import { Request, Response } from 'express';
import { RestaurantService } from './restaurant.service';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/ApiResponse';
import { ApiError } from '../../utils/ApiError';
import { pool } from '../../config/db';

export class RestaurantController {
  static getAll = asyncHandler(async (req: Request, res: Response) => {
    const restaurants = await RestaurantService.getAllRestaurants();
    res.json(new ApiResponse(200, restaurants));
  });

  static getTop = asyncHandler(async (req: Request, res: Response) => {
    const restaurants = await RestaurantService.getTopRestaurants();
    res.json(new ApiResponse(200, restaurants));
  });

  static getById = asyncHandler(async (req: Request, res: Response) => {
    const restaurantId = Number(req.params.id);
    const restaurant = await RestaurantService.getRestaurantById(restaurantId);
    res.json(new ApiResponse(200, restaurant));
  });

  static getReviews = asyncHandler(async (req: Request, res: Response) => {
    const restaurantId = Number(req.params.id);
    const reviews = await RestaurantService.getRestaurantReviews(restaurantId);
    res.json(new ApiResponse(200, reviews));
  });

  static search = asyncHandler(async (req: Request, res: Response) => {
    const { q, veg, min_rating, max_delivery_time, is_open } = req.query;

    let query = `
      SELECT DISTINCT r.*,
        CASE WHEN mi.name ILIKE $1 THEN 1 ELSE 0 END as menu_match
      FROM restaurants r
      LEFT JOIN menu_items mi ON r.restaurant_id = mi.restaurant_id
      WHERE (r.name ILIKE $1 OR r.cuisine_type ILIKE $1 OR mi.name ILIKE $1)
    `;
    const params: any[] = [`%${q || ''}%`];
    let paramIdx = 2;

    if (veg === 'true') query += ' AND COALESCE(mi.is_veg, TRUE) = TRUE';
    if (is_open === 'true') query += ' AND r.is_open = TRUE';
    if (min_rating) {
      query += ` AND r.rating >= $${paramIdx++}`;
      params.push(parseFloat(min_rating as string));
    }
    if (max_delivery_time) {
      query += ` AND r.delivery_time_mins <= $${paramIdx++}`;
      params.push(parseInt(max_delivery_time as string, 10));
    }

    query += ' ORDER BY menu_match DESC, r.rating DESC LIMIT 20';

    const result = await pool.query(query, params);
    res.json(new ApiResponse(200, result.rows));
  });

  static submitReview = asyncHandler(async (req: Request, res: Response) => {
    const { restaurant_id, rating, comment, photo_url } = req.body;
    if (!rating || rating < 1 || rating > 5) {
      throw new ApiError(400, 'Rating must be 1-5');
    }

    const orderCheck = await pool.query(
      `SELECT order_id
       FROM orders
       WHERE user_id = $1 AND restaurant_id = $2 AND status = 'Delivered'
       LIMIT 1`,
      [req.user.user_id, restaurant_id]
    );
    if (!orderCheck.rows.length) {
      throw new ApiError(403, 'You can only review restaurants you have ordered from');
    }

    const result = await pool.query(`
      INSERT INTO reviews (user_id, restaurant_id, rating, comment, photo_url)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (user_id, restaurant_id)
      DO UPDATE SET rating = $3, comment = $4, photo_url = $5, created_at = NOW()
      RETURNING *
    `, [req.user.user_id, restaurant_id, rating, comment || null, photo_url || null]);

    res.status(201).json(new ApiResponse(201, result.rows[0], 'Review submitted'));
  });
}
