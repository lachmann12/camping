import type {
  MatrixResponse,
  Park,
  SearchResponse,
  SiteDetails,
  SiteMapSvg,
  WeekendScanResponse,
  WeekendTripType,
} from './types';

const API_BASE = '/api';

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json();
}

export function fetchParks(): Promise<Park[]> {
  return getJson('/parks');
}

export function fetchMatrix(
  parkId: number,
  startDate: string,
  startIdx = 0,
): Promise<MatrixResponse> {
  const qs = new URLSearchParams({
    parkId: String(parkId),
    startDate,
    startIdx: String(startIdx),
  });
  return getJson(`/availability/matrix?${qs}`);
}

export function fetchSearch(
  parkId: number,
  arrival: string,
  nights: number,
): Promise<SearchResponse> {
  const qs = new URLSearchParams({
    parkId: String(parkId),
    arrival,
    nights: String(nights),
  });
  return getJson(`/availability/search?${qs}`);
}

export function fetchWeekendScan(
  parkId: number,
  weeks = 8,
  trips?: WeekendTripType[],
): Promise<WeekendScanResponse> {
  const qs = new URLSearchParams({
    parkId: String(parkId),
    weeks: String(weeks),
  });
  if (trips?.length) qs.set('trips', trips.join(','));
  return getJson(`/availability/weekends?${qs}`);
}

export function fetchSiteDetails(parkId: number, siteId: string): Promise<SiteDetails> {
  const qs = new URLSearchParams({ parkId: String(parkId) });
  return getJson(`/sites/${siteId}/details?${qs}`);
}

export function fetchParkMap(parkId: number): Promise<SiteMapSvg> {
  return getJson(`/parks/${parkId}/map`);
}