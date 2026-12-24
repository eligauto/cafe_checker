import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';
import { DEFAULT_TEST_DATABASE_URL } from './test/global-setup.js';

// SWC emits the decorator metadata that NestJS needs for injection.
export default defineConfig({
  plugins: [swc.vite()],
  test: {
    globalSetup: './test/global-setup.ts',
    // Replaces any DATABASE_URL from the shell, so tests never touch dev data.
    env: { DATABASE_URL: process.env.TEST_DATABASE_URL ?? DEFAULT_TEST_DATABASE_URL },
    // All files share one database.
    fileParallelism: false,
  },
});
