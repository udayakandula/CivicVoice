import { Router } from 'express';
import {
  deleteMyAccount,
  getMe,
  login,
  logout,
  register,
  updatePreferences,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import {
  loginSchema,
  registerSchema,
  updatePreferencesSchema,
} from '../validators/authValidator.js';

const router = Router();

router.post('/register', authLimiter, validate(registerSchema), register);
router.post('/login', authLimiter, validate(loginSchema), login);
router.post('/logout', logout);
router.get('/me', authenticate, getMe);
router.patch('/me', authenticate, validate(updatePreferencesSchema), updatePreferences);
router.delete('/me', authenticate, deleteMyAccount);

export default router;
