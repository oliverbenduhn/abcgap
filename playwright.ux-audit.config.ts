import {defineConfig, devices} from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: /ux-audit\.spec\.ts/,
  fullyParallel: false,
  retries: 0,
  reporter: 'line',
  use: {
    baseURL: 'http://127.0.0.1:4397',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'mobile-pixel7',
      use: {
        ...devices['Pixel 7'],
        viewport: {width: 412, height: 915},
      },
    },
    {
      name: 'mobile-iphone14',
      use: {
        ...devices['iPhone 14'],
      },
    },
    {
      name: 'desktop-chrome',
      use: {...devices['Desktop Chrome']},
    },
  ],
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4397 --strictPort',
    url: 'http://127.0.0.1:4397',
    reuseExistingServer: false,
  },
});