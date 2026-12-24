import 'reflect-metadata';
import { Controller, Delete, Get, Patch, Post, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';

// Stands in for the data endpoints: it declares no protection of its own.
@Controller('probe')
class ProbeController {
  @Get() read() {
    return 'read';
  }
  @Post() create() {
    return 'create';
  }
  @Patch() tick() {
    return 'tick';
  }
  @Delete() remove() {
    return 'remove';
  }
}

const PASSWORD = 'test-password';
let app: INestApplication | undefined;

async function startApp() {
  const module = await Test.createTestingModule({
    imports: [AppModule],
    controllers: [ProbeController],
  }).compile();
  app = module.createNestApplication();
  app.setGlobalPrefix('api');
  await app.init();
}

const server = () => app!.getHttpServer();
const login = (password: unknown) => request(server()).post('/api/auth/login').send({ password });
const sessionCookie = async () => (await login(PASSWORD)).headers['set-cookie']![0]!.split(';')[0]!;
const methods = ['get', 'post', 'patch', 'delete'] as const;

beforeEach(() => vi.stubEnv('APP_PASSWORD', PASSWORD));

async function stopApp() {
  await app?.close();
  app = undefined;
}

afterEach(async () => {
  await stopApp();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe('G4: shared password', () => {
  it('G4: rejects every method without a session', async () => {
    await startApp();
    for (const method of methods) {
      expect((await request(server())[method]('/api/probe')).status).toBe(401);
    }
  });

  it('G4: allows every method after logging in', async () => {
    await startApp();
    const cookie = await sessionCookie();
    for (const method of methods) {
      const response = await request(server())[method]('/api/probe').set('Cookie', cookie);
      expect(response.status).toBeLessThan(300);
    }
  });

  it('G4: rejects a wrong, missing or non-text password', async () => {
    await startApp();
    for (const password of ['nope', '', undefined, 123, [PASSWORD]]) {
      const response = await login(password);
      expect(response.status).toBe(401);
      expect(response.headers['set-cookie']).toBeUndefined();
    }
  });

  it('G4: sends a long-lived cookie the page cannot read', async () => {
    await startApp();
    const cookie = (await login(PASSWORD)).headers['set-cookie']![0]!;
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');
    expect(cookie).toContain(`Max-Age=${90 * 24 * 60 * 60}`);
    expect(cookie).not.toContain(PASSWORD);
  });

  it('G4: rejects a forged or expired session', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-01-01T10:00:00Z'));
    await startApp();
    const cookie = await sessionCookie();
    const probe = (value: string) => request(server()).get('/api/probe').set('Cookie', value);

    const forged = cookie.replace(/=(\d+)\./, (_, expiry) => `=${Number(expiry) + 1}.`);
    expect((await probe(forged)).status).toBe(401);

    vi.setSystemTime(new Date('2026-04-02T10:00:00Z'));
    expect((await probe(cookie)).status).toBe(401);
  });

  it('G4: changing the password closes existing sessions', async () => {
    await startApp();
    const cookie = await sessionCookie();
    await stopApp();

    vi.stubEnv('APP_PASSWORD', 'another-password');
    await startApp();
    expect((await request(server()).get('/api/probe').set('Cookie', cookie)).status).toBe(401);
  });

  it('G4: blocks login after 10 failures, for 15 minutes', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-01-01T10:00:00Z'));
    await startApp();
    for (let attempt = 0; attempt < 10; attempt++) await login('nope');
    expect((await login(PASSWORD)).status).toBe(429);

    vi.setSystemTime(new Date('2026-01-01T10:15:01Z'));
    expect((await login(PASSWORD)).status).toBe(204);
  });

  it('G4: the API does not start without a password', async () => {
    vi.stubEnv('APP_PASSWORD', '');
    await expect(startApp()).rejects.toThrow('APP_PASSWORD');
  });

  it('reports the current user only with a session', async () => {
    await startApp();
    expect((await request(server()).get('/api/auth/session')).status).toBe(401);
    const response = await request(server())
      .get('/api/auth/session')
      .set('Cookie', await sessionCookie());
    expect(response.body).toEqual({ user: { id: null, role: null } });
  });
});
