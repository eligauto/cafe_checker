import { useCallback, useEffect, useRef, useState } from 'react';
import type { Failure } from './api.js';

const REFRESH_MS = 5000;

/** A screen's data, refreshed every few seconds so other phones' changes show up. */
export function useKitchenData<T extends object>(
  fetcher: () => Promise<T | Failure>,
  onSignedOut: () => void,
) {
  const [data, setData] = useState<T>();
  const [loadError, setLoadError] = useState<string>();
  const [saveError, setSaveError] = useState<string>();
  const sent = useRef(0);
  const applied = useRef(0);
  const changes = useRef(0);
  const saving = useRef(0);

  const load = useCallback(async () => {
    const request = ++sent.current;
    const changesBefore = changes.current;
    const result = await fetcher();
    if (result === 'signed-out') return onSignedOut();
    // An answer that is older than the screen, or than a change being saved, must not undo it.
    const stale =
      request < applied.current || changesBefore !== changes.current || saving.current > 0;
    if (stale) return;
    applied.current = request;
    if (result === 'unreachable') setLoadError('Cannot reach the kitchen list.');
    else {
      setData(result);
      setLoadError(undefined);
    }
  }, [fetcher, onSignedOut]);

  useEffect(() => {
    void load();
    // A phone in a pocket does not need to keep asking.
    const refresh = () => {
      if (!document.hidden) void load();
    };
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [load]);

  /** Shows a change at once, saves it, and then reloads what the API really has. */
  const save = useCallback(
    async (change: (data: T) => T, send: () => Promise<'ok' | Failure>, failed: string) => {
      setSaveError(undefined);
      saving.current++;
      changes.current++;
      setData((current) => current && change(current));
      const result = await send();
      saving.current--;
      changes.current++;
      if (result === 'signed-out') return onSignedOut();
      if (result === 'unreachable') setSaveError(failed);
      await load();
    },
    [load, onSignedOut],
  );

  return { data, error: saveError ?? loadError, setSaveError, load, save };
}
