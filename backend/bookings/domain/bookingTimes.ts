import { durations, slotMinutes } from '../../../shared/bookingApi.ts';

const opens = 8 * 60;
const closes = 18 * 60;
const daysAhead = 14;

export const slotStarts = Array.from(
  { length: (closes - opens) / slotMinutes },
  (_, index) => opens + index * slotMinutes,
);

const stockholm = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Stockholm',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
  hourCycle: 'h23',
});

// Today through the last bookable day, skipping later weekends. Today is always first.
export function bookingDates(now: Date): string[] {
  const today = now.toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' });
  const day = new Date(today + 'T00:00:00Z');
  const dates: string[] = [];
  for (let offset = 0; offset <= daysAhead; offset++) {
    if (offset === 0 || !isWeekend(day)) dates.push(day.toISOString().slice(0, 10));
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return dates;
}

function isWeekend(day: Date) {
  return day.getUTCDay() === 0 || day.getUTCDay() === 6;
}

// Returns allowed starts in minutes after midnight, before checking room capacity or occupancy.
export function allowedStartTimes(date: string, duration: number, now: Date): number[] {
  if (!durations.some((minutes) => minutes === duration)) return [];

  const day = new Date(date + 'T00:00:00Z');
  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== date) return [];
  if (isWeekend(day)) return [];

  const local = Object.fromEntries(
    stockholm.formatToParts(now).map(({ type, value }) => [type, Number(value)]),
  );

  // Compare calendar dates at UTC midnight so 23- and 25-hour days still count as one day.
  const today = Date.UTC(local.year, local.month - 1, local.day);
  const daysUntil = (day.getTime() - today) / 86_400_000;
  if (daysUntil < 0 || daysUntil > daysAhead) return [];

  const currentMinute =
    local.hour * 60 + local.minute + local.second / 60 + now.getMilliseconds() / 60_000;
  return slotStarts.filter(
    (start) => start + duration <= closes && (daysUntil > 0 || start >= currentMinute),
  );
}
