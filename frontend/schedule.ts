import type { DayAvailability } from '../shared/bookingApi.ts';

export function dateLabel(date: string) {
  return new Date(date + 'T00:00:00Z').toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

export function timeLabel(minutes: number) {
  return [Math.floor(minutes / 60), minutes % 60].map((n) => String(n).padStart(2, '0')).join(':');
}

// Only suggest another day when browsing today. Keep other selected dates in place.
// A missing or past selection counts as today.
export function dayToShow(days: DayAvailability[], selected?: string) {
  const [today] = days;
  const day = days.find(({ date }) => date === selected) ?? today;
  if (day !== today) return day;
  return days.find(({ starts }) => starts.length) ?? today;
}
