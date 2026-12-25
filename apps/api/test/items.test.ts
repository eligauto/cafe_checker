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

const tap = (type: 'ready' | 'todo', text: string) => add({ type, text, quick: true });
const remove = (id: string) =>
  request(app.getHttpServer()).delete(`/api/items/${id}`).set('Cookie', cookie);

it('C4: a quick button does not repeat a pending task, even from another day', async () => {
  setClock('2026-12-24T17:00:00Z');
  const first = await tap('todo', 'Boil eggs');
  expect(first.status).toBe(201);

  setClock('2026-12-26T17:00:00Z');
  const again = await tap('todo', 'Boil eggs');
  expect(again.status).toBe(200);
  expect(again.body.id).toBe(first.body.id);
  expect(texts((await list()).todo)).toEqual(['Boil eggs']);
});

it('C4: a quick button also sees a task typed by hand, whatever its capitals', async () => {
  await add({ type: 'todo', text: 'boil EGGS', qty: '12' });
  await tap('todo', 'Boil eggs');
  expect(texts((await list()).todo)).toEqual(['boil EGGS']);
});

it('C4: a quick button adds a task again once it has been done', async () => {
  await tap('todo', 'Boil eggs');
  await app.get<Database>(DB).execute(sql`update items set done = true, done_at = now()`);
  expect((await tap('todo', 'Boil eggs')).status).toBe(201);
});

it('C4: typing by hand can repeat an item', async () => {
  await tap('todo', 'Boil eggs');
  expect((await add({ type: 'todo', text: 'Boil eggs', qty: '6' })).status).toBe(201);
  expect((await list()).todo).toHaveLength(2);
});

it('C5: a quick button does not repeat what is already ready today, but does the next day', async () => {
  // 23:30 in Copenhagen is still the 24th; 00:30 is already the 25th.
  setClock('2026-12-24T08:00:00Z');
  await tap('ready', 'Tuna');
  setClock('2026-12-24T22:30:00Z');
  expect((await tap('ready', 'Tuna')).status).toBe(200);
  expect((await list()).ready).toHaveLength(1);

  setClock('2026-12-24T23:30:00Z');
  expect((await tap('ready', 'Tuna')).status).toBe(201);
});

it('C6: the same item can be on both lists', async () => {
  expect((await tap('ready', 'Cut tomatoes')).status).toBe(201);
  expect((await tap('todo', 'Cut tomatoes')).status).toBe(201);
  const body = await list();
  expect(texts(body.ready)).toEqual(['Cut tomatoes']);
  expect(texts(body.todo)).toEqual(['Cut tomatoes']);
});

it.each(['ready', 'todo'] as const)(
  'C7: simultaneous taps on a %s button create one item',
  async (type) => {
    const responses = await Promise.all(Array.from({ length: 10 }, () => tap(type, 'Tuna')));
    expect((await list())[type]).toHaveLength(1);
    expect(responses.filter((response) => response.status === 201)).toHaveLength(1);
    expect(new Set(responses.map((response) => response.body.id)).size).toBe(1);
  },
);

it.each([
  ['a non-boolean quick flag', { type: 'todo', text: 'Soup', quick: 'yes' }],
  ['a quantity on a quick button', { type: 'todo', text: 'Soup', qty: '2', quick: true }],
])('rejects %s', async (_, body) => {
  expect((await add(body)).status).toBe(400);
});

it('C8: removes only that item', async () => {
  const soup = await add({ type: 'todo', text: 'Soup' });
  await add({ type: 'todo', text: 'Bread' });
  expect((await remove(soup.body.id)).status).toBe(204);
  expect(texts((await list()).todo)).toEqual(['Bread']);
});

it('C8: removing an item someone else already removed is not an error', async () => {
  const soup = await add({ type: 'todo', text: 'Soup' });
  await remove(soup.body.id);
  expect((await remove(soup.body.id)).status).toBe(204);
  expect((await remove('not-an-id')).status).toBe(400);
});

it('G4: does not remove items without a session', async () => {
  const soup = await add({ type: 'todo', text: 'Soup' });
  const response = await request(app.getHttpServer()).delete(`/api/items/${soup.body.id}`);
  expect(response.status).toBe(401);
  expect((await list()).todo).toHaveLength(1);
});

const tick = (id: string, done: unknown = true) =>
  request(app.getHttpServer()).patch(`/api/items/${id}`).set('Cookie', cookie).send({ done });
const opening = async () =>
  (await request(app.getHttpServer()).get('/api/opening').set('Cookie', cookie)).body;

it('O1: shows the tasks and counts only the ones left', async () => {
  const eggs = await add({ type: 'todo', text: 'Boil eggs' });
  await add({ type: 'todo', text: 'Make tuna' });
  expect((await tick(eggs.body.id)).status).toBe(200);
  const body = await opening();
  expect(texts(body.todo)).toEqual(['Boil eggs', 'Make tuna']);
  expect(body.pending).toBe(1);
});

it('O2: shows what was ready on the latest day that has something ready', async () => {
  setClock('2026-12-22T17:00:00Z');
  await add({ type: 'ready', text: 'Muesli' });
  setClock('2026-12-23T17:00:00Z');
  await add({ type: 'ready', text: 'Tuna' });
  await add({ type: 'ready', text: 'Eggs' });
  // A later closing with only tasks does not hide the last ready list.
  setClock('2026-12-24T17:00:00Z');
  await add({ type: 'todo', text: 'Soup' });

  setClock('2026-12-25T07:00:00Z');
  const body = await opening();
  expect(body.readyDate).toBe('2026-12-23');
  expect(texts(body.ready)).toEqual(['Tuna', 'Eggs']);
});

it('O2: has no ready date when nothing was ever ready', async () => {
  expect(await opening()).toEqual({ todo: [], pending: 0, ready: [], readyDate: null });
});

it('O3: an unticked task stays, with the day it was noted', async () => {
  setClock('2026-12-22T17:00:00Z');
  await add({ type: 'todo', text: 'Soup' });
  setClock('2026-12-27T07:00:00Z');
  const body = await opening();
  expect(body.todo).toMatchObject([{ text: 'Soup', date: '2026-12-22', done: false }]);
  expect(body.pending).toBe(1);
});

it('O4: a ticked task stays until the café day ends', async () => {
  setClock('2026-12-23T17:00:00Z');
  const soup = await add({ type: 'todo', text: 'Soup' });
  setClock('2026-12-24T07:00:00Z');
  const ticked = await tick(soup.body.id);
  expect(ticked.body).toMatchObject({ done: true, doneAt: '2026-12-24T07:00:00.000Z' });

  setClock('2026-12-24T22:59:00Z'); // 23:59 in Copenhagen
  expect((await opening()).todo).toMatchObject([{ text: 'Soup', done: true }]);
  // Ticking again from a phone that was behind keeps the first time.
  expect((await tick(soup.body.id)).body.doneAt).toBe('2026-12-24T07:00:00.000Z');

  setClock('2026-12-24T23:00:00Z'); // 00:00 on the 25th
  expect((await opening()).todo).toEqual([]);
});

it('O4: a task ticked by mistake can be unticked', async () => {
  const soup = await add({ type: 'todo', text: 'Soup' });
  await tick(soup.body.id);
  expect((await tick(soup.body.id, false)).body).toMatchObject({ done: false, doneAt: null });
  expect((await opening()).pending).toBe(1);
});

it('O4: only existing tasks can be ticked', async () => {
  const tuna = await add({ type: 'ready', text: 'Tuna' });
  expect((await tick(tuna.body.id)).status).toBe(404);
  expect((await tick('6f9619ff-8b86-4d01-b42d-00cf4fc964ff')).status).toBe(404);
  expect((await tick('not-an-id')).status).toBe(400);
  expect((await tick(tuna.body.id, 'yes')).status).toBe(400);
});

it('G3: two chefs noting different items at once keep them all', async () => {
  const login = await request(app.getHttpServer())
    .post('/api/auth/login')
    .send({ password: 'test-password' });
  const secondPhone = login.headers['set-cookie']![0]!.split(';')[0]!;
  const fromSecond = (body: object) =>
    request(app.getHttpServer()).post('/api/items').set('Cookie', secondPhone).send(body);
  // The lists already have something in them.
  await tap('todo', 'Make tuna');
  await tap('ready', 'Muesli');

  const responses = await Promise.all([
    tap('todo', 'Boil eggs'),
    fromSecond({ type: 'todo', text: 'Cook chicken', quick: true }),
    add({ type: 'todo', text: 'Soup' }),
    fromSecond({ type: 'todo', text: 'Bread' }),
    tap('ready', 'Tuna'),
    fromSecond({ type: 'ready', text: 'Eggs', quick: true }),
  ]);

  expect(responses.map((response) => response.status)).toEqual(Array(6).fill(201));
  const body = await list();
  expect(texts(body.todo).sort()).toEqual([
    'Boil eggs',
    'Bread',
    'Cook chicken',
    'Make tuna',
    'Soup',
  ]);
  expect(texts(body.ready).sort()).toEqual(['Eggs', 'Muesli', 'Tuna']);
});

it('G4: does not show Opening or tick tasks without a session', async () => {
  const soup = await add({ type: 'todo', text: 'Soup' });
  const server = app.getHttpServer();
  expect((await request(server).get('/api/opening')).status).toBe(401);
  const ticked = await request(server).patch(`/api/items/${soup.body.id}`).send({ done: true });
  expect(ticked.status).toBe(401);
  expect((await opening()).pending).toBe(1);
});

it('G4: does not list or create items without a session', async () => {
  const server = app.getHttpServer();
  expect((await request(server).get('/api/items')).status).toBe(401);
  const created = await request(server).post('/api/items').send({ type: 'todo', text: 'Soup' });
  expect(created.status).toBe(401);
  expect(await list()).toEqual({ ready: [], todo: [] });
});
