import { connectToDatabase } from '../config/db.js';
import { User } from '../models/User.js';
import { resolveSessionUser } from '../middleware/auth.js';
import {
  clearSessionCookie,
  hashPassword,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
} from '../utils/auth.js';
import { sendError, sendSuccess } from '../utils/response.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validateRegisterPayload(body) {
  const errors = {};

  if (!body || typeof body !== 'object') {
    return { valid: false, errors: { form: 'Request payload is required.' } };
  }

  const rawName = typeof body.name === 'string' ? body.name.trim() : '';
  if (rawName.length < 2 || rawName.length > 80) {
    errors.name = 'Name must be between 2 and 80 characters.';
  }

  const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!rawEmail || rawEmail.length > 254 || !EMAIL_PATTERN.test(rawEmail)) {
    errors.email = 'Enter a valid email address.';
  }

  const rawPassword = typeof body.password === 'string' ? body.password : '';
  if (rawPassword.length < 8 || rawPassword.length > 72) {
    errors.password = 'Password must be between 8 and 72 characters.';
  } else if (!/[A-Za-z]/.test(rawPassword) || !/\d/.test(rawPassword)) {
    errors.password = 'Password must include at least one letter and one number.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      name: rawName,
      email: rawEmail,
      password: rawPassword,
    },
  };
}

function validateLoginPayload(body) {
  const errors = {};

  if (!body || typeof body !== 'object') {
    return { valid: false, errors: { form: 'Request payload is required.' } };
  }

  const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!rawEmail || !EMAIL_PATTERN.test(rawEmail)) {
    errors.email = 'Enter a valid email address.';
  }

  const rawPassword = typeof body.password === 'string' ? body.password : '';
  if (!rawPassword || rawPassword.length > 72) {
    errors.password = 'Enter your password.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      email: rawEmail,
      password: rawPassword,
    },
  };
}

export async function register(req, res, next) {
  const validation = validateRegisterPayload(req.body);
  if (!validation.valid) {
    return sendError(res, 400, 'VALIDATION_ERROR', 'Please review the highlighted fields.', {
      fields: validation.errors,
    });
  }

  try {
    await connectToDatabase();

    const { name, email, password } = validation.data;
    const existing = await User.findOne({ email }).lean();
    if (existing) {
      return sendError(
        res,
        409,
        'EMAIL_IN_USE',
        'An account with this email address already exists.'
      );
    }

    const passwordHash = await hashPassword(password);

    // Public registration strictly assigns the standard 'user' role
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: 'user',
    });

    const token = signSessionToken(user);
    setSessionCookie(res, token);

    return sendSuccess(res, { user: user.toSafeJSON() }, 201);
  } catch (error) {
    if (error?.code === 11000) {
      return sendError(
        res,
        409,
        'EMAIL_IN_USE',
        'An account with this email address already exists.'
      );
    }
    return next(error);
  }
}

export async function login(req, res, next) {
  const validation = validateLoginPayload(req.body);
  if (!validation.valid) {
    return sendError(res, 400, 'VALIDATION_ERROR', 'Please enter your email and password.', {
      fields: validation.errors,
    });
  }

  try {
    await connectToDatabase();

    const { email, password } = validation.data;
    const user = await User.findOne({ email }).select('+passwordHash');
    const isValid = await verifyPassword(password, user?.passwordHash);

    if (!user || !isValid) {
      return sendError(res, 401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const token = signSessionToken(user);
    setSessionCookie(res, token);

    return sendSuccess(res, { user: user.toSafeJSON() }, 200);
  } catch (error) {
    return next(error);
  }
}

export function logout(_req, res) {
  clearSessionCookie(res);
  return sendSuccess(res, { loggedOut: true }, 200);
}

export async function getCurrentUser(req, res, next) {
  try {
    const user = await resolveSessionUser(req, res);
    res.setHeader('Cache-Control', 'no-store');
    return sendSuccess(
      res,
      {
        authenticated: Boolean(user),
        user: user ? user.toSafeJSON() : null,
      },
      200
    );
  } catch (error) {
    return next(error);
  }
}
