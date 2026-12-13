import { Router } from 'express';
import {
  createAnimeReview,
  deleteAnimeReview,
  listAnimeReviews,
  updateAnimeReview,
} from '../controllers/reviewController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/anime/:malId', listAnimeReviews);
router.post('/anime/:malId', requireAuth, createAnimeReview);
router.patch('/:reviewId', requireAuth, updateAnimeReview);
router.delete('/:reviewId', requireAuth, deleteAnimeReview);

export default router;
