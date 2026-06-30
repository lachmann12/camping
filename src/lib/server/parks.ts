export interface Park {
  id: string;
  name: string;
  contractCode: string;
  parkId: number;
  baseUrl: string;
  staticCdn: string;
  slug: string;
  region: string;
}

export const PARKS: Park[] = [
  {
    id: "beaver-pond",
    name: "Beaver Pond State Park",
    contractCode: "NY",
    parkId: 392,
    baseUrl: "https://newyorkstateparks.reserveamerica.com",
    staticCdn: "https://newyorkstateparks-pl.static.reserveamerica.com",
    slug: "beaver-pond-state-park",
    region: "Harriman State Park, NY",
  },
];

export function getPark(parkId: number): Park | undefined {
  return PARKS.find((p) => p.parkId === parkId);
}

export function parkCampgroundUrl(park: Park): string {
  return `${park.baseUrl}/camping/${park.slug}/r/campgroundDetails.do?contractCode=${park.contractCode}&parkId=${park.parkId}`;
}

export function parkCalendarUrl(park: Park, params: Record<string, string>): string {
  const qs = new URLSearchParams(params);
  return `${park.baseUrl}/camping/${park.slug}/r/campsiteCalendar.do?${qs}`;
}

export function campsiteDetailsUrl(park: Park, siteId: string): string {
  const qs = new URLSearchParams({
    contractCode: park.contractCode,
    parkId: String(park.parkId),
    siteId,
  });
  return `${park.baseUrl}/camping/${park.slug}/r/campsiteDetails.do?${qs}`;
}

export function svgFragmentUrl(park: Park, olAction: "getCampgroundMap" | "getIcons"): string {
  const qs = new URLSearchParams({
    olAction,
    contractCode: park.contractCode,
    parkId: String(park.parkId),
  });
  return `${park.baseUrl}/camping/${park.slug}/r/getSVGFragment.do?${qs}`;
}