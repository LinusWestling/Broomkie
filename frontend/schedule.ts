import type { AvailabilityQuery, BookingApi } from '../shared/bookingApi.ts';

export function stockholmToday(now: Date) {
  return now.toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' });
}

export function bookingDays(today: string) {
  const day = new Date(today + 'T00:00:00Z');
  const dates: string[] = [];
  for (let offset = 0; offset <= 14; offset++) {
    if (offset === 0 || ![0, 6].includes(day.getUTCDay()))
      dates.push(day.toISOString().slice(0, 10));
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return dates;
}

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

export async function findTimes(api: BookingApi, query: AvailabilityQuery, days: string[]) {
  // Only suggest another day when browsing today. Keep explicitly selected dates in place.
  const dates = query.date === days[0] ? days : [query.date];
  for (const date of dates) {
    const starts = await api.findAvailability({ ...query, date });
    if (starts.length) return { date, starts };
  }
  return { date: query.date, starts: [] };
}
