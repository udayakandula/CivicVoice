import crypto from 'crypto';
import { env } from '../config/env.js';
import { AUTH_COOKIE_NAME } from './auth.js';
import { AppError } from './errorHandler.js';

export const CSRF_COOKIE_NAME = 'cv_csrf';
export const CSRF_HEADER_NAME = 'x-csrf-token';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function generateCsrfToken() {
  return crypto.randomBytes(24).toString('hex');
}

export function setCsrfCookie(res, token = generateCsrfToken()) {
  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false, // Readable by SPA to attach x-csrf-token header (double-submit pattern)
    sameSite: 'lax',
    secure: env.cookieSecure,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
  return token;
}

export function issueCsrfIfMissing(req, res, next) {
  if (SAFE_METHODS.has(req.method) && !req.cookies?.[CSRF_COOKIE_NAME]) {
    const token = setCsrfCookie(res);
    req.csrfTokenValue = token;
  } else {
    req.csrfTokenValue = req.cookies?.[CSRF_COOKIE_NAME] || '';
  }
  next();
}

export function verifyCsrf(req, _res, next) {
  if (!env.csrfEnabled || SAFE_METHODS.has(req.method)) {
    return next();
  }

  // Enforce CSRF double-submit verification whenever session auth cookie is present
  const hasSessionCookie = Boolean(req.cookies?.[AUTH_COOKIE_NAME]);
  if (!hasSessionCookie) {
    return next();
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.get(CSRF_HEADER_NAME);

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return next(
      new AppError(403, 'CSRF_INVALID', 'Invalid or missing CSRF token for state-changing request')
    );
  }
  return next();
}
