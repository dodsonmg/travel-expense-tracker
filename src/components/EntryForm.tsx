import { useEffect, useState } from 'react';
import { CATEGORIES, type Category, type Expense } from '../types';
import { parseAmount, today } from '../lib/format';

import { PhotoField } from './PhotoField';

interface Props {
  onAdd: (data: Omit<Expense, 'id' | 'tripId'>) => string | void;
  onAttachPhoto?: (id: string, blob: Blob, slot?: number) => Promise<void>;
  onDone: () => void;
}

// Optimized for fast repeated entry: after saving, amounts and note clear but
// date/category persist for the next row.
export function EntryForm({ onAdd, onDone, onAttachPhoto }: Props) {
  const [date, setDate] = useState(today);
  const [category, setCategory] = useState<Category>('Transport');
  const [gbp, setGbp] = useState('');
  const [usd, setUsd] = useState('');
  const [note, setNote] = useState('');
  const [planned, setPlanned] = useState(false);

  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);
  const [second, setSecond] = useState<{ blob: Blob; url: string } | null>(null);
  useEffect(() => () => { if (second) URL.revokeObjectURL(second.url); }, [second]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const amountGbp = parseAmount(gbp);
  const amountUsd = parseAmount(usd);
  const canSave = amountGbp != null || amountUsd != null;

  async function save(thenDone: boolean) {
    if (!canSave || saving) return;
    setSaving(true);
    setError('');
    const id = onAdd({
      date,
      category,
      amount_gbp: amountGbp,
      amount_usd: amountUsd,
      note: note.trim(),
      status: planned ? 'planned' : 'actual',
    });
    let receiptSaved = true;
    try { if (photo && id && onAttachPhoto) await onAttachPhoto(id, photo.blob); if (second && id && onAttachPhoto) await onAttachPhoto(id, second.blob, 1); }
    catch { receiptSaved = false; setError('Expense saved, but receipt could not be saved. Add it from List.'); }
    finally { setSaving(false); }
    setPhoto(null);
    setSecond(null);
    setGbp('');
    setUsd('');
    setNote('');
    setPlanned(false);
    if (thenDone && receiptSaved) onDone();
  }

  return (
    <form
      className="card form"
      onSubmit={(e) => {
        e.preventDefault();
        save(false);
      }}
    >
      <label className="field">
        <span>Date</span>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </label>

      <label className="field">
        <span>Category</span>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as Category)}
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>

      <div className="field-row">
        <label className="field">
          <span>GBP (receipt)</span>
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            placeholder="0.00"
            value={gbp}
            onChange={(e) => setGbp(e.target.value)}
          />
        </label>
        <label className="field">
          <span>USD (card)</span>
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            placeholder="pending"
            value={usd}
            onChange={(e) => setUsd(e.target.value)}
          />
        </label>
      </div>

      <label className="field">
        <span>Note (vendor / description)</span>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="optional"
        />
      </label>

      <label className="filter">
        <input
          type="checkbox"
          checked={planned}
          onChange={(e) => setPlanned(e.target.checked)}
        />
        <span>Reserved / not yet paid (planned)</span>
      </label>

      {onAttachPhoto && <PhotoField idPrefix="entry" preview={photo ? { url: photo.url, type: photo.blob.type } : null} onSelect={(blob) => setPhoto({ blob, url: URL.createObjectURL(blob) })} onRemove={() => setPhoto(null)} />}
      {onAttachPhoto && <PhotoField idPrefix="entry-second" preview={second ? { url: second.url, type: second.blob.type } : null} onSelect={(blob) => setSecond({ blob, url: URL.createObjectURL(blob) })} onRemove={() => setSecond(null)} />}
      {error && <p role="alert">{error}</p>}
      <div className="form__actions">
        <button type="submit" className="btn btn--primary" disabled={!canSave || saving}>
          Save &amp; add another
        </button>
        <button
          type="button"
          className="btn"
          disabled={!canSave || saving}
          onClick={() => save(true)}
        >
          Save &amp; view list
        </button>
      </div>
      {!canSave && <p className="muted small">Enter a GBP or USD amount to save.</p>}
    </form>
  );
}
