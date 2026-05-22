import { Router, Request, Response } from 'express';
import { pool } from '../../config/db';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/ApiResponse';
import { ApiError } from '../../utils/ApiError';
import { authenticate } from '../../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(async (req: Request, res: Response) => {
  const result = await pool.query(
    `SELECT *
     FROM user_addresses
     WHERE user_id = $1
     ORDER BY is_default DESC, created_at DESC`,
    [req.user.user_id]
  );

  res.json(new ApiResponse(200, result.rows));
}));

router.post('/', asyncHandler(async (req: Request, res: Response) => {
  const { label, address_line, lat, lng, is_default } = req.body;
  if (!address_line) throw new ApiError(400, 'Address is required');

  const count = await pool.query(
    'SELECT COUNT(*) FROM user_addresses WHERE user_id = $1',
    [req.user.user_id]
  );
  if (parseInt(count.rows[0].count, 10) >= 5) {
    throw new ApiError(400, 'Maximum 5 addresses allowed');
  }

  if (is_default) {
    await pool.query('UPDATE user_addresses SET is_default = FALSE WHERE user_id = $1', [req.user.user_id]);
  }

  const result = await pool.query(
    `INSERT INTO user_addresses (user_id, label, address_line, lat, lng, is_default)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [req.user.user_id, label || 'Home', address_line, lat || null, lng || null, Boolean(is_default)]
  );

  res.status(201).json(new ApiResponse(201, result.rows[0]));
}));

router.delete('/:id', asyncHandler(async (req: Request, res: Response) => {
  await pool.query(
    'DELETE FROM user_addresses WHERE address_id = $1 AND user_id = $2',
    [req.params.id, req.user.user_id]
  );

  res.json(new ApiResponse(200, null, 'Address deleted'));
}));

router.patch('/:id/set-default', asyncHandler(async (req: Request, res: Response) => {
  await pool.query('UPDATE user_addresses SET is_default = FALSE WHERE user_id = $1', [req.user.user_id]);
  await pool.query(
    'UPDATE user_addresses SET is_default = TRUE WHERE address_id = $1 AND user_id = $2',
    [req.params.id, req.user.user_id]
  );

  res.json(new ApiResponse(200, null, 'Default address updated'));
}));

export default router;
