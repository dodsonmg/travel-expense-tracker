import { useEffect, useMemo, useState } from 'react';
import { CATEGORIES, isPlanned, isUsdPending, type Category, type Expense } from '../types';
import { money, parseAmount } from '../lib/format';

import { PhotoField } from './PhotoField';
import { PhotoLightbox } from './PhotoLightbox';

interface Props {
  expenses: Expense[];
  onUpdate: (id: string, patch: Partial<Expense>) => void;
  onDelete: (id: string) => void;
  onAttachPhoto?: (id: string, blob: Blob, slot?: number) => Promise<void>;
  onRemovePhoto?: (id: string, slot?: number) => void;
  onLoadPhoto?: (id: string) => Promise<Blob | null>;
}

export function ExpenseList({ expenses, onUpdate, onDelete, onAttachPhoto, onRemovePhoto, onLoadPhoto }: Props) {
  const [pendingOnly, setPendingOnly] = useState(false);
  const [plannedOnly, setPlannedOnly] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);

  const [viewing, setViewing] = useState<{ url: string; type: string } | null>(null);
  useEffect(() => () => { if (viewing) URL.revokeObjectURL(viewing.url); }, [viewing]);
  const sorted = useMemo(
    () =>
      [...expenses]
        .filter((e) => !pendingOnly || isUsdPending(e))
        .filter((e) => !plannedOnly || isPlanned(e))
        .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
    [expenses, pendingOnly, plannedOnly],
  );

  const pendingCount = useMemo(() => expenses.filter(isUsdPending).length, [expenses]);
  const plannedCount = useMemo(() => expenses.filter(isPlanned).length, [expenses]);

  if (expenses.length === 0) {
    return <p className="muted">No expenses yet. Add one from the Entry tab.</p>;
  }

  return (
    <div className="stack">
      <div className="filters">
        <label className="filter">
          <input
            type="checkbox"
            checked={pendingOnly}
            onChange={(e) => setPendingOnly(e.target.checked)}
          />
          <span>USD pending only ({pendingCount})</span>
        </label>
        <label className="filter">
          <input
            type="checkbox"
            checked={plannedOnly}
            onChange={(e) => setPlannedOnly(e.target.checked)}
          />
          <span>Planned only ({plannedCount})</span>
        </label>
      </div>

      {sorted.length === 0 ? (
        <p className="muted">No expenses match the current filter.</p>
      ) : (
        <ul className="list">
          {sorted.map((e) =>
            editing === e.id ? (
              <EditRow
                key={e.id}
                expense={e}
                onAttachPhoto={onAttachPhoto && ((blob, slot) => onAttachPhoto(e.id, blob, slot))}
                onRemovePhoto={onRemovePhoto && ((slot) => onRemovePhoto(e.id, slot))}
                onLoadPhoto={onLoadPhoto}
                onSave={(patch) => {
                  onUpdate(e.id, patch);
                  setEditing(null);
                }}
                onCancel={() => setEditing(null)}
                onDelete={() => {
                  onDelete(e.id);
                  setEditing(null);
                }}
              />
            ) : (
              <li key={e.id} className="row">
                <div
                  className="row__body"
                  onClick={() => setEditing(e.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(ev) => {
                    if (ev.key === 'Enter' || ev.key === ' ') setEditing(e.id);
                  }}
                >
                  <div className="row__main">
                    <span className="row__cat">{e.category}</span>
                    {e.note && <span className="row__note">{e.note}</span>}
                  </div>
                  <div className="row__meta">
                    <span className="row__amounts">
                      {money(e.amount_gbp, 'GBP')} · {money(e.amount_usd, 'USD')}
                    </span>
                    <span className="row__sub">
                      {e.date}
                      {isUsdPending(e) && <span className="badge">USD pending</span>}
                      {isPlanned(e) && <span className="badge badge--planned">Planned</span>}
                    </span>
                  </div>
                </div>
                {onLoadPhoto && e.photoIds?.map((id, slot) => id && <button key={id} type="button" className="btn btn--small" onClick={async () => { const blob = await onLoadPhoto(id); if (blob) setViewing({ url: URL.createObjectURL(blob), type: blob.type }); }}>View receipt {slot + 1}</button>)}
              </li>
            ),
          )}
        </ul>
      )}
      {viewing && <PhotoLightbox url={viewing.url} type={viewing.type} onClose={() => setViewing(null)} />}
    </div>
  );
}

interface EditProps {
  expense: Expense;
  onSave: (patch: Partial<Expense>) => void;
  onCancel: () => void;
  onAttachPhoto?: (blob: Blob, slot?: number) => Promise<void>;
  onRemovePhoto?: (slot?: number) => void;
  onLoadPhoto?: (id: string) => Promise<Blob | null>;
  onDelete: () => void;
}

function EditRow({ expense, onSave, onCancel, onDelete, onAttachPhoto, onRemovePhoto, onLoadPhoto }: EditProps) {
  const [date, setDate] = useState(expense.date);
  const [category, setCategory] = useState<Category>(expense.category);
  const [gbp, setGbp] = useState(expense.amount_gbp?.toString() ?? '');
  const [usd, setUsd] = useState(expense.amount_usd?.toString() ?? '');
  const [note, setNote] = useState(expense.note);
  const [planned, setPlanned] = useState(isPlanned(expense));

  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null | undefined>(undefined);
  const [existing, setExisting] = useState<{ url: string; type: string } | null>(null);
  const [second, setSecond] = useState<{ blob: Blob; url: string } | null | undefined>(undefined);
  const [existingSecond, setExistingSecond] = useState<{ url: string; type: string } | null>(null);
  const secondId = expense.photoIds?.[1];
  useEffect(() => { let alive = true; let url: string | null = null; if (secondId && onLoadPhoto) void onLoadPhoto(secondId).then((blob) => { if (alive && blob) { url = URL.createObjectURL(blob); setExistingSecond({ url, type: blob.type }); } }); return () => { alive = false; if (url) URL.revokeObjectURL(url); }; }, [secondId, onLoadPhoto]);
  useEffect(() => () => { if (second) URL.revokeObjectURL(second.url); }, [second]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const photoId = expense.photoIds?.[0];
  useEffect(() => {
    let alive = true;
    let url: string | null = null;
    if (photoId && onLoadPhoto) void onLoadPhoto(photoId).then((blob) => {
      if (alive && blob) { url = URL.createObjectURL(blob); setExisting({ url, type: blob.type }); }
    });
    return () => { alive = false; if (url) URL.revokeObjectURL(url); };
  }, [photoId, onLoadPhoto]);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);

  return (
    <li className="row row--edit">
      <label className="field">
        <span>Date</span>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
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
          <span>GBP</span>
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            value={gbp}
            onChange={(e) => setGbp(e.target.value)}
          />
        </label>
        <label className="field">
          <span>USD</span>
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            value={usd}
            onChange={(e) => setUsd(e.target.value)}
          />
        </label>
      </div>
      <label className="field">
        <span>Note</span>
        <input type="text" value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <label className="filter">
        <input
          type="checkbox"
          checked={planned}
          onChange={(e) => setPlanned(e.target.checked)}
        />
        <span>Reserved / not yet paid (planned)</span>
      </label>
      {onAttachPhoto && <PhotoField idPrefix="edit" preview={photo === undefined ? existing : photo ? { url: photo.url, type: photo.blob.type } : null} onSelect={(blob) => setPhoto({ blob, url: URL.createObjectURL(blob) })} onRemove={() => setPhoto(null)} />}
      {onAttachPhoto && <PhotoField idPrefix="edit-second" preview={second === undefined ? existingSecond : second ? { url: second.url, type: second.blob.type } : null} onSelect={(blob) => setSecond({ blob, url: URL.createObjectURL(blob) })} onRemove={() => setSecond(null)} />}
      {error && <p role="alert">{error}</p>}
      <div className="form__actions">
        <button
          type="button"
          className="btn btn--primary"
          disabled={saving}
          onClick={async () => {
            setSaving(true);
            try {
              if (photo && onAttachPhoto) await onAttachPhoto(photo.blob);
              else if (photo === null) onRemovePhoto?.();
              if (second && onAttachPhoto) await onAttachPhoto(second.blob, 1);
              else if (second === null) onRemovePhoto?.(1);
            } catch { setError('Could not save receipt. Try again.'); setSaving(false); return; }
            onSave({
              date,
              category,
              amount_gbp: parseAmount(gbp),
              amount_usd: parseAmount(usd),
              note: note.trim(),
              status: planned ? 'planned' : 'actual',
            });
          }}
        >
          Save
        </button>
        <button type="button" className="btn" disabled={saving} onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="btn btn--danger" disabled={saving} onClick={onDelete}>
          Delete
        </button>
      </div>
    </li>
  );
}
