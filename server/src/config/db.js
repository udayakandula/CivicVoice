import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from './logger.js';

let memoryServer = null;
let activeDbMode = 'unconnected';

export function getDatabaseMode() {
  return activeDbMode;
}

export async function connectDatabase({ uriOverride } = {}) {
  if (mongoose.connection.readyState === 1) {
    return { uri: mongoose.connection.host, mode: activeDbMode };
  }

  let targetUri = uriOverride || env.mongodbUri;

  if (!uriOverride && env.useMemoryDb) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create({
      instance: { dbName: 'civicvoice_dev' },
    });
    targetUri = memoryServer.getUri();
    activeDbMode = 'memory-server';
    logger.warn('Running with ephemeral mongodb-memory-server (USE_MEMORY_DB=true). Data resets on restart.');
  } else {
    activeDbMode = uriOverride ? 'custom' : 'mongodb';
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(targetUri, {
    serverSelectionTimeoutMS: 8000,
  });

  logger.info('Connected to MongoDB', { mode: activeDbMode });
  return { uri: targetUri, mode: activeDbMode };
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  activeDbMode = 'unconnected';
}
