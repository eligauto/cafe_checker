import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';

let app: INestApplication;
let cookie: string;

beforeAll(async () => {
  vi.stubEnv('APP_PASSWORD', 'test-password');
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = module.createNestApplication();
  app.setGlobalPrefix('api');
  await app.init();
  const login = await request(app.getHttpServer())
    .post('/api/auth/login')
    .send({ password: 'test-password' });
  cookie = login.headers['set-cookie']![0]!.split(';')[0]!;
});

afterEach(() => vi.useRealTimers());

afterAll(async () => {
  await app?.close();
  vi.unstubAllEnvs();
});

// Copenhagen is UTC+1 in winter and UTC+2 in summer.
it.each([
  ['13:59 in winter', '2026-12-28T12:59:59Z', 'opening'],
  ['14:00 in winter', '2026-12-28T13:00:00Z', 'closing'],
  ['13:59 in summer', '2026-06-30T11:59:59Z', 'opening'],
  ['14:00 in summer', '2026-06-30T12:00:00Z', 'closing'],
  ['just after midnight', '2026-12-27T23:05:00Z', 'opening'],
])('G1: %s (%s) starts on %s', async (_, now, screen) => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(now));
  const response = await request(app.getHttpServer()).get('/api/home').set('Cookie', cookie);
  expect(response.body).toEqual({ screen });
});

it('G4: does not answer without a session', async () => {
  expect((await request(app.getHttpServer()).get('/api/home')).status).toBe(401);
});
