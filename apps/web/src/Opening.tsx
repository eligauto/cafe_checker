import { getOpening, setDone, type OpeningData } from './api.js';
import { LoadError } from './LoadError.js';
import { useKitchenData } from './useKitchenData.js';

/** "2026-12-23" -> "23 Dec". Read as UTC so the phone's time zone cannot shift the day. */
const shortDate = (date: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
    new Date(date),
  );

const label = (item: { text: string; qty: string | null }) =>
  item.qty ? `${item.text} (${item.qty})` : item.text;

const withTick = (data: OpeningData, id: string, done: boolean): OpeningData => {
  const todo = data.todo.map((task) => (task.id === id ? { ...task, done } : task));
  return { ...data, todo, pending: todo.filter((task) => !task.done).length };
};

export function Opening({ onSignedOut }: { onSignedOut: () => void }) {
  const { data, error, setError, load, update } = useKitchenData(getOpening, onSignedOut);

  async function tick(id: string, done: boolean) {
    setError(undefined);
    update((current) => withTick(current, id, done));
    const result = await setDone(id, done);
    if (result === 'signed-out') return onSignedOut();
    if (result === 'unreachable') setError('Could not save. Try again.');
    await load();
  }

  return (
    <>
      {error && (
        <LoadError
          message={error}
          onRetry={data ? undefined : () => (setError(undefined), void load())}
        />
      )}
      {data && (
        <>
          <section aria-labelledby="todo-title">
            <h2 id="todo-title">To do today</h2>
            <p className="count">{data.pending ? `${data.pending} left to do` : 'All done.'}</p>
            <ul>
              {data.todo.map((task) => (
                <li key={task.id} className={task.done ? 'done' : undefined}>
                  <label>
                    <input
                      type="checkbox"
                      checked={task.done}
                      onChange={(event) => void tick(task.id, event.target.checked)}
                    />
                    <span>
                      {label(task)}
                      <small>Noted {shortDate(task.date)}</small>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="ready-title">
            <h2 id="ready-title">
              {data.readyDate ? `Ready on ${shortDate(data.readyDate)}` : 'Ready'}
            </h2>
            {data.ready.length === 0 ? (
              <p>Nothing noted as ready.</p>
            ) : (
              <ul>
                {data.ready.map((item) => (
                  <li key={item.id}>{label(item)}</li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  );
}
