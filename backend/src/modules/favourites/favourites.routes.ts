import { Router, Request, Response } from 'express';
import { pool } from '../../config/db';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/ApiResponse';
import { authenticate } from '../../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(async (req: Request, res: Response) => {
  const result = await pool.query(
    `SELECT r.*
     FROM restaurants r
     JOIN favourites f ON r.restaurant_id = f.restaurant_id
     WHERE f.user_id = $1
     ORDER BY f.created_at DESC`,
    [req.user.user_id]
  );

  res.json(new ApiResponse(200, result.rows));
}));

router.post('/:restaurantId', asyncHandler(async (req: Request, res: Response) => {
  await pool.query(
    `INSERT INTO favourites (user_id, restaurant_id)
     VALUES ($1, $2)
     ON CONFLICT DO NOTHING`,
    [req.user.user_id, req.params.restaurantId]
  );

  res.json(new ApiResponse(200, null, 'Added to favourites'));
}));

router.delete('/:restaurantId', asyncHandler(async (req: Request, res: Response) => {
  await pool.query(
    'DELETE FROM favourites WHERE user_id = $1 AND restaurant_id = $2',
    [req.user.user_id, req.params.restaurantId]
  );

  res.json(new ApiResponse(200, null, 'Removed from favourites'));
}));

export default router;
