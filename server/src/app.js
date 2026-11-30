import cors from 'cors';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import { getDatabaseMode } from './config/db.js';
import { env } from './config/env.js';
import { issueCsrfIfMissing, verifyCsrf } from './middleware/csrf.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { generalLimiter } from './middleware/rateLimit.js';
import adminRoutes from './routes/adminRoutes.js';
import authRoutes from './routes/authRoutes.js';
import complaintRoutes from './routes/complaintRoutes.js';
import {
  departmentRouter,
  facilityRouter,
  notificationRouter,
  transportRouter,
  uploadRouter,
  waterRouter,
} from './routes/serviceRoutes.js';
import voiceRoutes from './routes/voiceRoutes.js';
import { getAiProviderStatus } from './services/ai/intentService.js';
import { getSpeechProviderStatus } from './services/speech/speechService.js';
import { getStorageStatus } from './services/storage/storageService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.resolve(__dirname, '../uploads');

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.clientOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`CORS origin not allowed: ${origin}`));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser(env.cookieSecret));
  app.use(issueCsrfIfMissing);
  app.use(generalLimiter);
  app.use(verifyCsrf);

  // Serve local uploads safely with nosniff header
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    })
  );

  const healthHandler = (_req, res) => {
    const dbConnected = mongoose.connection.readyState === 1;
    res.status(dbConnected ? 200 : 503).json({
      success: dbConnected,
      data: {
        service: 'CivicVoice API',
        status: dbConnected ? 'healthy' : 'degraded',
        timestamp: new Date().toISOString(),
        database: {
          connected: dbConnected,
          mode: getDatabaseMode(),
        },
        integrations: {
          ai: getAiProviderStatus(),
          speech: getSpeechProviderStatus(),
          storage: getStorageStatus(),
        },
      },
    });
  };

  app.get('/health', healthHandler);
  app.get('/api/health', healthHandler);

  app.use('/api/auth', authRoutes);
  app.use('/api/voice', voiceRoutes);
  app.use('/api/complaints', complaintRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/departments', departmentRouter);
  app.use('/api/facilities', facilityRouter);
  app.use('/api/transport', transportRouter);
  app.use('/api/water', waterRouter);
  app.use('/api/notifications', notificationRouter);
  app.use('/api/uploads', uploadRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
