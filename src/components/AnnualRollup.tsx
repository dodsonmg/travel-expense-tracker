import { useState } from 'react';
import type { Trip, Expense } from '../types';
import { annualSpending, annualYears, sortAnnualTrips, type AnnualTripSort } from '../lib/annual';
import { money } from '../lib/format';

interface Props {
  trips: Trip[];
  expensesByTripId: Record<string, Expense[]>;
  onSelectTrip: (id: string) => void;
}
const usd = (n: number) => money(n, 'USD');
const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export function AnnualRollup({ trips, expensesByTripId, onSelectTrip }: Props) {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [tripSort, setTripSort] = useState<AnnualTripSort>('spending');
  const years = annualYears(trips, expensesByTripId, currentYear);
  const { total, categories, months, byTrip } = annualSpending(trips, expensesByTripId, year);
  const maxMonth = Math.max(1, ...months.map((m) => m.actual + m.planned));
  return (
    <div className="stack">
      <label className="field">
        <span>Calendar year</span>
        <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </label>
      <div className="card budget-tile budget-tile--total">
        <h2>{year} travel spending</h2>
        <div className="field budget-tile__budget">
          <span>Actual (USD)</span>
          <span className="budget-tile__budget-value">{usd(total.actual)}</span>
        </div>
        <div className="budget-tile__stats annual-summary">
          <div className="budget-tile__stat"><span className="budget-tile__stat-label">Planned</span><span className="budget-tile__stat-value">{usd(total.planned)}</span></div>
          <div className="budget-tile__stat"><span className="budget-tile__stat-label">Actual + planned</span><span className="budget-tile__stat-value">{usd(total.actual + total.planned)}</span></div>
        </div>
        {total.pending > 0 && <p className="muted small">{total.pending} USD-pending expense(s) excluded from dollar totals.</p>}
        <p className="muted small">Includes archived trips. Based on expense dates, not trip creation or departure dates.</p>
      </div>
      {!total.count ? <p className="muted">No expenses recorded for {year}.</p> : <>
        <div className="card">
          <h2>By trip</h2>
          <label className="field">
            <span>Sort trips by</span>
            <select value={tripSort} onChange={(e) => setTripSort(e.target.value as AnnualTripSort)}>
              <option value="spending">Expenditure (highest first)</option>
              <option value="name">Trip name (A–Z)</option>
              <option value="date">Latest expense date</option>
            </select>
          </label>
          {sortAnnualTrips(byTrip, tripSort).map((trip) => (
            <button className="annual-trip" type="button" key={trip.id} onClick={() => onSelectTrip(trip.id)}>
              <span>{trip.name}{trip.archived && <span className="muted small"> · Archived</span>}</span>
              <span>{usd(trip.actual)}<small className="muted">Actual{trip.planned !== 0 && ` · ${usd(trip.planned)} planned`}</small></span>
            </button>
          ))}
        </div>
        <div className="card">
          <h2>By category</h2>
          <table className="totals annual-table"><thead><tr><th>Category</th><th>Actual</th><th>Planned</th></tr></thead>
          <tbody>{categories.map((c) => <tr key={c.label}><td>{c.label}</td><td>{usd(c.actual)}</td><td>{usd(c.planned)}</td></tr>)}</tbody></table>
        </div>
        <div className="card">
          <h2>By month</h2>
          <p className="muted small">Actual and planned, USD</p>
          {months.map((m) => <div className="annual-month" key={m.month}>
            <span>{monthNames[m.month]}</span>
            <div className="annual-bar" aria-hidden="true"><span style={{ width: `${m.actual / maxMonth * 100}%` }} /><span className="annual-bar__planned" style={{ width: `${m.planned / maxMonth * 100}%` }} /></div>
            <span>{usd(m.actual + m.planned)}</span>
          </div>)}
          <p className="muted small">Solid = actual · lighter = planned</p>
        </div>
      </>}
    </div>
  );
}
