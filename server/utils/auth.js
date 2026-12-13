import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const SESSION_COOKIE_NAME = 'animehub_session';
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;
const BCRYPT_ROUNDS = 12;

// Precomputed valid bcrypt hash used to equalize timing when a login email does not exist
const DUMMY_PASSWORD_HASH =
  '$2a$12$C6UzMDM.H6dfI/f/IKxGhu6cY1Q7H2pR2x6R3g6u8p9v0q1w2e3r4';

export class AuthConfigurationError extends Error {
  constructor(message = 'Authentication secret is not configured on the server.') {
    super(message);
    this.name = 'AuthConfigurationError';
    this.statusCode = 503;
    this.code = 'AUTH_NOT_CONFIGURED';
    this.expose = true;
  }
}

function getJwtSecret() {
  if (!env.jwtSecret || env.jwtSecret.length < 16) {
    throw new AuthConfigurationError();
  }
  return env.jwtSecret;
}

export async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, BCRYPT_ROUNDS);
}

export async function verifyPassword(plainPassword, passwordHash) {
  const targetHash = passwordHash || DUMMY_PASSWORD_HASH;
  const matched = await bcrypt.compare(plainPassword, targetHash);
  return Boolean(passwordHash && matched);
}

export function signSessionToken(user) {
  const secret = getJwtSecret();
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    secret,
    {
      algorithm: 'HS256',
      expiresIn: SESSION_TTL_SECONDS,
    }
  );
}

export function verifySessionToken(token) {
  if (typeof token !== 'string' || !token.trim()) {
    return null;
  }

  try {
    const secret = getJwtSecret();
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
    if (!payload || typeof payload !== 'object' || typeof payload.sub !== 'string') {
      return null;
    }
    return payload;
  } catch (error) {
    if (error instanceof AuthConfigurationError) {
      throw error;
    }
    return null;
  }
}

export function setSessionCookie(res, token) {
  res.cookie(SESSION_COOKIE_NAME, token, {
    ...env.cookieOptions,
    maxAge: SESSION_TTL_SECONDS * 1000,
  });
}

export function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE_NAME, {
    ...env.cookieOptions,
  });
}
