import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from './App.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

interface Item {
  type: 'ready' | 'todo';
  text: string;
  qty?: string;
}

/** A stand-in for the API that keeps items in memory. */
function stubApi({ session = [200], login = 204, saveStatus = 201, home = 'closing' } = {}) {
  const items: (Item & { id: string })[] = [];
  const reply = (status: number, body?: unknown) =>
    Promise.resolve({ status, ok: status < 300, json: () => Promise.resolve(body) });
  const done = new Set<string>();
  const fetch = vi.fn((url: string, init?: RequestInit) => {
    if (url === '/api/auth/session') {
      return reply(session.length > 1 ? session.shift()! : session[0]!);
    }
    if (url === '/api/auth/login') return reply(login);
    if (url === '/api/home') return reply(200, { screen: home });
    if (url === '/api/opening') {
      const todo = items
        .filter((item) => item.type === 'todo')
        .map((item) => ({ ...item, date: '2026-12-22', done: done.has(item.id) }));
      const ready = items.filter((item) => item.type === 'ready');
      return reply(200, {
        todo,
        pending: todo.filter((item) => !item.done).length,
        ready,
        readyDate: ready.length ? '2026-12-23' : null,
      });
    }
    if (init?.method === 'PATCH') {
      const id = url.split('/').pop()!;
      if (saveStatus < 300) {
        if (JSON.parse(String(init.body)).done) done.add(id);
        else done.delete(id);
      }
      return reply(saveStatus);
    }
    if (init?.method === 'DELETE') {
      if (saveStatus < 300) {
        const index = items.findIndex((item) => url === `/api/items/${item.id}`);
        if (index >= 0) items.splice(index, 1);
      }
      return reply(saveStatus);
    }
    if (init?.method === 'POST') {
      if (saveStatus < 300) {
        items.push({ id: String(items.length), ...JSON.parse(String(init.body)) });
      }
      return reply(saveStatus);
    }
    return reply(200, {
      ready: items.filter((item) => item.type === 'ready'),
      todo: items.filter((item) => item.type === 'todo'),
    });
  });
  vi.stubGlobal('fetch', fetch);
  /** `items` and `done` are the shared list: change them to act as another phone. */
  return Object.assign(fetch, { items, done });
}

async function submitPassword(password: string) {
  fireEvent.change(await screen.findByLabelText('Team password'), { target: { value: password } });
  fireEvent.click(screen.getByRole('button', { name: 'Enter' }));
}

const section = async (name: string) => within(await screen.findByRole('region', { name }));
const addedItems = (list: Awaited<ReturnType<typeof section>>) =>
  list.queryAllByRole('listitem').map((item) => item.querySelector('span')!.textContent);
const sentBodies = (fetch: ReturnType<typeof stubApi>) =>
  fetch.mock.calls
    .filter(([url, init]) => url === '/api/items' && init?.method === 'POST')
    .map(([, init]) => JSON.parse(String(init!.body)));

it('G4: asks for the password when there is no session', async () => {
  stubApi({ session: [401] });
  render(<App />);
  expect(await screen.findByLabelText('Team password')).toBeDefined();
});

it('G4: skips the password when there is a session', async () => {
  stubApi();
  render(<App />);
  expect(await screen.findByRole('region', { name: 'What is ready' })).toBeDefined();
  expect(screen.queryByLabelText('Team password')).toBeNull();
});

it('G4: signs in with the right password', async () => {
  const fetch = stubApi({ session: [401] });
  render(<App />);
  await submitPassword('secret');
  expect(await screen.findByRole('region', { name: 'What is ready' })).toBeDefined();
  expect(fetch).toHaveBeenCalledWith(
    '/api/auth/login',
    expect.objectContaining({ method: 'POST', body: JSON.stringify({ password: 'secret' }) }),
  );
});

it.each([
  [401, 'Wrong password.'],
  [429, 'Too many attempts. Try again in 15 minutes.'],
  [500, 'Cannot reach the kitchen list. Try again.'],
])('G4: explains a %i on login', async (login, message) => {
  stubApi({ session: [401], login });
  render(<App />);
  await submitPassword('secret');
  expect((await screen.findByRole('alert')).textContent).toBe(message);
});

it('offers a retry when the session cannot be checked', async () => {
  stubApi({ session: [500, 200] });
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'Retry' }));
  expect(await screen.findByRole('region', { name: 'What is ready' })).toBeDefined();
});

it('C1: shows the two lists', async () => {
  stubApi();
  render(<App />);
  expect(await screen.findByRole('heading', { name: 'What is ready' })).toBeDefined();
  expect(screen.getByRole('heading', { name: 'Left to do tomorrow' })).toBeDefined();
});

it.each([
  [
    'What is ready',
    'Pancake dough, Pancake of the day, Cut tomatoes, Tuna, Eggs, Cracked eggs, Chicken, Muesli, B. beans',
  ],
  [
    'Left to do tomorrow',
    'Boil eggs, Cook chicken, Make muesli, Make pancake dough, Make tuna, Cut tomatoes',
  ],
])('C2: %s has its quick buttons, and each adds its item', async (name, buttons) => {
  stubApi();
  render(<App />);
  const list = await section(name);
  const labels = buttons.split(', ');
  const quick = within(list.getByRole('group', { name: 'Quick add' })).getAllByRole('button');
  expect(quick.map((button) => button.textContent)).toEqual(labels);

  for (const label of labels) {
    fireEvent.click(list.getByRole('button', { name: label }));
    await vi.waitFor(() => expect(addedItems(list)).toContain(label));
  }
});

it('C3: adds free text with a quantity and clears the form', async () => {
  stubApi();
  render(<App />);
  const list = await section('What is ready');
  const text = list.getByLabelText<HTMLInputElement>('Something else');
  const qty = list.getByLabelText<HTMLInputElement>('Quantity (optional)');
  fireEvent.change(text, { target: { value: 'Soup' } });
  fireEvent.change(qty, { target: { value: '4½' } });
  fireEvent.click(list.getByRole('button', { name: 'Add' }));

  await vi.waitFor(() => expect(addedItems(list)).toEqual(['Soup (4½)']));
  expect(text.value).toBe('');
  expect(qty.value).toBe('');
});

it('C3: does not send blank text', async () => {
  const fetch = stubApi();
  render(<App />);
  const list = await section('What is ready');
  fireEvent.change(list.getByLabelText('Something else'), { target: { value: '   ' } });
  fireEvent.click(list.getByRole('button', { name: 'Add' }));
  expect(fetch).not.toHaveBeenCalledWith(
    '/api/items',
    expect.objectContaining({ method: 'POST' }),
  );
});

it('keeps what was typed and says so when saving fails', async () => {
  stubApi({ saveStatus: 500 });
  render(<App />);
  const list = await section('What is ready');
  const text = list.getByLabelText<HTMLInputElement>('Something else');
  fireEvent.change(text, { target: { value: 'Soup' } });
  fireEvent.click(list.getByRole('button', { name: 'Add' }));

  expect((await screen.findByRole('alert')).textContent).toBe('Could not save. Try again.');
  expect(text.value).toBe('Soup');
});

it('C4: tells the API which items come from a quick button', async () => {
  const fetch = stubApi();
  render(<App />);
  const list = await section('What is ready');
  fireEvent.click(list.getByRole('button', { name: 'Tuna' }));
  await vi.waitFor(() => expect(addedItems(list)).toEqual(['Tuna']));
  fireEvent.change(list.getByLabelText('Something else'), { target: { value: 'Soup' } });
  fireEvent.click(list.getByRole('button', { name: 'Add' }));
  await vi.waitFor(() => expect(addedItems(list)).toEqual(['Tuna', 'Soup']));

  expect(sentBodies(fetch)).toEqual([
    { type: 'ready', text: 'Tuna', quick: true },
    { type: 'ready', text: 'Soup' },
  ]);
});

it('C8: "remove" takes the item away at once, without asking', async () => {
  const fetch = stubApi();
  const confirm = vi.fn();
  vi.stubGlobal('confirm', confirm);
  render(<App />);
  const list = await section('Left to do tomorrow');
  fireEvent.click(list.getByRole('button', { name: 'Boil eggs' }));
  const remove = await list.findByRole('button', { name: 'Remove Boil eggs' });
  expect(remove.textContent).toBe('remove');

  fireEvent.click(remove);
  // Gone before the API has answered.
  expect(addedItems(list)).toEqual([]);
  expect(confirm).not.toHaveBeenCalled();
  expect(fetch).toHaveBeenCalledWith('/api/items/0', { method: 'DELETE' });
});

it('C8: brings the item back and says so when removing fails', async () => {
  const fetch = stubApi();
  render(<App />);
  const list = await section('What is ready');
  fireEvent.click(list.getByRole('button', { name: 'Tuna' }));
  const remove = await list.findByRole('button', { name: 'Remove Tuna' });

  fetch.mockImplementationOnce(() => Promise.reject(new Error('offline')));
  fireEvent.click(remove);
  expect((await screen.findByRole('alert')).textContent).toBe('Could not remove. Try again.');
  await vi.waitFor(() => expect(addedItems(list)).toEqual(['Tuna']));
});

it('G4: asks for the password again when the session has ended', async () => {
  stubApi({ saveStatus: 401 });
  render(<App />);
  const list = await section('What is ready');
  fireEvent.click(list.getByRole('button', { name: 'Tuna' }));
  expect(await screen.findByLabelText('Team password')).toBeDefined();
});

/** Notes items on Closing, then moves to Opening. */
async function openingWith(ready: string[], todo: string[]) {
  render(<App />);
  for (const [name, labels] of [
    ['What is ready', ready],
    ['Left to do tomorrow', todo],
  ] as const) {
    const list = await section(name);
    for (const label of labels) {
      fireEvent.click(list.getByRole('button', { name: label }));
      await vi.waitFor(() => expect(addedItems(list)).toContain(label));
    }
  }
  fireEvent.click(screen.getByRole('button', { name: 'Opening' }));
}

it('O1: shows the tasks and how many are left', async () => {
  stubApi();
  await openingWith([], ['Boil eggs', 'Make tuna']);
  expect(await screen.findByText('2 left to do')).toBeDefined();
  expect(screen.getAllByRole('checkbox')).toHaveLength(2);
});

it('O2: shows what was ready, with its date', async () => {
  stubApi();
  await openingWith(['Tuna'], []);
  const ready = await section('Ready on 23 Dec');
  expect(ready.getByRole('listitem').textContent).toBe('Tuna');
});

it('O3: shows the day each task was noted', async () => {
  stubApi();
  await openingWith([], ['Boil eggs']);
  expect(await screen.findByText('Noted 22 Dec')).toBeDefined();
});

it('O4: ticking a task crosses it out and lowers the count', async () => {
  const fetch = stubApi();
  await openingWith([], ['Boil eggs']);
  const box = await screen.findByRole<HTMLInputElement>('checkbox', { name: /Boil eggs/ });
  fireEvent.click(box);

  expect(box.checked).toBe(true);
  expect(box.closest('li')!.className).toBe('done');
  expect(screen.getByText('All done.')).toBeDefined();
  expect(fetch).toHaveBeenCalledWith(
    '/api/items/0',
    expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ done: true }) }),
  );
});

it('O4: unticks the task and says so when saving fails', async () => {
  const fetch = stubApi();
  await openingWith([], ['Boil eggs']);
  const box = await screen.findByRole<HTMLInputElement>('checkbox', { name: /Boil eggs/ });

  fetch.mockImplementationOnce(() => Promise.reject(new Error('offline')));
  fireEvent.click(box);
  expect((await screen.findByRole('alert')).textContent).toBe('Could not save. Try again.');
  await vi.waitFor(() => expect(box.checked).toBe(false));
});

it.each([
  ['opening', 'To do today'],
  ['closing', 'What is ready'],
])('G1: starts on the screen the café clock says (%s)', async (home, heading) => {
  stubApi({ home });
  render(<App />);
  expect(await screen.findByRole('heading', { name: heading })).toBeDefined();
});

const nextRefresh = () => act(() => vi.advanceTimersByTimeAsync(5000));

it('G2: shows what another phone adds and removes, without reloading', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const api = stubApi();
  render(<App />);
  const list = await section('What is ready');
  fireEvent.change(list.getByLabelText('Something else'), { target: { value: 'half typed' } });

  api.items.push({ id: 'other', type: 'ready', text: 'Soup' });
  await nextRefresh();
  expect(addedItems(list)).toEqual(['Soup']);
  // Refreshing leaves alone what this chef is writing.
  expect(list.getByLabelText<HTMLInputElement>('Something else').value).toBe('half typed');

  api.items.length = 0;
  await nextRefresh();
  expect(addedItems(list)).toEqual([]);
});

it('G2: shows on Opening what another phone ticks', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const api = stubApi({ home: 'opening' });
  api.items.push({ id: 'a', type: 'todo', text: 'Boil eggs' });
  render(<App />);
  const box = await screen.findByRole<HTMLInputElement>('checkbox', { name: /Boil eggs/ });

  api.done.add('a');
  await nextRefresh();
  expect(box.checked).toBe(true);
});

it('G2: a refresh does not undo a tick that is still being saved', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const api = stubApi({ home: 'opening' });
  api.items.push({ id: 'a', type: 'todo', text: 'Boil eggs' });
  render(<App />);
  const box = await screen.findByRole<HTMLInputElement>('checkbox', { name: /Boil eggs/ });

  api.mockImplementationOnce(() => new Promise(() => {})); // the save never answers
  fireEvent.click(box);
  await nextRefresh();
  expect(box.checked).toBe(true);
});

it('G2: says when the list cannot be refreshed, until it can again', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const api = stubApi();
  render(<App />);
  const list = await section('What is ready');

  api.mockImplementationOnce(() => Promise.reject(new Error('offline')));
  await nextRefresh();
  expect(screen.getByRole('alert').textContent).toBe('Cannot reach the kitchen list.');
  expect(list.getByRole('button', { name: 'Tuna' })).toBeDefined();

  await nextRefresh();
  expect(screen.queryByRole('alert')).toBeNull();
});

it('G2: refreshes at once when the phone is picked up again', async () => {
  const api = stubApi();
  render(<App />);
  const list = await section('What is ready');
  const hidden = vi.spyOn(document, 'hidden', 'get');

  api.items.push({ id: 'other', type: 'ready', text: 'Soup' });
  hidden.mockReturnValue(false);
  fireEvent(document, new Event('visibilitychange'));
  await vi.waitFor(() => expect(addedItems(list)).toEqual(['Soup']));
  hidden.mockRestore();
});
