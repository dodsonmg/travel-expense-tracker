import { CATEGORIES, isPlanned, isUsdPending, type Expense, type Trip } from '../types';

interface Spending {
  actual: number;
  planned: number;
  pending: number;
  count: number;
}
const empty = (): Spending => ({ actual: 0, planned: 0, pending: 0, count: 0 });
function add(total: Spending, expense: Expense) {
  total.count++;
  if (isUsdPending(expense)) total.pending++;
  if (expense.amount_usd == null) return;
  if (isPlanned(expense)) total.planned += expense.amount_usd;
  else total.actual += expense.amount_usd;
}

export function annualYears(trips: Trip[], expenses: Record<string, Expense[]>, currentYear: number): number[] {
  const years = new Set([currentYear, currentYear + 1]);
  for (const trip of trips) for (const e of expenses[trip.id] ?? []) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(e.date)) years.add(Number(e.date.slice(0, 4)));
  }
  return [...years].sort((a, b) => b - a);
}

// Calendar-year spending uses recorded expense dates, not trip creation
// dates. All trips, including archived ones, count. USD pending amounts
// remain explicitly incomplete rather than being estimated from GBP.
export function annualSpending(trips: Trip[], expenses: Record<string, Expense[]>, year: number) {
  const total = empty();
  const categories = CATEGORIES.map((label) => ({ label, ...empty() }));
  const months = Array.from({ length: 12 }, (_, month) => ({ month, ...empty() }));
  const byTrip = trips.map((trip) => {
    const row = { id: trip.id, name: trip.name, archived: !!trip.archived, latestDate: '', ...empty() };
    for (const e of expenses[trip.id] ?? []) {
      if (!e.date.startsWith(`${year}-`) || !/^\d{4}-\d{2}-\d{2}$/.test(e.date)) continue;
      const month = Number(e.date.slice(5, 7)) - 1;
      if (month < 0 || month > 11) continue;
      add(total, e);
      add(row, e);
      if (e.date > row.latestDate) row.latestDate = e.date;
      const category = categories.find((c) => c.label === e.category);
      if (category) add(category, e);
      add(months[month], e);
    }
    return row;
  }).filter((row) => row.count > 0).sort((a, b) => b.actual + b.planned - a.actual - a.planned);
  return { total, categories, months, byTrip };
}

export type AnnualTripSort = 'spending' | 'name' | 'date';
type AnnualTripRow = ReturnType<typeof annualSpending>['byTrip'][number];

// Date means most recent recorded expense in the selected calendar year.
export function sortAnnualTrips(rows: AnnualTripRow[], sort: AnnualTripSort): AnnualTripRow[] {
  const byName = (a: AnnualTripRow, b: AnnualTripRow) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true }) || a.id.localeCompare(b.id);
  return [...rows].sort((a, b) => {
    if (sort === 'name') return byName(a, b);
    if (sort === 'date') return b.latestDate.localeCompare(a.latestDate) || byName(a, b);
    return (b.actual + b.planned) - (a.actual + a.planned) || byName(a, b);
  });
}
