import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './screenshots',
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { ...devices['Desktop Chrome'], baseURL: process.env.BASE_URL ?? 'http://localhost:5175' },
});
