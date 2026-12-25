import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['**/dist*/**', '**/coverage/**', '.e2e-web/**', 'test-results/**']),
  js.configs.recommended,
  tseslint.configs.recommended,
  { files: ['apps/api/**'], languageOptions: { globals: globals.node } },
  { files: ['apps/web/**'], languageOptions: { globals: globals.browser } },
);
