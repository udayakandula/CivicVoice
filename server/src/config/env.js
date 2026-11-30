import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const parseBool = (val, defaultValue = false) => {
  if (val === undefined || val === null || val === '') return defaultValue;
  return String(val).toLowerCase() === 'true';
};

const parseIntSafe = (val, defaultValue) => {
  const n = Number.parseInt(val, 10);
  return Number.isFinite(n) && n > 0 ? n : defaultValue;
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isTest: process.env.NODE_ENV === 'test',
  isProd: process.env.NODE_ENV === 'production',
  port: parseIntSafe(process.env.PORT, 5000),
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/civicvoice',
  useMemoryDb: parseBool(process.env.USE_MEMORY_DB, false),
  autoSeedMemoryDb: parseBool(process.env.AUTO_SEED_MEMORY_DB, false),
  autoSeedDemo: parseBool(process.env.AUTO_SEED_DEMO, false),
  jwtSecret: process.env.JWT_SECRET || 'civicvoice-dev-secret-change-before-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieSecret: process.env.COOKIE_SECRET || 'civicvoice-cookie-dev-secret',
  cookieSecure:
    process.env.COOKIE_SECURE !== undefined && process.env.COOKIE_SECURE !== ''
      ? parseBool(process.env.COOKIE_SECURE, false)
      : (process.env.NODE_ENV || 'development') === 'production',
  csrfEnabled: parseBool(process.env.CSRF_ENABLED, true),
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  speechProvider: (process.env.SPEECH_PROVIDER || 'none').toLowerCase(),
  googleSpeechApiKey: (process.env.GOOGLE_SPEECH_API_KEY || '').trim(),
  uploadProvider: (process.env.UPLOAD_PROVIDER || 'local').toLowerCase(),
  maxUploadSizeMb: parseIntSafe(process.env.MAX_UPLOAD_SIZE_MB, 5),
  cloudinary: {
    cloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
    apiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
    apiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
  },
  workflow: {
    maxReopenCount: parseIntSafe(process.env.MAX_REOPEN_COUNT, 2),
    reopenWindowDays: parseIntSafe(process.env.REOPEN_WINDOW_DAYS, 30),
    duplicateRadiusMeters: parseIntSafe(process.env.DUPLICATE_RADIUS_METERS, 250),
  },
};

export function assertProductionSecrets() {
  if (env.isProd) {
    if (
      !process.env.JWT_SECRET ||
      env.jwtSecret.includes('replace-with') ||
      env.jwtSecret.includes('dev-secret')
    ) {
      throw new Error('FATAL: Strong JWT_SECRET must be set in production');
    }
    if (env.useMemoryDb) {
      throw new Error('FATAL: USE_MEMORY_DB cannot be enabled in production');
    }
  }
}
