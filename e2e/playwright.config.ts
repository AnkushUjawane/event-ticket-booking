import { defineConfig, devices } from '@playwright/test';

const DATABASE_URL = 'postgresql://ticket:ticket@localhost:5432/ticket_e2e';
const baseEnv = process.env as Record<string, string>;

export default defineConfig({
  testDir: './tests',
  globalSetup: './globalSetup.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:5174', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'npm run dev',
      cwd: '../backend',
      url: 'http://localhost:4100/api/health',
      env: { ...baseEnv, DATABASE_URL, JWT_SECRET: 'e2e-secret', PORT: '4100' },
      reuseExistingServer: false,
      timeout: 180000,
    },
    {
      command: 'npx vite --port 5174 --strictPort',
      cwd: '../frontend',
      url: 'http://localhost:5174',
      env: { ...baseEnv, VITE_API_TARGET: 'http://localhost:4100' },
      reuseExistingServer: false,
      timeout: 180000,
    },
  ],
});
