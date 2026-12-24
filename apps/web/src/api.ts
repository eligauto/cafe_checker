export type Session = 'signed-in' | 'signed-out' | 'unreachable';
export type LoginResult = 'ok' | 'wrong-password' | 'blocked' | 'unreachable';

export async function getSession(): Promise<Session> {
  try {
    const response = await fetch('/api/auth/session');
    if (response.ok) return 'signed-in';
    return response.status === 401 ? 'signed-out' : 'unreachable';
  } catch {
    return 'unreachable';
  }
}

export async function login(password: string): Promise<LoginResult> {
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (response.ok) return 'ok';
    if (response.status === 401) return 'wrong-password';
    return response.status === 429 ? 'blocked' : 'unreachable';
  } catch {
    return 'unreachable';
  }
}
