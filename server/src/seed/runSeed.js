import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { logger } from '../config/logger.js';
import { seedDemoDatabase } from './seedData.js';

async function main() {
  try {
    await connectDatabase();
    const summary = await seedDemoDatabase({ skipIfExists: false });
    console.log('CivicVoice demo seed completed:', summary);
    await disconnectDatabase();
    process.exit(0);
  } catch (err) {
    logger.error('Seed failed', { error: err.message });
    process.exit(1);
  }
}

main();
