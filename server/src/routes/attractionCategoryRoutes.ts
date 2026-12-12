import { Router } from 'express';

// Import each controller directly from its source file: swagger-autogen
// cannot trace a handler through an `export * from` re-export.
import {
  addCategory,
  deleteCategory,
  getCategories,
  reorderCategories,
  updateCategory,
} from '../controllers/attractionCategory/attractionCategoryController';
import { validateIdParams } from '../middleware/validateIdParam';

const router = Router();

validateIdParams(router, ['categoryId']);

router.get('/', getCategories);
router.post('/', addCategory);
router.patch('/order', reorderCategories);
router.put('/:categoryId', updateCategory);
router.delete('/:categoryId', deleteCategory);

export default router;
