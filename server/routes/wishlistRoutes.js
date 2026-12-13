import { Router } from 'express';
import {
  addToWishlist,
  getWishlist,
  mergeGuestWishlist,
  moveWishlistItemToCart,
  removeFromWishlist,
} from '../controllers/wishlistController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', getWishlist);
router.post('/merge', mergeGuestWishlist);
router.post('/:productId', addToWishlist);
router.delete('/:productId', removeFromWishlist);
router.post('/:productId/move-to-cart', moveWishlistItemToCart);

export default router;
