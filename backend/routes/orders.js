import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { createOrder, listOrders, processCheckout } from '../controllers/orderController.js';

const router = Router();

/** Create order (checkout step 1–2: verify stock, create order_items) */
router.post('/', authenticate, createOrder);

/** Full checkout: inventory check, Stripe, order + order_items, decrement stock */
router.post('/checkout', authenticate, processCheckout);

/** List orders for current user */
router.get('/', authenticate, listOrders);

export default router;
