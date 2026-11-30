import { z } from 'zod';
import { SERVICE_CATEGORIES } from '../models/Department.js';
import {
  COMPLAINT_ISSUE_TYPES,
  COMPLAINT_PRIORITIES,
} from '../models/Complaint.js';
import { SUPPORTED_LANGUAGES } from '../models/User.js';

export const coordinatesSchema = z
  .tuple([z.number().finite(), z.number().finite()])
  .refine(
    ([lng, lat]) => lng >= -180 && lng <= 180 && lat >= -90 && lat <= 90 && !(lng === 0 && lat === 0),
    {
      message: 'Coordinates must be valid [longitude, latitude] values within geographic bounds',
    }
  );

const safePhotoUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => val.startsWith('/uploads/') || val.startsWith('https://'),
    'Photo URL must be a verified local upload or HTTPS image URL'
  );

export const createComplaintSchema = z
  .object({
    category: z.enum(SERVICE_CATEGORIES),
    issueType: z.enum(COMPLAINT_ISSUE_TYPES),
    title: z.string().trim().min(4, 'Title must be at least 4 characters').max(160),
    description: z.string().trim().min(8, 'Please describe the issue in at least 8 characters').max(3000),
    language: z.enum(SUPPORTED_LANGUAGES).optional().default('en-IN'),
    addressText: z.string().trim().min(3, 'Address or landmark is required').max(400),
    ward: z.string().trim().max(80).optional().default(''),
    coordinates: coordinatesSchema.optional().nullable(),
    photoUrls: z.array(safePhotoUrlSchema).max(3).optional().default([]),
    priority: z.enum(COMPLAINT_PRIORITIES).optional().default('Medium'),
    facilityRef: z.string().trim().optional().nullable(),
    aiSummary: z
      .object({
        intent: z.string().max(60).optional().default(''),
        confidence: z.number().min(0).max(1).nullable().optional().default(null),
        provider: z.string().max(50).optional().default('manual'),
        summaryText: z.string().max(600).optional().default(''),
      })
      .optional(),
    voiceMetadata: z
      .object({
        inputMode: z.enum(['voice', 'text', 'manual']).optional().default('manual'),
        transcript: z.string().max(2000).optional().default(''),
        confidence: z.number().min(0).max(1).nullable().optional().default(null),
        confirmedByUser: z.boolean().optional().default(true),
      })
      .optional(),
  })
  .refine(
    (data) => {
      if (data.voiceMetadata?.inputMode === 'voice') {
        return data.voiceMetadata.confirmedByUser === true;
      }
      return true;
    },
    {
      message: 'Voice-assisted complaints require explicit citizen confirmation before submission',
      path: ['voiceMetadata', 'confirmedByUser'],
    }
  );

export const reopenComplaintSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(10, 'Please provide a clear reason (at least 10 characters) to reopen')
    .max(500),
});

export const nearbyComplaintsQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radiusMeters: z.coerce.number().min(100).max(25000).optional().default(5000),
  category: z.enum(SERVICE_CATEGORIES).optional(),
  includeDemo: z
    .enum(['true', 'false'])
    .optional()
    .default('true')
    .transform((v) => v === 'true'),
});
