import { useCallback, useEffect, useRef, useState } from 'react';
import type { Failure } from './api.js';

/** Loads a screen's data and keeps track of what went wrong. */
export function useKitchenData<T extends object>(
  fetcher: () => Promise<T | Failure>,
  onSignedOut: () => void,
) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string>();
  const latestLoad = useRef(0);

  const load = useCallback(async () => {
    const request = ++latestLoad.current;
    const result = await fetcher();
    // A slower, older answer must not undo a newer change on screen.
    if (request !== latestLoad.current) return;
    if (result === 'signed-out') onSignedOut();
    else if (result === 'unreachable') setError('Cannot reach the kitchen list.');
    else setData(result);
  }, [fetcher, onSignedOut]);

  useEffect(() => {
    void load();
  }, [load]);

  /** Shows a change at once, before the API confirms it. */
  const update = useCallback((change: (data: T) => T) => {
    latestLoad.current++;
    setData((current) => current && change(current));
  }, []);

  return { data, error, setError, load, update };
}
