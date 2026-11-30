import { defineConfig } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

export default defineConfig({
  testDir: './e2e',
  reporter: 'list',
  timeout: 60000,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  use: {
    baseURL: 'http://localhost:5173',
    channel: 'chrome',
    headless: true,
    trace: 'on-first-retry',
  },
  webServer: [
    {
      command: 'node src/index.js',
      cwd: path.join(rootDir, 'server'),
      url: 'http://localhost:5000/health',
      reuseExistingServer: true,
      timeout: 60000,
      env: {
        NODE_ENV: 'development',
        PORT: '5000',
        USE_MEMORY_DB: 'true',
        AUTO_SEED_MEMORY_DB: 'true',
        CLIENT_ORIGIN: 'http://localhost:5173',
        JWT_SECRET: 'e2e-test-secret-key-2026',
        COOKIE_SECRET: 'e2e-cookie-secret-2026',
        CSRF_ENABLED: 'true',
      },
    },
    {
      command: 'npm run dev -- --port 5173',
      cwd: path.join(rootDir, 'client'),
      url: 'http://localhost:5173',
      reuseExistingServer: true,
      timeout: 30000,
    },
  ],
});
