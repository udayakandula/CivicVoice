import { z } from 'zod';
import { SUPPORTED_LANGUAGES } from '../models/User.js';

export const ALLOWED_AI_INTENTS = [
  'ROAD_POTHOLE',
  'ROAD_DAMAGE',
  'OPEN_MANHOLE',
  'WATER_LEAKAGE',
  'WATER_SHORTAGE',
  'WATER_SCHEDULE',
  'TANKER_REQUEST',
  'GARBAGE_COLLECTION',
  'OVERFLOWING_BIN',
  'PUBLIC_CLEANLINESS',
  'STREETLIGHT_FAILURE',
  'DARK_AREA',
  'BUS_ROUTE_SEARCH',
  'BUS_STOP_SEARCH',
  'PUBLIC_FACILITY_SEARCH',
  'FACILITY_DAMAGE',
  'TRACK_COMPLAINT',
  'GENERAL_HELP',
  'UNKNOWN',
];

export const AI_CATEGORIES = [
  'ROAD',
  'WATER',
  'SANITATION',
  'STREETLIGHT',
  'TRANSPORT',
  'FACILITY',
  'TRACKING',
  'HELP',
  'UNKNOWN',
];

export const aiIntentOutputSchema = z.object({
  intent: z.enum(ALLOWED_AI_INTENTS),
  category: z.enum(AI_CATEGORIES),
  description: z.string().max(1000),
  extractedEntities: z.object({
    locationText: z.string().max(300).nullable().default(null),
    complaintId: z.string().max(40).nullable().default(null),
    origin: z.string().max(150).nullable().default(null),
    destination: z.string().max(150).nullable().default(null),
    wardOrArea: z.string().max(120).nullable().default(null),
    facilityType: z.string().max(60).nullable().default(null),
  }),
  missingFields: z.array(z.string().max(60)).default([]),
  language: z.enum(SUPPORTED_LANGUAGES),
  confidence: z.number().min(0).max(1),
  requiresConfirmation: z.boolean(),
  followUpQuestion: z.string().max(400).nullable().default(null),
  spokenResponse: z.string().max(500),
});

export const processVoiceRequestSchema = z.object({
  transcript: z.string().trim().min(1, 'Transcript or message text is required').max(1500),
  language: z.enum(SUPPORTED_LANGUAGES).optional().default('en-IN'),
  speechConfidence: z.number().min(0).max(1).nullable().optional().default(null),
  conversationContext: z
    .object({
      previousIntent: z.enum(ALLOWED_AI_INTENTS).optional().nullable(),
      collectedEntities: z.record(z.any()).optional(),
      step: z.string().max(60).optional(),
    })
    .optional(),
});

export const speakRequestSchema = z.object({
  text: z.string().trim().min(1, 'Text to speak is required').max(800),
  language: z.enum(SUPPORTED_LANGUAGES).optional().default('en-IN'),
});
