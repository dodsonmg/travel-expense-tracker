import { describe, it, expect } from 'vitest';
import { buildAttachmentBackup, parseAttachmentBackup } from './attachmentBackup';
import type { Expense, Trip } from '../types';
const trip: Trip = { id: 't', name: 'Trip', createdAt: '2026-12-13' };
const expense: Expense = { id: 'e', tripId: 't', date: '2026-12-13', category: 'Accommodation', amount_gbp: null, amount_usd: 10, note: '', photoIds: ['', 'p'] };
describe('full receipt backup', () => {
  it('round-trips expenses and receipt bytes in the same slot with fresh IDs', async () => {
    const blob = await buildAttachmentBackup([trip], { t: [expense] }, 't', async () => new Blob(['pdf'], { type: 'application/pdf' }));
    const parsed = await parseAttachmentBackup(blob);
    const restored = parsed.file.expenses.t[0];
    expect(restored.amount_usd).toBe(10);
    expect(restored.photoIds?.[0]).toBe('');
    expect(restored.photoIds?.[1]).toBe(parsed.receipts[0].photoId);
    expect(parsed.receipts[0].photoId).not.toBe('p');
    expect(await parsed.receipts[0].blob.text()).toBe('pdf');
  });
  it('refuses incomplete backups', async () => {
    await expect(buildAttachmentBackup([trip], { t: [expense] }, 't', async () => null)).rejects.toThrow('Missing receipt');
  });
});
