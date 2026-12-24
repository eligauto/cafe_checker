import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { App } from './App.js';

afterEach(cleanup);

it('shows the app name', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Café Kitchen' })).toBeDefined();
});
