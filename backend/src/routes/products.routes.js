import { Router } from 'express';
import {
  listProducts, getProduct, createProduct, updateProduct, deleteProduct,
  createProductSchema, updateProductSchema,
} from '../controllers/products.controller.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/', listProducts);
router.get('/:id', getProduct);
router.post('/', requireAuth, requireAdmin, validate(createProductSchema), createProduct);
router.put('/:id', requireAuth, requireAdmin, validate(updateProductSchema), updateProduct);
router.delete('/:id', requireAuth, requireAdmin, deleteProduct);

export default router;
