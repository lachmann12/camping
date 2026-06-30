export type AvailabilityLevel = 'none' | 'low' | 'medium' | 'high';

export function weekendAvailabilityClass(count: number, total: number): AvailabilityLevel {
  if (count === 0) return 'none';
  const ratio = count / total;
  if (ratio >= 0.25) return 'high';
  if (ratio >= 0.08) return 'medium';
  return 'low';
}

export function friSunAvailabilityClass(count: number, total: number): AvailabilityLevel {
  if (count === 0) return 'none';
  const ratio = count / total;
  if (ratio >= 0.2) return 'high';
  if (ratio >= 0.06) return 'medium';
  return 'low';
}