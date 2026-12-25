export type Session = 'signed-in' | 'signed-out' | 'unreachable';
export type LoginResult = 'ok' | 'wrong-password' | 'blocked' | 'unreachable';

export type ItemType = 'ready' | 'todo';

export interface Item {
  id: string;
  text: string;
  qty: string | null;
}

export type Lists = Record<ItemType, Item[]>;
export type Failure = 'signed-out' | 'unreachable';

const failure = (status: number): Failure => (status === 401 ? 'signed-out' : 'unreachable');

export async function listItems(): Promise<Lists | Failure> {
  try {
    const response = await fetch('/api/items');
    return response.ok ? ((await response.json()) as Lists) : failure(response.status);
  } catch {
    return 'unreachable';
  }
}

export async function addItem(item: {
  type: ItemType;
  text: string;
  qty?: string;
  quick?: true;
}): Promise<'ok' | Failure> {
  try {
    const response = await fetch('/api/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    return response.ok ? 'ok' : failure(response.status);
  } catch {
    return 'unreachable';
  }
}

export async function removeItem(id: string): Promise<'ok' | Failure> {
  try {
    const response = await fetch(`/api/items/${id}`, { method: 'DELETE' });
    return response.ok ? 'ok' : failure(response.status);
  } catch {
    return 'unreachable';
  }
}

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
