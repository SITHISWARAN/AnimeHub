import { Router } from 'express';
import {
  getProductBySlug,
  listProducts,
  lookupProductsByIds,
} from '../controllers/productController.js';

const router = Router();

router.get('/', listProducts);
router.post('/lookup', lookupProductsByIds);
router.get('/:slug', getProductBySlug);

export default router;
