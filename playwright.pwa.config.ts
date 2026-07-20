import {defineConfig, devices} from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: 'pwa.spec.ts',
  reporter: 'line',
  use: {
    baseURL: 'http://127.0.0.1:4398',
    serviceWorkers: 'allow',
    trace: 'retain-on-failure',
    ...devices['Desktop Chrome'],
  },
  webServer: {
    command:
      'npm run build && npm run preview -- --host 127.0.0.1 --port 4398 --strictPort',
    url: 'http://127.0.0.1:4398',
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
