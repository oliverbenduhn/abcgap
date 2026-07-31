// Playwright-Config für Backend-Kontrakttests.
// Startet Vite-Dev-Server (Frontend) + FastAPI-Testserver parallel auf 2628.
// Reset der sqlite-DB erfolgt pro Test in beforeEach.
import {defineConfig, devices} from '@playwright/test';
import path from 'node:path';

const repoRoot = process.cwd();
const backendDir = path.join(repoRoot, 'backend');
const venvPython = path.join(backendDir, '.venv', 'bin', 'python');

export default defineConfig({
  testDir: './tests',
  testMatch: 'api.spec.ts',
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
  webServer: [
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 4397 --strictPort',
      url: 'http://127.0.0.1:4397',
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: [
        venvPython,
        '-m',
        'uvicorn',
        'app:app',
        '--host',
        '127.0.0.1',
        '--port',
        '2628',
        '--app-dir',
        backendDir,
      ].join(' '),
      env: {
        ABCGAP_DB_PATH: path.join(backendDir, 'state', 'scores.test.db'),
      },
      url: 'http://127.0.0.1:2628/api/leaderboard/alphabetical',
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
