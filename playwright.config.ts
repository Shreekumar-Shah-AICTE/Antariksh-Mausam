/**
 * End-to-end checks in a real browser. Against the built app (`vite preview`, recorded data) by default,
 * or against a deployment with BASE_URL=https://… (live data, real headers and CSP).
 */
import { defineConfig, devices } from '@playwright/test';

const deployed = process.env['BASE_URL'];
const executablePath = process.env['CHROMIUM_PATH'];

export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  retries: process.env['CI'] === undefined ? 0 : 1,
  reporter: [['list']],
  use: {
    baseURL: deployed ?? 'http://localhost:4173',
    trace: 'retain-on-failure',
    ...(executablePath === undefined ? {} : { launchOptions: { executablePath } }),
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  ...(deployed === undefined ? { webServer: { command: 'npm run preview', port: 4173, reuseExistingServer: true } } : {}),
});
