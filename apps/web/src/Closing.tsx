import { useCallback, useEffect, useState } from 'react';
import { addItem, listItems, type ItemType, type Lists } from './api.js';
import { ItemList } from './ItemList.js';

const lists: { type: ItemType; title: string; quickButtons: string[] }[] = [
  {
    type: 'ready',
    title: 'What is ready',
    quickButtons: [
      'Pancake dough',
      'Pancake of the day',
      'Cut tomatoes',
      'Tuna',
      'Eggs',
      'Cracked eggs',
      'Chicken',
      'Muesli',
      'B. beans',
    ],
  },
  {
    type: 'todo',
    title: 'Left to do tomorrow',
    quickButtons: [
      'Boil eggs',
      'Cook chicken',
      'Make muesli',
      'Make pancake dough',
      'Make tuna',
      'Cut tomatoes',
    ],
  },
];

export function Closing({ onSignedOut }: { onSignedOut: () => void }) {
  const [items, setItems] = useState<Lists>();
  const [error, setError] = useState<string>();

  const load = useCallback(async () => {
    const result = await listItems();
    if (result === 'signed-out') onSignedOut();
    else if (result === 'unreachable') setError('Cannot reach the kitchen list.');
    else setItems(result);
  }, [onSignedOut]);

  useEffect(() => {
    void load();
  }, [load]);

  async function add(type: ItemType, text: string, qty?: string) {
    setError(undefined);
    const result = await addItem(type, text, qty);
    if (result === 'signed-out') onSignedOut();
    else if (result === 'unreachable') setError('Could not save. Try again.');
    else await load();
    return result === 'ok';
  }

  return (
    <>
      {error && (
        <div className="error">
          <p role="alert">{error}</p>
          {!items && (
            <button type="button" onClick={() => (setError(undefined), void load())}>
              Retry
            </button>
          )}
        </div>
      )}
      {items &&
        lists.map(({ type, title, quickButtons }) => (
          <ItemList
            key={type}
            title={title}
            items={items[type]}
            quickButtons={quickButtons}
            onAdd={(text, qty) => add(type, text, qty)}
          />
        ))}
    </>
  );
}
