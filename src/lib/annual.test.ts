import { describe, it, expect } from 'vitest';
import { annualSpending, annualYears } from './annual';
import type { Trip, Expense } from '../types';
const trips: Trip[] = [
  { id: 'a', name: 'London', createdAt: '2024-12-01', archived: true, budget_usd: { Transport: 500 } },
  { id: 'b', name: 'Texas', createdAt: '2025-01-01' },
];
const expense = (over: Partial<Expense>): Expense => ({ id: 'e', tripId: 'a', date: '2026-01-01', category: 'Transport', amount_gbp: null, amount_usd: 10, note: '', ...over });
const expenses = {
  a: [expense({ date: '2025-12-31', amount_usd: 100 }), expense({ amount_usd: 200 }), expense({ amount_usd: null, amount_gbp: 55 })],
  b: [expense({ tripId: 'b', date: '2026-02-01', amount_usd: 300, status: 'planned', category: 'Accommodation' })],
  orphan: [expense({ amount_usd: 999 })],
};
describe('annual spending', () => {
  it('uses date, includes archived, excludes orphan and pending dollars, keeps planned separate', () => {
    const result = annualSpending(trips, expenses, 2026);
    expect(result.total).toEqual({ count: 3, actual: 200, planned: 300, pending: 1 });
    expect(result.byTrip.find((t) => t.id === 'a')).toMatchObject({ actual: 200, archived: true, pending: 1 });
    expect(result.months[0].actual).toBe(200);
    expect(result.months[1].planned).toBe(300);
    expect(result.categories.find((c) => c.label === 'Accommodation')?.planned).toBe(300);
    expect(annualSpending(trips, expenses, 2025).total.actual).toBe(100);
  });
  it('offers years from expense dates plus current and next year', () => {
    expect(annualYears(trips, expenses, 2026)).toEqual([2027, 2026, 2025]);
  });
  it('returns zero for an empty year without using trip budgets as spending', () => {
    expect(annualSpending(trips, expenses, 2027).total).toEqual({ count: 0, actual: 0, planned: 0, pending: 0 });
  });
});
