import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from './App.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

interface Item {
  type: 'ready' | 'todo';
  text: string;
  qty?: string;
}

/** A stand-in for the API that keeps items in memory. */
function stubApi({ session = [200], login = 204, saveStatus = 201 } = {}) {
  const items: (Item & { id: string })[] = [];
  const reply = (status: number, body?: unknown) =>
    Promise.resolve({ status, ok: status < 300, json: () => Promise.resolve(body) });
  const fetch = vi.fn((url: string, init?: RequestInit) => {
    if (url === '/api/auth/session') {
      return reply(session.length > 1 ? session.shift()! : session[0]!);
    }
    if (url === '/api/auth/login') return reply(login);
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
  return fetch;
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
