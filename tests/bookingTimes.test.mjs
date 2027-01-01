import assert from 'node:assert/strict';
import test from 'node:test';
import { allowedStartTimes, bookingDates } from '../backend/bookings/domain/bookingTimes.ts';

const monday = '2026-03-23';
const early = new Date('2026-03-23T06:00:00Z');

test('only half-hour starts that fit completely between 08:00 and 18:00', () => {
  for (const duration of [30, 60, 90, 120]) {
    const starts = allowedStartTimes(monday, duration, early);
    assert.equal(starts[0], 480);
    assert.equal(starts.at(-1) + duration, 1080);
    assert.ok(starts.every((start, i) => start === 480 + i * 30));
  }
});

test('rejects unsupported durations, invalid dates and weekends', () => {
  for (const duration of [0, 45, 150]) {
    assert.deepEqual(allowedStartTimes(monday, duration, early), []);
  }
  for (const date of ['invalid', '2026-03-32', '2026-03-28', '2026-03-29']) {
    assert.deepEqual(allowedStartTimes(date, 60, early), []);
  }
  assert.deepEqual(allowedStartTimes('2026-02-30', 60, new Date('2026-03-01T10:00Z')), []);
});

test('the last start is allowed exactly on time and expires immediately afterwards', () => {
  const last = new Date('2026-03-23T16:00:00Z'); // 17:00 in Stockholm
  assert.deepEqual(allowedStartTimes(monday, 60, last), [1020]);
  assert.deepEqual(allowedStartTimes(monday, 60, new Date(last.getTime() + 1)), []);
});

test('uses Stockholm summer time for same-day bookings', () => {
  const now = new Date('2026-06-22T07:01:00Z');
  assert.equal(allowedStartTimes('2026-06-22', 60, now)[0], 570);
});

test('includes day 14 across both clock changes, but excludes past dates and day 15', () => {
  for (const [now, day14, day15] of [
    ['2026-03-22T23:00Z', '2026-04-06', '2026-04-07'],
    ['2026-10-18T22:00Z', '2026-11-02', '2026-11-03'],
  ]) {
    assert.equal(allowedStartTimes(day14, 60, new Date(now))[0], 480);
    assert.deepEqual(allowedStartTimes(day15, 60, new Date(now)), []);
  }
  assert.deepEqual(allowedStartTimes('2026-03-20', 60, early), []);
});

test('lists today through day 14 in Stockholm, skipping later weekends', () => {
  const dates = bookingDates(new Date('2026-03-26T23:30Z')); // Friday 00:30 in Stockholm
  assert.equal(dates[0], '2026-03-27');
  assert.equal(dates[1], '2026-03-30');
  assert.equal(dates.at(-1), '2026-04-10');
  assert.equal(dates.length, 11);

  // Summer time began that day. Today stays first on a weekend.
  assert.deepEqual(bookingDates(new Date('2026-03-29T10:00Z')).slice(0, 2), [
    '2026-03-29',
    '2026-03-30',
  ]);
});
