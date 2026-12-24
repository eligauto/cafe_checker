import { useState, type FormEvent } from 'react';
import { login, type LoginResult } from './api.js';

const errors: Record<Exclude<LoginResult, 'ok'>, string> = {
  'wrong-password': 'Wrong password.',
  blocked: 'Too many attempts. Try again in 15 minutes.',
  unreachable: 'Cannot reach the kitchen list. Try again.',
};

export function LoginForm({ onSignedIn }: { onSignedIn: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSending(true);
    setError(undefined);
    const result = await login(password);
    setSending(false);
    if (result === 'ok') onSignedIn();
    else setError(errors[result]);
  }

  return (
    <form onSubmit={submit}>
      <label htmlFor="password">Team password</label>
      <input
        id="password"
        type="password"
        autoComplete="current-password"
        required
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <button type="submit" disabled={sending}>
        Enter
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
