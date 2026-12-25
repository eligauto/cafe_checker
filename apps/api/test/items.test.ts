import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { DB, type Database } from '../src/db/database.module.js';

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

beforeEach(async () => {
  await app.get<Database>(DB).execute(sql`truncate table items`);
});

afterEach(() => vi.useRealTimers());

afterAll(async () => {
  await app?.close();
  vi.unstubAllEnvs();
});

const add = (body: object) =>
  request(app.getHttpServer()).post('/api/items').set('Cookie', cookie).send(body);
const list = async () =>
  (await request(app.getHttpServer()).get('/api/items').set('Cookie', cookie)).body;
const texts = (items: { text: string }[]) => items.map((item) => item.text);

/** Fakes only the clock. The session cookie expires later than any date used here. */
function setClock(iso: string) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(iso));
}

it('C1: keeps the ready and to-do lists apart', async () => {
  await add({ type: 'ready', text: 'Tuna' });
  await add({ type: 'todo', text: 'Boil eggs' });
  const body = await list();
  expect(texts(body.ready)).toEqual(['Tuna']);
  expect(texts(body.todo)).toEqual(['Boil eggs']);
});

it('C3: saves free text with an optional quantity, trimmed', async () => {
  const created = await add({ type: 'ready', text: '  Pancake dough ', qty: ' 4½ ' });
  expect(created.status).toBe(201);
  expect(created.body).toMatchObject({
    text: 'Pancake dough',
    qty: '4½',
    done: false,
    createdBy: null,
  });
  expect((await add({ type: 'todo', text: 'Soup', qty: '  ' })).body.qty).toBeNull();
  expect((await add({ type: 'todo', text: 'Bread' })).body.qty).toBeNull();
});

it.each([
  ['empty text', { type: 'todo', text: '' }],
  ['blank text', { type: 'todo', text: '   ' }],
  ['no text', { type: 'todo' }],
  ['non-text text', { type: 'todo', text: 5 }],
  ['too long text', { type: 'todo', text: 'a'.repeat(201) }],
  ['too long quantity', { type: 'todo', text: 'Soup', qty: '1'.repeat(21) }],
  ['non-text quantity', { type: 'todo', text: 'Soup', qty: 2 }],
  ['unknown list', { type: 'other', text: 'Soup' }],
])('C3: rejects %s', async (_, body) => {
  expect((await add(body)).status).toBe(400);
  expect(await list()).toEqual({ ready: [], todo: [] });
});

it('lists what is ready today, and every pending task from any day', async () => {
  setClock('2026-12-24T17:00:00Z');
  await add({ type: 'ready', text: 'Tuna' });
  await add({ type: 'todo', text: 'Boil eggs' });

  setClock('2026-12-25T17:00:00Z');
  await add({ type: 'ready', text: 'Eggs' });
  const body = await list();
  expect(texts(body.ready)).toEqual(['Eggs']);
  expect(texts(body.todo)).toEqual(['Boil eggs']);
});

it.each([
  ['winter', '2026-12-24T23:30:00Z', '2026-12-25'],
  ['summer', '2026-06-30T22:30:00Z', '2026-07-01'],
  ['just before midnight', '2026-12-24T22:59:00Z', '2026-12-24'],
])('G6: dates an item by the café clock (%s)', async (_, now, date) => {
  setClock(now);
  expect((await add({ type: 'todo', text: 'Soup' })).body.date).toBe(date);
});

it('G4: does not list or create items without a session', async () => {
  const server = app.getHttpServer();
  expect((await request(server).get('/api/items')).status).toBe(401);
  const created = await request(server).post('/api/items').send({ type: 'todo', text: 'Soup' });
  expect(created.status).toBe(401);
  expect(await list()).toEqual({ ready: [], todo: [] });
});
