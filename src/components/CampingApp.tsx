'use client';
import Image from 'next/image';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchMatrix, fetchParks, fetchSearch, fetchWeekendScan } from '@/lib/api';
import CampIcon from './CampIcon';
import EmptyState from './EmptyState';
import FriSunFinder from './FriSunFinder';
import SiteCard from './SiteCard';
import WeekendFinder from './WeekendFinder';
import {
  arrivalForTrip,
  formatRange,
  nextFridayIso,
  todayIso,
  WEEKEND_PRESETS,
  type WeekendTripType,
} from '@/lib/weekends';
import type {
  MatrixResponse,
  Park,
  SearchResponse,
  SiteAvailability,
  ViewMode,
  WeekendScanResponse,
} from '@/lib/types';


function addDays(iso: string, days: number): string {
  const d = new Date(iso + 'T12:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function CampingApp() {
  const [parks, setParks] = useState<Park[]>([]);
  const [park, setPark] = useState<Park | null>(null);
  const [mode, setMode] = useState<ViewMode>('weekends');
  const [startDate, setStartDate] = useState(todayIso());
  const [arrival, setArrival] = useState(nextFridayIso());
  const [nights, setNights] = useState(1);
  const [tripType, setTripType] = useState<WeekendTripType>('fri-sat');
  const [matrix, setMatrix] = useState<MatrixResponse | null>(null);
  const [search, setSearch] = useState<SearchResponse | null>(null);
  const [weekendScan, setWeekendScan] = useState<WeekendScanResponse | null>(null);
  const [friSunScan, setFriSunScan] = useState<WeekendScanResponse | null>(null);
  const [weekendWeeks, setWeekendWeeks] = useState(8);
  const [friSunWeeks, setFriSunWeeks] = useState(8);
  const [onlyOpenWeekends, setOnlyOpenWeekends] = useState(true);
  const [onlyOpenFriSun, setOnlyOpenFriSun] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchParks()
      .then((list) => {
        setParks(list);
        setPark(list[0] ?? null);
      })
      .catch((e) => setError(e.message));
  }, []);

  const loadMatrix = useCallback(async () => {
    if (!park) return;
    const data = await fetchMatrix(park.parkId, startDate);
    setMatrix(data);
    setSearch(null);
    setWeekendScan(null);
    setFriSunScan(null);
  }, [park, startDate]);

  const loadSearch = useCallback(async () => {
    if (!park) return;
    const data = await fetchSearch(park.parkId, arrival, nights);
    setSearch(data);
    setMatrix(null);
    setWeekendScan(null);
    setFriSunScan(null);
  }, [park, arrival, nights]);

  const loadWeekends = useCallback(async () => {
    if (!park) return;
    const data = await fetchWeekendScan(park.parkId, weekendWeeks);
    setWeekendScan(data);
    setMatrix(null);
    setSearch(null);
    setFriSunScan(null);
  }, [park, weekendWeeks]);

  const loadFriSun = useCallback(async () => {
    if (!park) return;
    const data = await fetchWeekendScan(park.parkId, friSunWeeks, ['fri-sun']);
    setFriSunScan(data);
    setMatrix(null);
    setSearch(null);
    setWeekendScan(null);
  }, [park, friSunWeeks]);

  const load = useCallback(async () => {
    if (!park) return;
    setLoading(true);
    setError(null);
    try {
      if (mode === 'matrix') await loadMatrix();
      else if (mode === 'search') await loadSearch();
      else if (mode === 'fri-sun') await loadFriSun();
      else await loadWeekends();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load availability');
    } finally {
      setLoading(false);
    }
  }, [park, mode, loadMatrix, loadSearch, loadWeekends, loadFriSun]);

  useEffect(() => {
    if (park) load();
  }, [park, mode, load]);

  const applyWeekendPreset = (type: WeekendTripType, fridayAnchor?: string) => {
    const trip = arrivalForTrip(type, fridayAnchor);
    setTripType(type);
    setArrival(trip.arrival);
    setNights(trip.nights);
    setMode('search');
  };

  const handleSelectWeekendTrip = (
    tripArrival: string,
    tripNights: number,
    type: WeekendTripType,
  ) => {
    setArrival(tripArrival);
    setNights(tripNights);
    setTripType(type);
    setMode('search');
  };

  const handleSelectFriSunTrip = (tripArrival: string, tripNights: number) => {
    setArrival(tripArrival);
    setNights(tripNights);
    setTripType('fri-sun');
    setMode('search');
  };

  const matrixDates = useMemo(() => {
    if (!matrix) return [];
    const labels = new Set<string>();
    matrix.sites.forEach((s) => s.slots.forEach((slot) => labels.add(slot.dateLabel)));
    return [...labels];
  }, [matrix]);

  const availableSearchSites = search?.sites.filter((s) => s.status === 'available') ?? [];
  const activeTrip = WEEKEND_PRESETS.find((p) => p.type === tripType);

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div className="header-brand">
            <Image
              src="/images/camping-scene.png"
              alt=""
              width={80}
              height={80}
              className="header-icon"
              priority
              aria-hidden="true"
            />
            <div>
              <p className="eyebrow">NY State Parks · Reserve America</p>
              <h1>Camping Availability</h1>
              <p className="subtitle">Find Friday & Saturday weekend openings</p>
            </div>
          </div>
          <div className="header-aside">
            {park && (
              <a
                className="external-link"
                href={`${park.baseUrl}/camping/${park.slug}/r/campgroundDetails.do?contractCode=${park.contractCode}&parkId=${park.parkId}`}
                target="_blank"
                rel="noreferrer"
              >
                Book on Reserve America →
              </a>
            )}
            <Image
              src="/images/bear-picnic.png"
              alt=""
              width={150}
              height={150}
              className="header-bear"
              priority
              aria-hidden="true"
            />
          </div>
        </div>
      </header>

      <main className="main">
        <section className="controls card">
          <div className="control-row">
            <label>
              <span className="label-with-icon">
                <CampIcon name="compass" size={18} />
                Campground
              </span>
              <select
                value={park?.parkId ?? ''}
                onChange={(e) => {
                  const p = parks.find((x) => x.parkId === Number(e.target.value));
                  setPark(p ?? null);
                }}
              >
                {parks.map((p) => (
                  <option key={p.id} value={p.parkId}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="mode-toggle" role="group" aria-label="View mode">
              <button
                type="button"
                className={mode === 'weekends' ? 'active' : ''}
                onClick={() => setMode('weekends')}
              >
                <CampIcon name="campfire" size={20} />
                Weekends
              </button>
              <button
                type="button"
                className={mode === 'fri-sun' ? 'active' : ''}
                onClick={() => setMode('fri-sun')}
              >
                <CampIcon name="sleeping-bag" size={20} />
                Fri → Sun
              </button>
              <button
                type="button"
                className={mode === 'search' ? 'active' : ''}
                onClick={() => setMode('search')}
              >
                <CampIcon name="compass" size={20} />
                Date Search
              </button>
              <button
                type="button"
                className={mode === 'matrix' ? 'active' : ''}
                onClick={() => setMode('matrix')}
              >
                <CampIcon name="tree" size={20} />
                2-Week Grid
              </button>
            </div>
          </div>

          <div className="weekend-presets">
            <span className="presets-label">
              <CampIcon name="backpack" size={18} />
              Quick weekend trips:
            </span>
            {WEEKEND_PRESETS.map((preset) => {
              const trip = arrivalForTrip(preset.type);
              const presetIcon =
                preset.type === 'fri-sat'
                  ? 'campfire'
                  : preset.type === 'sat-sun'
                    ? 'picnic-table'
                    : 'sleeping-bag';
              return (
                <button
                  key={preset.type}
                  type="button"
                  className={`preset-chip ${tripType === preset.type && mode === 'search' ? 'active' : ''}`}
                  onClick={() => applyWeekendPreset(preset.type)}
                  title={preset.description}
                >
                  <span className="preset-chip-row">
                    <CampIcon name={presetIcon} size={18} />
                    <span className="preset-name">{preset.label}</span>
                  </span>
                  <span className="preset-dates">{formatRange(trip.arrival, trip.departure)}</span>
                </button>
              );
            })}
            <button
              type="button"
              className="preset-chip subtle"
              onClick={() => applyWeekendPreset('fri-sat', addDays(nextFridayIso(), 7))}
            >
              <span className="preset-chip-row">
                <CampIcon name="campfire" size={18} />
                <span className="preset-name">Next Fri → Sat</span>
              </span>
              <span className="preset-dates">
                {formatRange(
                  arrivalForTrip('fri-sat', addDays(nextFridayIso(), 7)).arrival,
                  arrivalForTrip('fri-sat', addDays(nextFridayIso(), 7)).departure,
                )}
              </span>
            </button>
            <button
              type="button"
              className="preset-chip subtle"
              onClick={() => applyWeekendPreset('sat-sun', addDays(nextFridayIso(), 7))}
            >
              <span className="preset-chip-row">
                <CampIcon name="picnic-table" size={18} />
                <span className="preset-name">Next Sat → Sun</span>
              </span>
              <span className="preset-dates">
                {formatRange(
                  arrivalForTrip('sat-sun', addDays(nextFridayIso(), 7)).arrival,
                  arrivalForTrip('sat-sun', addDays(nextFridayIso(), 7)).departure,
                )}
              </span>
            </button>
            <button
              type="button"
              className={`preset-chip ${tripType === 'fri-sun' && mode === 'search' ? 'active' : ''}`}
              onClick={() => applyWeekendPreset('fri-sun')}
            >
              <span className="preset-chip-row">
                <CampIcon name="sleeping-bag" size={18} />
                <span className="preset-name">Fri → Sun</span>
              </span>
              <span className="preset-dates">
                {formatRange(
                  arrivalForTrip('fri-sun').arrival,
                  arrivalForTrip('fri-sun').departure,
                )}
              </span>
            </button>
          </div>

          {mode === 'matrix' && (
            <div className="control-row">
              <label>
                Window starts
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </label>
              <div className="nav-dates">
                <button type="button" onClick={() => setStartDate(addDays(startDate, -14))}>
                  ← 2 weeks
                </button>
                <button type="button" onClick={() => setStartDate(todayIso())}>
                  Today
                </button>
                <button type="button" onClick={() => setStartDate(addDays(startDate, 14))}>
                  2 weeks →
                </button>
              </div>
            </div>
          )}

          {mode === 'search' && (
            <div className="control-row">
              <label>
                Trip type
                <select
                  value={tripType}
                  onChange={(e) => {
                    const t = e.target.value as WeekendTripType;
                    applyWeekendPreset(t);
                  }}
                >
                  {WEEKEND_PRESETS.map((p) => (
                    <option key={p.type} value={p.type}>
                      {p.label} ({p.nights} night{p.nights > 1 ? 's' : ''})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Arrival
                <input
                  type="date"
                  value={arrival}
                  onChange={(e) => setArrival(e.target.value)}
                />
              </label>
              <label>
                Nights
                <input
                  type="number"
                  min={1}
                  max={14}
                  value={nights}
                  onChange={(e) => setNights(Number(e.target.value))}
                />
              </label>
              {activeTrip && (
                <p className="trip-hint">
                  {formatRange(arrival, addDays(arrival, nights))} · {activeTrip.description}
                </p>
              )}
            </div>
          )}

          {mode !== 'weekends' && mode !== 'fri-sun' && (
            <button type="button" className="primary" onClick={load} disabled={loading}>
              <CampIcon name="campfire" size={18} />
              {loading ? 'Loading…' : 'Refresh'}
            </button>
          )}
        </section>

        {error && <div className="error-banner">{error}</div>}

        {mode === 'weekends' && (
          <WeekendFinder
            weekends={weekendScan?.weekends ?? []}
            weeks={weekendWeeks}
            loading={loading}
            onlyOpen={onlyOpenWeekends}
            onOnlyOpenChange={setOnlyOpenWeekends}
            onWeeksChange={(w) => {
              setWeekendWeeks(w);
            }}
            onRefresh={load}
            onSelectTrip={handleSelectWeekendTrip}
          />
        )}

        {mode === 'fri-sun' && (
          <FriSunFinder
            weekends={friSunScan?.weekends ?? []}
            weeks={friSunWeeks}
            loading={loading}
            onlyOpen={onlyOpenFriSun}
            onOnlyOpenChange={setOnlyOpenFriSun}
            onWeeksChange={setFriSunWeeks}
            onRefresh={load}
            onSelectTrip={handleSelectFriSunTrip}
          />
        )}

        {matrix && mode === 'matrix' && (
          <section className="card">
            <div className="summary">
              <h2>{park?.name}</h2>
              <p>
                <strong>{matrix.availableCount}</strong> of {matrix.totalCount} sites have
                availability · showing sites {matrix.pageFrom}–{matrix.pageTo}
              </p>
            </div>

            {matrix.sites.length === 0 ? (
              <EmptyState>No availability data on this page.</EmptyState>
            ) : (
              <div className="table-wrap">
                <table className="matrix-table">
                  <thead>
                    <tr>
                      <th>Site</th>
                      <th>Loop</th>
                      <th>Max</th>
                      <th>Open dates (next 2 weeks)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {matrix.sites.map((site: SiteAvailability) => (
                      <tr key={site.siteId}>
                        <td className="site-name">{site.siteName}</td>
                        <td>{site.loop}</td>
                        <td>{site.maxPeople}</td>
                        <td>
                          <div className="date-chips">
                            {site.slots.length === 0 ? (
                              <span className="muted">—</span>
                            ) : (
                              site.slots.map((slot) => (
                                <a
                                  key={`${slot.siteId}-${slot.date}`}
                                  className="chip available"
                                  href={slot.bookUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  title={`Book ${slot.siteName} on ${slot.dateLabel}`}
                                >
                                  {slot.dateLabel}
                                </a>
                              ))
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {matrixDates.length > 0 && (
              <p className="hint">
                Click a date chip to open the booking page on Reserve America.
              </p>
            )}
          </section>
        )}

        {search && mode === 'search' && (
          <section className="card">
            <div className="summary">
              <h2>
                {park?.name} · {formatRange(arrival, addDays(arrival, nights))}
              </h2>
              <p>
                <strong>{search.availableCount}</strong> of {search.totalCount} sites available
                {activeTrip && <> · {activeTrip.label}</>}
              </p>
            </div>

            {availableSearchSites.length === 0 ? (
              <EmptyState>No sites available for this weekend trip.</EmptyState>
            ) : (
              <div className="site-grid">
                {availableSearchSites.map((site) => (
                  <SiteCard
                    key={site.siteId}
                    site={site}
                    parkId={park?.parkId ?? search.parkId}
                    parkImageUrl={search.parkImageUrl}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="footer">
        <div className="footer-icons" aria-hidden="true">
          <CampIcon name="tent" size={32} />
          <CampIcon name="campfire" size={32} />
          <CampIcon name="tree" size={32} />
        </div>
        <p>
          Data from Reserve America HTML endpoints · see{' '}
          <code>docs/reserve-america-api.md</code> in the repo
        </p>
      </footer>
    </div>
  );
}

export default CampingApp;