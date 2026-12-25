import 'reflect-metadata';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';

let app: NestExpressApplication;
let webDir: string;

beforeEach(() => {
  webDir = mkdtempSync(join(tmpdir(), 'cafe-web-'));
  writeFileSync(join(webDir, 'index.html'), '<title>Café Kitchen</title>');
  vi.stubEnv('APP_PASSWORD', 'test-password');
  vi.stubEnv('WEB_DIR', webDir);
});

afterEach(async () => {
  await app?.close();
  vi.unstubAllEnvs();
  rmSync(webDir, { recursive: true });
});

async function startApp() {
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = module.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
}

const login = (password: string, realIp: string) =>
  request(app.getHttpServer())
    .post('/api/auth/login')
    .set('X-Real-IP', realIp)
    .send({ password });

it('serves the web app without a session, and still protects the data', async () => {
  await startApp();
  const page = await request(app.getHttpServer()).get('/');
  expect(page.status).toBe(200);
  expect(page.text).toContain('Café Kitchen');
  expect((await request(app.getHttpServer()).get('/api/items')).status).toBe(401);
});

it('behind a proxy, blocks only the phone that keeps failing', async () => {
  vi.stubEnv('CLIENT_IP_HEADER', 'x-real-ip');
  await startApp();
  for (let attempt = 0; attempt < 10; attempt++) await login('nope', '203.0.113.1');
  expect((await login('test-password', '203.0.113.1')).status).toBe(429);
  expect((await login('test-password', '203.0.113.2')).status).toBe(204);
});

it('without a proxy, a made-up address does not get around the block', async () => {
  await startApp();
  for (let attempt = 0; attempt < 10; attempt++) await login('nope', `203.0.113.${attempt}`);
  expect((await login('test-password', '203.0.113.99')).status).toBe(429);
});
