import {defineConfig, devices} from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testIgnore: ['pwa.spec.ts', 'api.spec.ts', 'ux-audit.spec.ts'],
  fullyParallel: false,
  retries: 0,
  reporter: 'line',
  use: {
    baseURL: 'http://127.0.0.1:4397',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {...devices['Desktop Chrome']},
    },
  ],
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4397 --strictPort',
    url: 'http://127.0.0.1:4397',
    reuseExistingServer: false,
  },
});
