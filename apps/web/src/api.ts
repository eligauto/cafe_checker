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

async function getJson<T>(url: string): Promise<T | Failure> {
  try {
    const response = await fetch(url);
    return response.ok ? ((await response.json()) as T) : failure(response.status);
  } catch {
    return 'unreachable';
  }
}

export const listItems = () => getJson<Lists>('/api/items');

export interface Task extends Item {
  date: string;
  done: boolean;
}

export interface OpeningData {
  todo: Task[];
  pending: number;
  ready: Item[];
  readyDate: string | null;
}

export const getOpening = () => getJson<OpeningData>('/api/opening');

export type Screen = 'opening' | 'closing';

export const getHome = () => getJson<{ screen: Screen }>('/api/home');

export async function setDone(id: string, done: boolean): Promise<'ok' | Failure> {
  try {
    const response = await fetch(`/api/items/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ done }),
    });
    return response.ok ? 'ok' : failure(response.status);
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
