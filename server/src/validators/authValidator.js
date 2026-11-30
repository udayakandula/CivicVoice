import { z } from 'zod';
import { SUPPORTED_LANGUAGES } from '../models/User.js';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  phone: z
    .string()
    .trim()
    .regex(/^$|^[+]?[0-9\s-]{8,15}$/, 'Please enter a valid phone number')
    .optional()
    .default(''),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
  preferredLanguage: z.enum(SUPPORTED_LANGUAGES).optional().default('en-IN'),
  ward: z.string().trim().max(80).optional().default(''),
  locality: z.string().trim().max(120).optional().default(''),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const updatePreferencesSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  preferredLanguage: z.enum(SUPPORTED_LANGUAGES).optional(),
  ward: z.string().trim().max(80).optional(),
  locality: z.string().trim().max(120).optional(),
});
