import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// SWC emits the decorator metadata that NestJS needs for injection.
export default defineConfig({
  plugins: [swc.vite()],
});
