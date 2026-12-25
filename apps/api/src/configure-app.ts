import { existsSync } from 'node:fs';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { config } from './config.js';

export function configureApp(app: NestExpressApplication) {
  app.setGlobalPrefix('api');
  app.enableShutdownHooks();
  // In production the API also serves the built web app, on the same address.
  // In development there is no build, and Vite serves it.
  if (existsSync(config.webDir)) app.useStaticAssets(config.webDir);
}
