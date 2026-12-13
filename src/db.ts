import localforage from 'localforage';
import { newId } from './lib/id';
import type { Expense, Trip } from './types';

// Single offline store, IndexedDB-backed. Nothing leaves the device except
// the CSV/xlsx the user chooses to export (SPEC.md § No backend).
const store = localforage.createInstance({
  name: 'travel-expense-tracker',
  storeName: 'trip',
  description: 'Local trip expenses',
});

// Trip-scoped data lives under `trip:<id>:<field>` keys in this same store —
// simpler than one localforage instance per trip (which would create a new
// IndexedDB object store per trip with no registry to enumerate them).
type TripField = 'expenses';
const tripKey = (tripId: string, field: TripField) => `trip:${tripId}:${field}`;

const GLOBAL_KEYS = {
  trips: 'trips',
  activeTripId: 'activeTripId',
  lastBackup: 'lastBackup',
} as const;

// Snapshot of the device's data as of the last successful backup or
// restore, used by the backup nudge to compute days/edits since then.
// Absent (null) means "never backed up" — additive key, no migration.
export interface LastBackupInfo {
  at: string; // ISO timestamp
  expenseCount: number; // total expenses across all trips at that moment
}

// Pre-multi-trip flat keys. Read only once, by ensureInitialized, to migrate
// an existing single-trip user's data into a synthetic first trip. Never
// deleted afterward (cheap safety net) and never read again once `trips`
// exists.
const LEGACY_KEYS = {
  trip: 'trip',
  expenses: 'expenses',
} as const;

export async function loadExpenses(tripId: string): Promise<Expense[]> {
  return (await store.getItem<Expense[]>(tripKey(tripId, 'expenses'))) ?? [];
}

export async function saveExpenses(
  tripId: string,
  expenses: Expense[],
): Promise<void> {
  await store.setItem(tripKey(tripId, 'expenses'), expenses);
}

const photoPrefix = (tripId: string) => `trip:${tripId}:photo:`;
const photoKey = (tripId: string, photoId: string) => photoPrefix(tripId) + photoId;

interface StoredPhoto {
  type: string;
  bytes: ArrayBuffer;
}

export async function savePhoto(
  tripId: string,
  photoId: string,
  blob: Blob,
): Promise<void> {
  const stored: StoredPhoto = {
    type: blob.type || 'image/jpeg',
    bytes: await blob.arrayBuffer(),
  };
  await store.setItem(photoKey(tripId, photoId), stored);
}

export async function loadPhoto(
  tripId: string,
  photoId: string,
): Promise<Blob | null> {
  const stored = await store.getItem<StoredPhoto>(photoKey(tripId, photoId));
  if (!stored) return null;
  return new Blob([stored.bytes], { type: stored.type });
}

export async function deletePhoto(
  tripId: string,
  photoId: string,
): Promise<void> {
  await store.removeItem(photoKey(tripId, photoId));
}

// Sweeps every photo blob belonging to a trip. Needs a key scan because the
// count varies per trip, unlike the four fixed per-trip keys.
async function deleteTripPhotos(tripId: string): Promise<void> {
  const prefix = photoPrefix(tripId);
  const keys = await store.keys();
  await Promise.all(
    keys.filter((k) => k.startsWith(prefix)).map((k) => store.removeItem(k)),
  );
}

export async function deleteTripStorage(tripId: string): Promise<void> {
  await Promise.all([store.removeItem(tripKey(tripId, 'expenses')), deleteTripPhotos(tripId)]);
}

export async function loadTrips(): Promise<Trip[] | null> {
  return store.getItem<Trip[]>(GLOBAL_KEYS.trips);
}

export async function saveTrips(trips: Trip[]): Promise<void> {
  await store.setItem(GLOBAL_KEYS.trips, trips);
}

export async function loadActiveTripId(): Promise<string | null> {
  return store.getItem<string>(GLOBAL_KEYS.activeTripId);
}

export async function saveActiveTripId(id: string): Promise<void> {
  await store.setItem(GLOBAL_KEYS.activeTripId, id);
}

export async function loadLastBackup(): Promise<LastBackupInfo | null> {
  return store.getItem<LastBackupInfo>(GLOBAL_KEYS.lastBackup);
}

export async function saveLastBackup(info: LastBackupInfo): Promise<void> {
  await store.setItem(GLOBAL_KEYS.lastBackup, info);
}

// Runs once, on first load after multi-trip shipped. If `trips` already
// exists, no-ops (besides resolving the active id). Otherwise builds exactly
// one trip from whatever the legacy flat keys contain — reusing the legacy
// trip's own id/name/createdAt/budget_usd if present (an upgrading user keeps
// their trip identity), or synthesizing one for a genuinely fresh install.
export async function ensureInitialized(): Promise<{
  trips: Trip[];
  activeTripId: string;
}> {
  const existing = await loadTrips();
  if (existing && existing.length > 0) {
    const activeTripId = (await loadActiveTripId()) ?? existing[0].id;
    return { trips: existing, activeTripId };
  }

  const [legacyTrip, legacyExpenses] = await Promise.all([
    store.getItem<Trip>(LEGACY_KEYS.trip),
    store.getItem<Expense[]>(LEGACY_KEYS.expenses),
  ]);

  const trip: Trip = legacyTrip ?? {
    id: newId(),
    name: 'My Trip',
    createdAt: new Date().toISOString(),
  };

  await Promise.all([
    saveExpenses(trip.id, legacyExpenses ?? []),
    saveTrips([trip]),
    saveActiveTripId(trip.id),
  ]);

  return { trips: [trip], activeTripId: trip.id };
}

// Test-only: wipes every key in this instance's store so each test starts
// from a clean slate. Not used by app code.
export async function __clearForTests(): Promise<void> {
  await store.clear();
}
