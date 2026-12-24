import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from './App.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function stubApi(...statuses: number[]) {
  const fetch = vi.fn();
  for (const status of statuses) fetch.mockResolvedValueOnce({ status, ok: status < 300 });
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

async function submit(password: string) {
  fireEvent.change(await screen.findByLabelText('Team password'), { target: { value: password } });
  fireEvent.click(screen.getByRole('button', { name: 'Enter' }));
}

it('G4: asks for the password when there is no session', async () => {
  stubApi(401);
  render(<App />);
  expect(await screen.findByLabelText('Team password')).toBeDefined();
});

it('G4: skips the password when there is a session', async () => {
  stubApi(200);
  render(<App />);
  expect(await screen.findByText('You are signed in.')).toBeDefined();
  expect(screen.queryByLabelText('Team password')).toBeNull();
});

it('G4: signs in with the right password', async () => {
  const fetch = stubApi(401, 204);
  render(<App />);
  await submit('secret');
  expect(await screen.findByText('You are signed in.')).toBeDefined();
  expect(fetch).toHaveBeenLastCalledWith(
    '/api/auth/login',
    expect.objectContaining({ method: 'POST', body: JSON.stringify({ password: 'secret' }) }),
  );
});

it.each([
  [401, 'Wrong password.'],
  [429, 'Too many attempts. Try again in 15 minutes.'],
  [500, 'Cannot reach the kitchen list. Try again.'],
])('G4: explains a %i on login', async (status, message) => {
  stubApi(401, status);
  render(<App />);
  await submit('secret');
  expect((await screen.findByRole('alert')).textContent).toBe(message);
});

it('offers a retry when the session cannot be checked', async () => {
  stubApi(500, 200);
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'Retry' }));
  expect(await screen.findByText('You are signed in.')).toBeDefined();
});
