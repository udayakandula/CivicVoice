import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

let mongod;

export async function setupTestDb() {
  process.env.NODE_ENV = 'test';
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);
  return uri;
}

export async function clearTestDb() {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

export async function teardownTestDb() {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
  }
}

export function extractCookiesAndCsrf(res) {
  const setCookies = res.headers['set-cookie'] || [];
  let csrf = '';
  const cookieHeader = setCookies
    .map((raw) => {
      const part = raw.split(';')[0];
      if (part.startsWith('cv_csrf=')) {
        csrf = part.replace('cv_csrf=', '');
      }
      return part;
    })
    .join('; ');
  return { cookieHeader, csrf };
}
