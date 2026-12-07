import { Router } from 'express';
import { listCategories, createCategory, createCategorySchema } from '../controllers/categories.controller.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/', listCategories);
router.post('/', requireAuth, requireAdmin, validate(createCategorySchema), createCategory);

export default router;
