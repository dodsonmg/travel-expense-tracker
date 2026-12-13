import { useCallback, useEffect, useRef, useState } from 'react';
import type { Expense } from './types';
import { loadExpenses, saveExpenses, savePhoto, loadPhoto, deletePhoto } from './db';
import { newId } from './lib/id';

// Loads one trip's expenses from IndexedDB, keeps them in React state, and
// persists any change back. `loadedFor` (rather than a boolean ready ref) is
// compared against the current tripId so that switching trips flips `ready`
// to false in the same render tripId changes — closing the window where the
// outgoing trip's still-resident state could otherwise get saved under the
// new tripId before its own load resolves.
export function useTripData(tripId: string) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const currentTrip = useRef(tripId);
  useEffect(() => { currentTrip.current = tripId; }, [tripId]);
  const ready = loadedFor === tripId;

  useEffect(() => {
    if (!tripId) return;
    let alive = true;
    void loadExpenses(tripId).then((e) => {
      if (!alive) return;
      setExpenses(e);
      setLoadedFor(tripId);
    });
    return () => {
      alive = false;
    };
  }, [tripId]);

  useEffect(() => {
    if (ready) void saveExpenses(tripId, expenses);
  }, [ready, tripId, expenses]);

  const addExpense = useCallback(
    (data: Omit<Expense, 'id' | 'tripId'>) => {
      const id = newId();
      setExpenses((prev) => [{ ...data, id, tripId }, ...prev]);
      return id;
    },
    [tripId],
  );

  const updateExpense = useCallback((id: string, patch: Partial<Expense>) => {
    setExpenses((prev) =>
      prev.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    );
  }, []);

  const attachPhoto = useCallback(async (id: string, blob: Blob) => {
    const photoId = newId();
    await savePhoto(tripId, photoId, blob);
    if (currentTrip.current !== tripId) {
      await deletePhoto(tripId, photoId);
      throw new Error("Trip changed during attachment");
    }
    const old = expenses.find((e) => e.id === id)?.photoIds ?? [];
    setExpenses((prev) => prev.map((e) => e.id === id ? { ...e, photoIds: [photoId] } : e));
    await Promise.all(old.map((p) => deletePhoto(tripId, p)));
  }, [expenses, tripId]);

  const removePhoto = useCallback((id: string) => {
    const old = expenses.find((e) => e.id === id)?.photoIds ?? [];
    setExpenses((prev) => prev.map((e) => e.id === id ? { ...e, photoIds: [] } : e));
    void Promise.all(old.map((p) => deletePhoto(tripId, p)));
  }, [expenses, tripId]);

  const getPhoto = useCallback((id: string) => loadPhoto(tripId, id), [tripId]);

  const deleteExpense = useCallback((id: string) => {
    const old = expenses.find((e) => e.id === id)?.photoIds ?? [];
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    void Promise.all(old.map((p) => deletePhoto(tripId, p)));
  }, [expenses, tripId]);

  return {
    loaded: ready,
    expenses,
    addExpense,
    updateExpense,
    deleteExpense,
    attachPhoto,
    removePhoto,
    getPhoto,
  };
}

export type TripData = ReturnType<typeof useTripData>;
