import { defineConfig } from '@playwright/test';
const baseURL = 'http://127.0.0.1:4173/Infinite_Calculator/';
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.mjs',
  workers: 3,
  use: { baseURL, locale: 'ru-RU', viewport: { width: 1366, height: 768 }, screenshot: 'only-on-failure' },
  projects: ['chromium', 'firefox', 'webkit'].map((browserName) => ({
    name: browserName,
    use: { browserName },
  })),
  webServer: { command: 'node scripts/serve.mjs', env: { PORT: '4173', HOST: '127.0.0.1' }, url: baseURL },
});
