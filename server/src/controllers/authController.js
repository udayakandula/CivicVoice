import bcrypt from 'bcryptjs';
import { AppError } from '../middleware/errorHandler.js';
import {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  signAuthToken,
} from '../middleware/auth.js';
import { CSRF_COOKIE_NAME, setCsrfCookie } from '../middleware/csrf.js';
import { User } from '../models/User.js';

export async function register(req, res, next) {
  try {
    const { name, email, phone, password, preferredLanguage, ward, locality } = req.body;

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return next(new AppError(409, 'EMAIL_IN_USE', 'An account with this email already exists'));
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // Strictly enforce citizen role and non-demo flag on public registration
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      phone: phone || '',
      passwordHash,
      role: 'citizen',
      preferredLanguage: preferredLanguage || 'en-IN',
      ward: ward || '',
      locality: locality || '',
      isDemo: false,
    });

    const token = signAuthToken(user);
    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
    const csrfToken = setCsrfCookie(res);

    return res.status(201).json({
      success: true,
      data: {
        user: user.toAuthJSON(),
        csrfToken,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');

    if (!user || !user.isActive || user.deletedAt) {
      return next(new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password'));
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return next(new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password'));
    }

    const token = signAuthToken(user);
    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
    const csrfToken = setCsrfCookie(res);

    return res.json({
      success: true,
      data: {
        user: user.toAuthJSON(),
        csrfToken,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function logout(_req, res) {
  res.clearCookie(AUTH_COOKIE_NAME, { path: '/' });
  res.clearCookie(CSRF_COOKIE_NAME, { path: '/' });
  return res.json({
    success: true,
    data: { message: 'Signed out successfully' },
  });
}

export async function getMe(req, res) {
  const csrfToken = req.cookies?.[CSRF_COOKIE_NAME] || setCsrfCookie(res);
  return res.json({
    success: true,
    data: {
      user: req.user.toAuthJSON(),
      csrfToken,
    },
  });
}

export async function updatePreferences(req, res, next) {
  try {
    const allowedFields = ['name', 'preferredLanguage', 'ward', 'locality'];
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        req.user[key] = req.body[key];
      }
    }
    await req.user.save();
    return res.json({
      success: true,
      data: { user: req.user.toAuthJSON() },
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteMyAccount(req, res, next) {
  try {
    req.user.isActive = false;
    req.user.deletedAt = new Date();
    req.user.phone = '';
    req.user.name = 'Deleted Citizen';
    req.user.email = `deleted_${req.user._id.toString()}@deleted.civicvoice.local`;
    await req.user.save();

    res.clearCookie(AUTH_COOKIE_NAME, { path: '/' });
    res.clearCookie(CSRF_COOKIE_NAME, { path: '/' });

    return res.json({
      success: true,
      data: { message: 'Account deactivated and personal contact information removed.' },
    });
  } catch (err) {
    return next(err);
  }
}
