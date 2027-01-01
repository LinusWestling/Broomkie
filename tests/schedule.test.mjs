import test from 'node:test';
import assert from 'node:assert/strict';
import { aliases, randomAlias } from '../frontend/aliases.ts';
import {
  dateLabel,
  dayLabel,
  fromOptions,
  hourRows,
  openingPosition,
  shortDate,
  timeLabel,
  toOptions,
  weekdayLabel,
} from '../frontend/schedule.ts';

// One entry per half hour from 08:00.
const slots = (...longest) => longest.map((value, i) => ({ start: 480 + i * 30, longest: value }));
const show = (options) => options.map((o) => timeLabel(o.time) + (o.available ? '' : ' x'));

test('formats times and dates for the columns, popup and toast', () => {
  assert.equal(timeLabel(510), '08:30');
  assert.equal(dayLabel('2027-01-05'), 'Tue 5');
  assert.equal(dateLabel('2027-01-05'), 'Tue 5 Jan');
  assert.equal(weekdayLabel('2027-01-05'), 'Tuesday');
  assert.equal(shortDate('2027-01-05'), '01/05');
});

test('an hour is one card when it is fully free or fully taken', () => {
  assert.deepEqual(hourRows(slots(60, 30, 0, 0)), [
    [{ start: 480, end: 540, available: true }],
    [{ start: 540, end: 600, available: false }],
  ]);
});

test('an hour splits when only half is free, or when no single room covers both halves', () => {
  const split = (longest) => hourRows(slots(...longest))[0].map((card) => card.available);
  assert.deepEqual(split([30, 0]), [true, false]);
  assert.deepEqual(split([0, 120]), [false, true]);
  assert.deepEqual(split([30, 60]), [true, true]);
  assert.deepEqual(hourRows(slots(0, 30))[0], [
    { start: 480, end: 510, available: false },
    { start: 510, end: 540, available: true },
  ]);
});

test('opens on the first free hour today, or at the top of the next free day', () => {
  const day = (...longest) => ({ date: '2027-01-05', slots: slots(...longest) });
  const full = day(0, 0, 0, 0);
  assert.deepEqual(openingPosition([day(0, 0, 0, 30), full]), { day: 0, row: 1 });
  assert.deepEqual(openingPosition([full, full, day(0, 0, 60, 30)]), { day: 2, row: 0 });
  assert.deepEqual(openingPosition([full, full]), { day: 0, row: 0 });
});

test('the From list starts 30 minutes earlier and marks unavailable starts', () => {
  const day = slots(120, 0, 60, 30);
  assert.deepEqual(show(fromOptions(day, 540)), ['08:30 x', '09:00', '09:30']);
  assert.deepEqual(show(fromOptions(day, 480)), ['08:00', '08:30 x', '09:00', '09:30']);
});

test('the To list starts 30 minutes earlier, stays after From and stops at two hours', () => {
  const day = slots(90, 90, 60, 30, 0, 30);
  assert.deepEqual(show(toOptions(day, 480, 540)), ['08:30', '09:00', '09:30', '10:00 x']);
  assert.deepEqual(show(toOptions(day, 480, 510)), ['08:30', '09:00', '09:30', '10:00 x']);
  assert.deepEqual(show(toOptions(day, 480, 570)), ['09:00', '09:30', '10:00 x']);
  assert.deepEqual(show(toOptions(day, 630, 660)), ['11:00']);
});

test('a new random alias always differs from the current one', () => {
  assert.equal(new Set(aliases).size, 16);
  for (const alias of aliases) {
    const next = randomAlias(alias);
    assert.ok(aliases.includes(next));
    assert.notEqual(next, alias);
  }
});
