import { defineConfig } from '@playwright/test';

// Own ports, database and build folders, so a running `pnpm dev` is not disturbed.
const API_URL = 'http://localhost:3100';
const WEB_URL = 'http://localhost:5273';
const DATABASE_URL = 'postgres://cafe:cafe@localhost:5432/cafe_e2e_test';

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  use: {
    baseURL: WEB_URL,
    // The installed Chrome, so there is no browser to download.
    channel: 'chrome',
    viewport: { width: 375, height: 667 },
    isMobile: true,
    hasTouch: true,
  },
  webServer: [
    {
      cwd: 'apps/api',
      command:
        'node test/prepare-e2e.ts && pnpm exec tsc -p tsconfig.build.json --outDir dist-e2e && node dist-e2e/main.js',
      url: `${API_URL}/api/health`,
      env: {
        APP_PASSWORD: 'e2e-password',
        PORT: '3100',
        DATABASE_URL,
        TEST_DATABASE_URL: DATABASE_URL,
      },
    },
    {
      cwd: 'apps/web',
      command:
        'pnpm exec vite build --outDir ../../.e2e-web --emptyOutDir && pnpm exec vite preview --outDir ../../.e2e-web --port 5273 --strictPort',
      url: WEB_URL,
      env: { API_URL },
    },
  ],
});
