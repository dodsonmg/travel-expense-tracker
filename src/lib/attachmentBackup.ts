import type { Expense, Trip } from '../types';
import { buildBackupFile, validateBackupFile, type BackupFileV1 } from './backup';
import { newId } from './id';

type ReceiptRecord = { tripIndex: number; expenseIndex: number; slot: number; path: string; type: string };
type RestoredReceipt = { tripId: string; photoId: string; blob: Blob };

export async function buildAttachmentBackup(trips: Trip[], expenses: Record<string, Expense[]>, activeTripId: string, load: (tripId: string, photoId: string) => Promise<Blob | null>): Promise<Blob> {
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const receipts: ReceiptRecord[] = [];
  for (const [tripIndex, trip] of trips.entries()) {
    for (const [expenseIndex, expense] of (expenses[trip.id] ?? []).entries()) {
      for (const [slot, id] of (expense.photoIds ?? []).entries()) {
        if (!id) continue;
        const blob = await load(trip.id, id);
        if (!blob) throw new Error('Missing receipt');
        const path = `receipts/${tripIndex}-${expenseIndex}-${slot}`;
        zip.file(path, new Uint8Array(await blob.arrayBuffer()));
        receipts.push({ tripIndex, expenseIndex, slot, path, type: blob.type });
      }
    }
  }
  zip.file('backup.json', JSON.stringify(buildBackupFile(trips, expenses, activeTripId)));
  zip.file('receipts.json', JSON.stringify({ version: 1, receipts }));
  return new Blob([await zip.generateAsync({ type: 'arraybuffer' })], { type: 'application/zip' });
}

export async function parseAttachmentBackup(blob: Blob): Promise<{ file: BackupFileV1; receipts: RestoredReceipt[] }> {
  const { default: JSZip } = await import('jszip');
  const zip = await JSZip.loadAsync(await blob.arrayBuffer());
  const data = zip.file('backup.json');
  const manifest = zip.file('receipts.json');
  if (!data || !manifest) throw new Error('Not a full attachment backup.');
  const file = validateBackupFile(JSON.parse(await data.async('string')));
  const parsed = JSON.parse(await manifest.async('string'));
  if (parsed.version !== 1 || !Array.isArray(parsed.receipts)) throw new Error('Invalid receipt manifest.');
  const receipts: RestoredReceipt[] = [];
  const seen = new Set<string>();
  for (const r of parsed.receipts as ReceiptRecord[]) {
    if (!r || !Number.isInteger(r.tripIndex) || !Number.isInteger(r.expenseIndex) || ![0, 1].includes(r.slot) || !['image/jpeg', 'application/pdf'].includes(r.type)) throw new Error('Invalid receipt record.');
    const trip = file.trips[r.tripIndex];
    const expense = trip && file.expenses[trip.id]?.[r.expenseIndex];
    const expected = `receipts/${r.tripIndex}-${r.expenseIndex}-${r.slot}`;
    if (!expense || r.path !== expected || seen.has(expected)) throw new Error('Invalid receipt reference.');
    seen.add(expected);
    const entry = zip.file(expected);
    if (!entry) throw new Error('Missing receipt.');
    const bytes = await entry.async('arraybuffer');
    if (bytes.byteLength > 10 * 1024 * 1024) throw new Error('Receipt too large.');
    const photoId = newId();
    const ids = expense.photoIds ?? [];
    while (ids.length <= r.slot) ids.push('');
    ids[r.slot] = photoId;
    expense.photoIds = ids;
    receipts.push({ tripId: trip.id, photoId, blob: new Blob([bytes], { type: r.type }) });
  }
  return { file, receipts };
}
