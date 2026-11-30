import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { assertProductionSecrets, env } from './config/env.js';
import { logger } from './config/logger.js';
import { seedDemoDatabase } from './seed/seedData.js';

async function startServer() {
  assertProductionSecrets();
  await connectDatabase();

  if ((env.useMemoryDb && env.autoSeedMemoryDb) || env.autoSeedDemo) {
    await seedDemoDatabase({ skipIfExists: true });
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    logger.info(`CivicVoice backend listening on http://localhost:${env.port}`);
  });

  const shutdown = async () => {
    logger.info('Shutting down CivicVoice server');
    server.closeAllConnections?.();
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 2000).unref();
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  process.on('SIGBREAK', shutdown);
}

startServer().catch((err) => {
  logger.error('Failed to start CivicVoice backend', { error: err.message });
  process.exit(1);
});
