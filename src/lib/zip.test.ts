import { describe, it, expect } from 'vitest';
import JSZip from 'jszip';
import ExcelJS from 'exceljs';
import { buildReceiptZip } from './zip';
import type { Expense } from '../types';
const expense: Expense = { id: 'e', tripId: 't', date: '2026-12-13', category: 'Accommodation', amount_gbp: null, amount_usd: 10, note: '', photoIds: ['', 'p'] };
describe('receipt ZIP', () => {
  it('matches PDF bytes to the correct spreadsheet row and slot', async () => {
    const blob = await buildReceiptZip([expense], {}, 'Trip', async () => new Blob(['PDF bytes'], { type: 'application/pdf' }));
    const zip = await JSZip.loadAsync(await blob.arrayBuffer());
    expect(await zip.file('receipts/receipt-001-2.pdf')?.async('string')).toBe('PDF bytes');
    const sheet = Object.keys(zip.files).find((path) => path.endsWith('.xlsx'))!;
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await zip.file(sheet)!.async('arraybuffer'));
    expect(wb.getWorksheet('Expenses')?.getCell('H2').value).toBe('receipts/receipt-001-2.pdf');
  });
  it('fails rather than silently omitting a missing attachment', async () => {
    await expect(buildReceiptZip([expense], {}, 'Trip', async () => null)).rejects.toThrow('missing');
  });
});
