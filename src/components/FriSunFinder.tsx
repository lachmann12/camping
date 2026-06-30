'use client';

import CampIcon from './CampIcon';
import EmptyState from './EmptyState';
import SectionHeading from './SectionHeading';
import { friSunAvailabilityClass as availabilityClass } from '@/lib/availability';
import { formatRange } from '@/lib/weekends';
import type { WeekendBlock, WeekendTripResult } from '@/lib/types';

interface FriSunFinderProps {
  weekends: WeekendBlock[];
  weeks: number;
  loading: boolean;
  onlyOpen: boolean;
  onOnlyOpenChange: (v: boolean) => void;
  onWeeksChange: (w: number) => void;
  onRefresh: () => void;
  onSelectTrip: (arrival: string, nights: number) => void;
}

function friSunTrip(block: WeekendBlock): WeekendTripResult | undefined {
  return block.trips.find((t) => t.type === 'fri-sun');
}

export default function FriSunFinder({
  weekends,
  weeks,
  loading,
  onlyOpen,
  onOnlyOpenChange,
  onWeeksChange,
  onRefresh,
  onSelectTrip,
}: FriSunFinderProps) {
  const rows = weekends
    .map((block) => ({ block, trip: friSunTrip(block) }))
    .filter((row): row is { block: WeekendBlock; trip: WeekendTripResult } => !!row.trip);

  const filtered = onlyOpen ? rows.filter((r) => r.trip.availableCount > 0) : rows;

  return (
    <section className="card weekend-finder fri-sun-finder">
      <div className="summary weekend-summary">
        <SectionHeading icon="sleeping-bag" title="Friday → Sunday">
          <p>
            Full weekend stays — arrive <strong>Friday</strong>, leave <strong>Sunday</strong>{' '}
            (2 nights). Harder to book than single nights; this scan finds which weekends have
            openings.
          </p>
        </SectionHeading>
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
            <CampIcon name="sleeping-bag" size={18} />
            {loading ? 'Scanning…' : 'Scan weekends'}
          </button>
        </div>
      </div>

      {loading && !weekends.length && (
        <p className="weekend-progress">
          Checking full weekends — about {weeks} seconds…
        </p>
      )}

      {!loading && filtered.length === 0 && (
        <EmptyState>No Friday → Sunday openings in this range.</EmptyState>
      )}

      {filtered.length > 0 && (
        <ul className="fri-sun-list">
          {filtered.map(({ block, trip }) => {
            const cls = availabilityClass(trip.availableCount, trip.totalCount);
            const open = trip.availableCount > 0;
            return (
              <li key={block.friday}>
                <button
                  type="button"
                  className={`fri-sun-row ${cls}`}
                  disabled={!open}
                  onClick={() => open && onSelectTrip(trip.arrival, trip.nights)}
                >
                  <div className="fri-sun-dates">
                    <strong>{block.label}</strong>
                    <span>{formatRange(trip.arrival, trip.departure)}</span>
                  </div>
                  <div className="fri-sun-stats">
                    <span className="weekend-count">{trip.availableCount}</span>
                    <span className="weekend-of">/ {trip.totalCount} sites</span>
                  </div>
                  {open && <span className="fri-sun-cta">View sites →</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <p className="hint">Click a row to see which sites are free that full weekend.</p>
    </section>
  );
}