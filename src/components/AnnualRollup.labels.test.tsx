import { render, screen, within } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { AnnualRollup } from './AnnualRollup';
import type { Expense } from '../types';

describe('AnnualRollup labels', () => {
  it('uses Actual and omits only zero planned amounts in trip rows', () => {
    const date = `${new Date().getFullYear()}-01-01`;
    const expense: Expense = { id: 'e', tripId: 'a', date, category: 'Transport', note: '', amount_gbp: null, amount_usd: 100 };
    render(<AnnualRollup trips={[{ id: 'a', name: 'UK', createdAt: date }, { id: 'b', name: 'CA', createdAt: date }]} expensesByTripId={{ a: [expense], b: [{ ...expense, tripId: 'b', status: 'planned', amount_usd: 130 }] }} onSelectTrip={vi.fn()} />);
    const uk = within(screen.getByRole('button', { name: /UK/ }));
    expect(uk.getByText('Actual')).toBeInTheDocument();
    expect(uk.queryByText(/planned/i)).not.toBeInTheDocument();
    expect(within(screen.getByRole('button', { name: /CA/ })).getByText(/Actual · \$130.00 planned/)).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Actual' })).toBeInTheDocument();
  });
});
