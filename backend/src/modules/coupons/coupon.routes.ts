import { Router, Request, Response } from 'express';
import { pool } from '../../config/db';
import { asyncHandler } from '../../utils/asyncHandler';
import { ApiResponse } from '../../utils/ApiResponse';
import { ApiError } from '../../utils/ApiError';
import { authenticate } from '../../middleware/auth';

const router = Router();

router.use(authenticate);

function calculateDiscount(coupon: any, subtotal: number, deliveryFee: number) {
  if (subtotal < Number(coupon.min_order_amount || 0)) return 0;
  let discount = coupon.discount_type === 'percent'
    ? subtotal * (Number(coupon.discount_value) / 100)
    : Number(coupon.discount_value || 0);
  if (coupon.max_discount !== null) discount = Math.min(discount, Number(coupon.max_discount));
  if (coupon.free_delivery) discount += deliveryFee;
  return Math.max(0, Math.min(discount, subtotal + deliveryFee));
}

router.get('/', asyncHandler(async (_req: Request, res: Response) => {
  const result = await pool.query(`
    SELECT *
    FROM coupons
    WHERE is_active = TRUE AND (expires_at IS NULL OR expires_at > NOW())
    ORDER BY free_delivery DESC, discount_value DESC
  `);
  res.json(new ApiResponse(200, result.rows));
}));

router.post('/apply', asyncHandler(async (req: Request, res: Response) => {
  const { code, subtotal, delivery_fee = 40 } = req.body;
  const result = await pool.query(
    `SELECT *
     FROM coupons
     WHERE UPPER(code) = UPPER($1)
       AND is_active = TRUE
       AND (expires_at IS NULL OR expires_at > NOW())
       AND (usage_limit IS NULL OR used_count < usage_limit)`,
    [code]
  );

  const coupon = result.rows[0];
  if (!coupon) throw new ApiError(404, 'Coupon is invalid or expired');

  const discount = calculateDiscount(coupon, Number(subtotal), Number(delivery_fee));
  if (discount <= 0 && Number(coupon.cashback_amount || 0) <= 0) {
    throw new ApiError(400, `Minimum order amount is Rs. ${Number(coupon.min_order_amount).toFixed(0)}`);
  }

  res.json(new ApiResponse(200, {
    coupon,
    discount,
    cashback: Number(coupon.cashback_amount || 0),
    free_delivery: coupon.free_delivery,
  }));
}));

router.post('/best', asyncHandler(async (req: Request, res: Response) => {
  const { subtotal, delivery_fee = 40 } = req.body;
  const result = await pool.query(`
    SELECT *
    FROM coupons
    WHERE is_active = TRUE
      AND (expires_at IS NULL OR expires_at > NOW())
      AND (usage_limit IS NULL OR used_count < usage_limit)
      AND min_order_amount <= $1
  `, [subtotal]);

  const ranked = result.rows
    .map(coupon => ({
      coupon,
      discount: calculateDiscount(coupon, Number(subtotal), Number(delivery_fee)),
      cashback: Number(coupon.cashback_amount || 0),
    }))
    .sort((a, b) => (b.discount + b.cashback) - (a.discount + a.cashback));

  res.json(new ApiResponse(200, ranked[0] || null));
}));

export default router;
