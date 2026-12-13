import { Router } from 'express';
import {
  discoverAnime,
  getAnimeById,
  getAnimeGenres,
  getHomeAnime,
} from '../controllers/animeController.js';

const router = Router();

router.get('/home', getHomeAnime);
router.get('/genres', getAnimeGenres);
router.get('/', discoverAnime);
router.get('/:id', getAnimeById);

export default router;
