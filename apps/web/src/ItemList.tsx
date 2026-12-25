import { useId, useState, type FormEvent } from 'react';
import type { Item } from './api.js';

interface Props {
  title: string;
  items: Item[];
  quickButtons: string[];
  /** Resolves to true when the item was saved. */
  onAdd: (text: string, qty?: string) => Promise<boolean>;
}

export function ItemList({ title, items, quickButtons, onAdd }: Props) {
  const id = useId();
  const [text, setText] = useState('');
  const [qty, setQty] = useState('');
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    if (await onAdd(text, qty || undefined)) {
      setText('');
      setQty('');
    }
    setSending(false);
  }

  return (
    <section aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{title}</h2>

      {items.length === 0 ? (
        <p>Nothing yet.</p>
      ) : (
        <ul>
          {items.map((item) => (
            <li key={item.id}>{item.qty ? `${item.text} (${item.qty})` : item.text}</li>
          ))}
        </ul>
      )}

      <div className="quick" role="group" aria-label="Quick add">
        {quickButtons.map((label) => (
          <button key={label} type="button" onClick={() => void onAdd(label)}>
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={submit}>
        <label htmlFor={`${id}-text`}>Something else</label>
        <input
          id={`${id}-text`}
          maxLength={200}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <label htmlFor={`${id}-qty`}>Quantity (optional)</label>
        <input
          id={`${id}-qty`}
          maxLength={20}
          value={qty}
          onChange={(event) => setQty(event.target.value)}
        />
        <button type="submit" disabled={sending}>
          Add
        </button>
      </form>
    </section>
  );
}
