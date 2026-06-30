'use client';

import EmptyState from './EmptyState';
import { formatRange } from '@/lib/weekends';
import type { WeekendBlock, WeekendTripResult, WeekendTripType } from '@/lib/types';

interface WeekendFinderProps {
  weekends: WeekendBlock[];
  weeks: number;
  loading: boolean;
  onlyOpen: boolean;
  onOnlyOpenChange: (v: boolean) => void;
  onWeeksChange: (w: number) => void;
  onRefresh: () => void;
  onSelectTrip: (arrival: string, nights: number, type: WeekendTripType) => void;
}

function availabilityClass(count: number, total: number): string {
  if (count === 0) return 'none';
  const ratio = count / total;
  if (ratio >= 0.25) return 'high';
  if (ratio >= 0.08) return 'medium';
  return 'low';
}

function TripCell({
  trip,
  onSelect,
}: {
  trip: WeekendTripResult;
  onSelect: () => void;
}) {
  const cls = availabilityClass(trip.availableCount, trip.totalCount);
  const open = trip.availableCount > 0;
  return (
    <button
      type="button"
      className={`weekend-cell ${cls}`}
      onClick={open ? onSelect : undefined}
      disabled={!open}
    >
      <span className="weekend-count">{trip.availableCount}</span>
      <span className="weekend-of">/ {trip.totalCount} sites</span>
      <span className="weekend-range">{formatRange(trip.arrival, trip.departure)}</span>
    </button>
  );
}

export default function WeekendFinder({
  weekends,
  weeks,
  loading,
  onlyOpen,
  onOnlyOpenChange,
  onWeeksChange,
  onRefresh,
  onSelectTrip,
}: WeekendFinderProps) {
  const filtered = onlyOpen
    ? weekends.filter((w) => w.trips.some((t) => t.availableCount > 0))
    : weekends;

  const tripByType = (block: WeekendBlock, type: WeekendTripType) =>
    block.trips.find((t) => t.type === type)!;

  return (
    <section className="card weekend-finder">
      <div className="summary weekend-summary">
        <div>
          <h2>Weekend Finder</h2>
          <p>
            Scan upcoming weekends for <strong>Friday → Saturday</strong> and{' '}
            <strong>Saturday → Sunday</strong> (1 night each).
          </p>
        </div>
        <div className="weekend-controls">
          <label className="inline-check">
            <input
              type="checkbox"
              checked={onlyOpen}
              onChange={(e) => onOnlyOpenChange(e.target.checked)}
            />
            Only weekends with openings
          </label>
          <label>
            Weeks ahead
            <select value={weeks} onChange={(e) => onWeeksChange(Number(e.target.value))}>
              {[4, 6, 8, 10, 12].map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="primary" onClick={onRefresh} disabled={loading}>
            {loading ? 'Scanning…' : 'Scan weekends'}
          </button>
        </div>
      </div>

      {loading && !weekends.length && (
        <p className="weekend-progress">
          Checking each weekend — this takes about {weeks * 2} seconds…
        </p>
      )}

      {!loading && filtered.length === 0 && (
        <EmptyState>No matching weekends with availability.</EmptyState>
      )}

      {filtered.length > 0 && (
        <div className="table-wrap">
          <table className="weekend-table">
            <thead>
              <tr>
                <th>Weekend</th>
                <th>
                  <span className="col-title">Friday → Saturday</span>
                  <span className="col-sub">1 night</span>
                </th>
                <th>
                  <span className="col-title">Saturday → Sunday</span>
                  <span className="col-sub">1 night</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((block) => (
                <tr key={block.friday}>
                  <td className="weekend-label">
                    <strong>{block.label}</strong>
                  </td>
                  <td>
                    <TripCell
                      trip={tripByType(block, 'fri-sat')}
                      onSelect={() =>
                        onSelectTrip(
                          tripByType(block, 'fri-sat').arrival,
                          1,
                          'fri-sat',
                        )
                      }
                    />
                  </td>
                  <td>
                    <TripCell
                      trip={tripByType(block, 'sat-sun')}
                      onSelect={() =>
                        onSelectTrip(
                          tripByType(block, 'sat-sun').arrival,
                          1,
                          'sat-sun',
                        )
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="hint">Click a cell to view available sites for that trip.</p>
    </section>
  );
}