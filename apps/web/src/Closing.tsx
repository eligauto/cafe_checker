import { addItem, listItems, removeItem, type ItemType } from './api.js';
import { ItemList } from './ItemList.js';
import { LoadError } from './LoadError.js';
import { useKitchenData } from './useKitchenData.js';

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
  const { data: items, error, setSaveError, load, save } = useKitchenData(listItems, onSignedOut);

  async function add(item: Parameters<typeof addItem>[0]) {
    setSaveError(undefined);
    const result = await addItem(item);
    if (result === 'signed-out') onSignedOut();
    else if (result === 'unreachable') setSaveError('Could not save. Try again.');
    else await load();
    return result === 'ok';
  }

  const remove = (type: ItemType, id: string) =>
    save(
      (lists) => ({ ...lists, [type]: lists[type].filter((i) => i.id !== id) }),
      () => removeItem(id),
      'Could not remove. Try again.',
    );

  return (
    <>
      {error && (
        <LoadError
          message={error}
          onRetry={items ? undefined : () => void load()}
        />
      )}
      {items &&
        lists.map(({ type, title, quickButtons }) => (
          <ItemList
            key={type}
            title={title}
            items={items[type]}
            quickButtons={quickButtons}
            onAdd={(text, qty) => add({ type, text, qty })}
            onQuickAdd={(text) => void add({ type, text, quick: true })}
            onRemove={(id) => void remove(type, id)}
          />
        ))}
    </>
  );
}
