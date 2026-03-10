import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { listProducts, createProduct, updateProduct, deleteProduct } from '../controllers/productsController.js';

const router = Router();

/** List products (optional ?category=supplements) — public */
router.get('/', listProducts);

/** Shop manager only: create product (title, description, pricing, image_url) */
router.post('/', authenticate, requireRole('shop_manager'), createProduct);

/** Shop manager only: update product */
router.put('/:id', authenticate, requireRole('shop_manager'), updateProduct);

/** Shop manager only: delete product */
router.delete('/:id', authenticate, requireRole('shop_manager'), deleteProduct);

export default router;
