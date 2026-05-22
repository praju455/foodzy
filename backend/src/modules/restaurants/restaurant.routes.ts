import { Router } from 'express';
import { RestaurantController } from './restaurant.controller';
import { apiLimiter } from '../../middleware/rateLimiter';
import { authenticate } from '../../middleware/auth';

const router = Router();

router.use(apiLimiter);
router.get('/', RestaurantController.getAll);
router.get('/top', RestaurantController.getTop);
router.get('/search', RestaurantController.search);
router.post('/reviews', authenticate, RestaurantController.submitReview);
router.get('/:id', RestaurantController.getById);
router.get('/:id/reviews', RestaurantController.getReviews);

export default router;
