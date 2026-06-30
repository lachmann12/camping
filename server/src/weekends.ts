import { fetchSearch } from "./reserveAmerica.js";

export type WeekendTripType = "fri-sat" | "sat-sun" | "fri-sun";

export interface WeekendTripDef {
  type: WeekendTripType;
  label: string;
  shortLabel: string;
  nights: number;
  arrivalDay: "friday" | "saturday";
}

const TRIP_DEFS: Record<WeekendTripType, WeekendTripDef> = {
  "fri-sat": {
    type: "fri-sat",
    label: "Friday → Saturday",
    shortLabel: "Fri night",
    nights: 1,
    arrivalDay: "friday",
  },
  "sat-sun": {
    type: "sat-sun",
    label: "Saturday → Sunday",
    shortLabel: "Sat night",
    nights: 1,
    arrivalDay: "saturday",
  },
  "fri-sun": {
    type: "fri-sun",
    label: "Friday → Sunday",
    shortLabel: "Full weekend",
    nights: 2,
    arrivalDay: "friday",
  },
};

/** Single-night weekend trips (Weekends tab). */
export const WEEKEND_TRIPS: WeekendTripDef[] = [TRIP_DEFS["fri-sat"], TRIP_DEFS["sat-sun"]];

function resolveTrips(tripTypes?: WeekendTripType[]): WeekendTripDef[] {
  if (!tripTypes?.length) return WEEKEND_TRIPS;
  return tripTypes.map((t) => TRIP_DEFS[t]);
}

export interface WeekendTripResult {
  type: WeekendTripType;
  label: string;
  arrival: string;
  departure: string;
  nights: number;
  availableCount: number;
  totalCount: number;
}

export interface WeekendBlock {
  friday: string;
  saturday: string;
  label: string;
  trips: WeekendTripResult[];
  bestAvailable: number;
}

export interface WeekendScanResult {
  parkId: number;
  weeks: number;
  scannedAt: string;
  weekends: WeekendBlock[];
}

function toIso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function parseIso(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

function addDaysDate(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function formatShort(iso: string): string {
  return parseIso(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

/** Upcoming Friday dates for the next `weeks` weekends. */
export function upcomingFridays(fromIso: string, weeks: number): string[] {
  const start = parseIso(fromIso);
  const fridays: string[] = [];
  const cursor = new Date(start);

  // Advance to next Friday (or today if Friday)
  while (cursor.getDay() !== 5) {
    cursor.setDate(cursor.getDate() + 1);
  }

  for (let i = 0; i < weeks; i++) {
    fridays.push(toIso(cursor));
    cursor.setDate(cursor.getDate() + 7);
  }

  return fridays;
}

function tripForFriday(fridayIso: string, def: WeekendTripDef): { arrival: string; departure: string } {
  const friday = parseIso(fridayIso);
  const saturday = addDaysDate(friday, 1);
  const sunday = addDaysDate(saturday, 1);

  switch (def.type) {
    case "fri-sat":
      return { arrival: fridayIso, departure: toIso(saturday) };
    case "sat-sun":
      return { arrival: toIso(saturday), departure: toIso(sunday) };
    case "fri-sun":
      return { arrival: fridayIso, departure: toIso(sunday) };
  }
}

const scanCache = new Map<string, { data: WeekendScanResult; expires: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000;

async function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function scanWeekends(
  parkId: number,
  weeks = 8,
  fromIso?: string,
  tripTypes?: WeekendTripType[],
): Promise<WeekendScanResult> {
  const start = fromIso ?? toIso(new Date());
  const tripsToScan = resolveTrips(tripTypes);
  const cacheKey = `${parkId}:${weeks}:${start}:${tripsToScan.map((t) => t.type).join(",")}`;
  const cached = scanCache.get(cacheKey);
  if (cached && Date.now() < cached.expires) {
    return cached.data;
  }

  const fridays = upcomingFridays(start, weeks);
  const weekends: WeekendBlock[] = [];

  for (const friday of fridays) {
    const saturday = toIso(addDaysDate(parseIso(friday), 1));
    const trips: WeekendTripResult[] = [];

    for (const def of tripsToScan) {
      const { arrival, departure } = tripForFriday(friday, def);
      const result = await fetchSearch(parkId, arrival, def.nights);
      trips.push({
        type: def.type,
        label: def.label,
        arrival,
        departure,
        nights: def.nights,
        availableCount: result.availableCount,
        totalCount: result.totalCount,
      });
      // Be polite to Reserve America
      await delay(400);
    }

    weekends.push({
      friday,
      saturday,
      label: `Week of ${formatShort(friday)}`,
      trips,
      bestAvailable: Math.max(...trips.map((t) => t.availableCount)),
    });
  }

  const data: WeekendScanResult = {
    parkId,
    weeks,
    scannedAt: new Date().toISOString(),
    weekends,
  };

  scanCache.set(cacheKey, { data, expires: Date.now() + CACHE_TTL_MS });
  return data;
}

/** Next occurrence of a weekday (0=Sun … 5=Fri, 6=Sat). */
export function nextWeekdayIso(fromIso: string, weekday: number): string {
  const d = parseIso(fromIso);
  let diff = (weekday - d.getDay() + 7) % 7;
  if (diff === 0) diff = 7;
  return toIso(addDaysDate(d, diff));
}

export function nextFridayIso(fromIso?: string): string {
  const start = fromIso ?? toIso(new Date());
  const d = parseIso(start);
  let diff = (5 - d.getDay() + 7) % 7;
  if (diff === 0 && d.getDay() !== 5) diff = 7;
  if (d.getDay() === 5) return start;
  return toIso(addDaysDate(d, diff === 0 ? 7 : diff));
}

export function nextSaturdayIso(fromIso?: string): string {
  return nextWeekdayIso(fromIso ?? toIso(new Date()), 6);
}