import { Router } from 'express';
import {
  getCart, addItem, updateItem, removeItem, clearCart, addItemSchema, updateItemSchema,
} from '../controllers/cart.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(requireAuth);
router.get('/', getCart);
router.post('/items', validate(addItemSchema), addItem);
router.put('/items/:id', validate(updateItemSchema), updateItem);
router.delete('/items/:id', removeItem);
router.delete('/', clearCart);

export default router;
