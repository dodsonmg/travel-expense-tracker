import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { AnnualRollup } from './AnnualRollup';
import type { Expense } from '../types';

describe('AnnualRollup sorting', () => {
  it('sorts trips by expenditure, name, or latest expense date', async () => {
    const user = userEvent.setup();
    const year = new Date().getFullYear();
    const date = `${year}-01-01`;
    const expense: Expense = { id: 'e', tripId: 'a', date, category: 'Transport', note: '', amount_gbp: null, amount_usd: 200 };
    render(<AnnualRollup trips={[{ id: 'a', name: 'UK', createdAt: date, archived: true }, { id: 'b', name: 'CA', createdAt: date }, { id: 'c', name: 'Texas', createdAt: date }]} expensesByTripId={{ a: [expense], b: [{ ...expense, tripId: 'b', amount_usd: 100 }], c: [{ ...expense, tripId: 'c', date: `${year}-12-01`, amount_usd: 10 }] }} onSelectTrip={vi.fn()} />);
    const order = () => screen.getAllByRole('button').map((button) => button.textContent?.match(/UK|CA|Texas/)?.[0]);
    expect(order()).toEqual(['UK', 'CA', 'Texas']);
    await user.selectOptions(screen.getByLabelText('Sort trips by'), 'name');
    expect(order()).toEqual(['CA', 'Texas', 'UK']);
    await user.selectOptions(screen.getByLabelText('Sort trips by'), 'date');
    expect(order()).toEqual(['Texas', 'CA', 'UK']);
  });
});
