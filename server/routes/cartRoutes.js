import { Router } from 'express';
import {
  addCartItem,
  getCart,
  mergeGuestCart,
  removeCartItem,
  updateCartItem,
} from '../controllers/cartController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', getCart);
router.post('/items', addCartItem);
router.patch('/items/:productId', updateCartItem);
router.delete('/items/:productId', removeCartItem);
router.post('/merge', mergeGuestCart);

export default router;
