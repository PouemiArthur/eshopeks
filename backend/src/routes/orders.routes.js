import { Router } from 'express';
import { checkout, listMyOrders, getMyOrder, checkoutSchema } from '../controllers/orders.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(requireAuth);
router.post('/checkout', validate(checkoutSchema), checkout);
router.get('/', listMyOrders);
router.get('/:id', getMyOrder);

export default router;
