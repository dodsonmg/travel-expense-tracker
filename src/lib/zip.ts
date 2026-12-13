import type { Category, Expense } from '../types';
import { buildXlsx, xlsxFilename } from './xlsx';

export async function buildReceiptZip(
  expenses: Expense[],
  budget: Partial<Record<Category, number>>,
  tripName: string,
  loadPhoto: (id: string) => Promise<Blob | null>,
): Promise<Blob> {
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const names: string[][] = [];
  for (const [row, expense] of expenses.entries()) {
    const files: string[] = [];
    for (const [slot, id] of (expense.photoIds ?? []).entries()) {
      if (!id) continue;
      const blob = await loadPhoto(id);
      if (!blob) throw new Error('A receipt is missing; cannot create complete export.');
      const ext = blob.type === 'application/pdf' ? 'pdf' : 'jpg';
      const name = `receipts/receipt-${String(row + 1).padStart(3, '0')}-${slot + 1}.${ext}`;
      zip.file(name, new Uint8Array(await blob.arrayBuffer()));
      files.push(name);
    }
    names.push(files);
  }
  zip.file(xlsxFilename(tripName), new Uint8Array(await buildXlsx(expenses, budget, tripName, names)));
  return new Blob([await zip.generateAsync({ type: 'arraybuffer' })], { type: 'application/zip' });
}
