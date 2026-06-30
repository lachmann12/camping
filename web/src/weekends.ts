export type WeekendTripType = 'fri-sat' | 'sat-sun' | 'fri-sun';

export interface WeekendTripPreset {
  type: WeekendTripType;
  label: string;
  description: string;
  nights: number;
}

export const WEEKEND_PRESETS: WeekendTripPreset[] = [
  {
    type: 'fri-sat',
    label: 'Friday → Saturday',
    description: '1 night · arrive Friday, leave Saturday',
    nights: 1,
  },
  {
    type: 'sat-sun',
    label: 'Saturday → Sunday',
    description: '1 night · arrive Saturday, leave Sunday',
    nights: 1,
  },
  {
    type: 'fri-sun',
    label: 'Friday → Sunday',
    description: '2 nights · arrive Friday, leave Sunday',
    nights: 2,
  },
];

function parseIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

function toIso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(iso: string, days: number): string {
  const d = parseIso(iso);
  d.setDate(d.getDate() + days);
  return toIso(d);
}

export function todayIso(): string {
  return toIso(new Date());
}

export function nextFridayIso(fromIso?: string): string {
  const start = fromIso ?? todayIso();
  const d = parseIso(start);
  if (d.getDay() === 5) return start;
  let diff = (5 - d.getDay() + 7) % 7;
  if (diff === 0) diff = 7;
  d.setDate(d.getDate() + diff);
  return toIso(d);
}

export function nextSaturdayIso(fromIso?: string): string {
  const start = fromIso ?? todayIso();
  const d = parseIso(start);
  if (d.getDay() === 6) return start;
  let diff = (6 - d.getDay() + 7) % 7;
  if (diff === 0) diff = 7;
  d.setDate(d.getDate() + diff);
  return toIso(d);
}

export function arrivalForTrip(
  tripType: WeekendTripType,
  anchorFriday?: string,
): { arrival: string; nights: number; departure: string } {
  const friday = anchorFriday ?? nextFridayIso();
  const saturday = addDays(friday, 1);

  if (tripType === 'fri-sat') {
    return { arrival: friday, nights: 1, departure: saturday };
  }

  if (tripType === 'sat-sun') {
    return {
      arrival: saturday,
      nights: 1,
      departure: addDays(saturday, 1),
    };
  }

  return { arrival: friday, nights: 2, departure: addDays(friday, 2) };
}

export function formatRange(arrival: string, departure: string): string {
  const fmt = (iso: string) =>
    parseIso(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  return `${fmt(arrival)} → ${fmt(departure)}`;
}