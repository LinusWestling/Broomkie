import { durations, slotMinutes, type DayAvailability, type Slot } from '../shared/bookingApi.ts';

const longestBooking = Math.max(...durations);

function weekday(date: string, style: 'short' | 'long') {
  return new Date(date + 'T00:00:00Z').toLocaleDateString('en-GB', {
    weekday: style,
    timeZone: 'UTC',
  });
}

// Tue 5
export function dayLabel(date: string) {
  return `${weekday(date, 'short')} ${Number(date.slice(8))}`;
}

// Tue 5 Jan
export function dateLabel(date: string) {
  const month = new Date(date + 'T00:00:00Z').toLocaleDateString('en-GB', {
    month: 'short',
    timeZone: 'UTC',
  });
  return `${dayLabel(date)} ${month}`;
}

export function weekdayLabel(date: string) {
  return weekday(date, 'long');
}

// 01/05 for 5 January
export function shortDate(date: string) {
  return date.slice(5).replace('-', '/');
}

export function timeLabel(minutes: number) {
  return [Math.floor(minutes / 60), minutes % 60].map((n) => String(n).padStart(2, '0')).join(':');
}

export type Card = { start: number; end: number; available: boolean };

// One row per hour. An hour is a single card when one room is free throughout or nothing is free.
// Otherwise it splits into halves, including when each half is only free in a different room.
export function hourRows(slots: Slot[]): Card[][] {
  const rows: Card[][] = [];
  for (let i = 0; i + 1 < slots.length; i += 2) {
    const [first, second] = [slots[i], slots[i + 1]];
    const end = second.start + slotMinutes;
    const wholeHour = first.longest >= 2 * slotMinutes;
    if (wholeHour || (!first.longest && !second.longest)) {
      rows.push([{ start: first.start, end, available: wholeHour }]);
    } else {
      rows.push([
        { start: first.start, end: second.start, available: first.longest > 0 },
        { start: second.start, end, available: second.longest > 0 },
      ]);
    }
  }
  return rows;
}

// Open on the first day with a free time. Later days start from the top.
export function openingPosition(days: DayAvailability[]) {
  const day = days.findIndex(({ slots }) => slots.some(({ longest }) => longest));
  if (day < 0) return { day: 0, row: 0 };
  const row = day ? 0 : hourRows(days[0].slots).findIndex((row) => row.some((c) => c.available));
  return { day, row };
}

export function longestFrom(slots: Slot[], start: number) {
  return slots.find((slot) => slot.start === start)?.longest ?? 0;
}

export type TimeOption = { time: number; available: boolean };

// Both lists begin one step before the current value.
export function fromOptions(slots: Slot[], from: number): TimeOption[] {
  return slots
    .filter(({ start }) => start >= from - slotMinutes)
    .map(({ start, longest }) => ({ time: start, available: longest > 0 }));
}

export function toOptions(slots: Slot[], from: number, to: number): TimeOption[] {
  const longest = longestFrom(slots, from);
  return slots
    .map(({ start }) => start + slotMinutes)
    .filter((end) => end > from && end >= to - slotMinutes && end <= from + longestBooking)
    .map((end) => ({ time: end, available: end - from <= longest }));
}
