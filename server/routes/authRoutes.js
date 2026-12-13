import { Router } from 'express';
import { getCurrentUser, login, logout, register } from '../controllers/authController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { sendSuccess } from '../utils/response.js';

const router = Router();

const loginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 10,
  code: 'AUTH_RATE_LIMITED',
  message: 'Too many sign-in attempts. Please wait a few minutes before trying again.',
  keyGenerator: (req) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    return `login:${req.ip || 'unknown'}:${email}`;
  },
});

const registerRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 8,
  code: 'AUTH_RATE_LIMITED',
  message: 'Too many registration attempts. Please wait a few minutes before trying again.',
  keyGenerator: (req) => `register:${req.ip || 'unknown'}`,
});

router.post('/register', registerRateLimiter, register);
router.post('/login', loginRateLimiter, login);
router.post('/logout', logout);
router.get('/me', getCurrentUser);

// Protected verification endpoints used for auth and role guard checks
router.get('/protected', requireAuth, (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  return sendSuccess(res, { user: req.user.toSafeJSON() });
});

router.get('/admin-check', requireAuth, requireAdmin, (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  return sendSuccess(res, { user: req.user.toSafeJSON(), authorized: true });
});

export default router;
