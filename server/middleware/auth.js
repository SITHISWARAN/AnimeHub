import mongoose from 'mongoose';
import { connectToDatabase } from '../config/db.js';
import { User } from '../models/User.js';
import {
  SESSION_COOKIE_NAME,
  clearSessionCookie,
  verifySessionToken,
} from '../utils/auth.js';
import { sendError } from '../utils/response.js';

export async function resolveSessionUser(req, res) {
  const token = req.cookies?.[SESSION_COOKIE_NAME];
  if (!token) {
    return null;
  }

  const payload = verifySessionToken(token);
  if (!payload || !mongoose.Types.ObjectId.isValid(payload.sub)) {
    clearSessionCookie(res);
    return null;
  }

  await connectToDatabase();
  const user = await User.findById(payload.sub);
  if (!user) {
    clearSessionCookie(res);
    return null;
  }

  return user;
}

export async function requireAuth(req, res, next) {
  try {
    const user = await resolveSessionUser(req, res);
    if (!user) {
      return sendError(res, 401, 'AUTH_REQUIRED', 'Please sign in to access this resource.');
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user) {
    return sendError(res, 401, 'AUTH_REQUIRED', 'Please sign in to access this resource.');
  }

  if (req.user.role !== 'admin') {
    return sendError(res, 403, 'ADMIN_REQUIRED', 'Administrator privileges are required.');
  }

  return next();
}
