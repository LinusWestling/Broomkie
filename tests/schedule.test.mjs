import test from 'node:test';
import assert from 'node:assert/strict';
import { dayToShow, timeLabel } from '../frontend/schedule.ts';

const friday = { date: '2026-03-27', starts: [] };
const monday = { date: '2026-03-30', starts: [] };
const tuesday = { date: '2026-03-31', starts: [540] };
const days = [friday, monday, tuesday];

test('formats minutes as a padded clock time', () => {
  assert.equal(timeLabel(510), '08:30');
});

test('today falls forward to the first day with free times', () => {
  assert.equal(dayToShow(days), tuesday);
  assert.equal(dayToShow(days, friday.date), tuesday);
  const open = { ...friday, starts: [960] };
  assert.equal(dayToShow([open, monday, tuesday]), open);
  assert.equal(dayToShow([friday, monday]), friday);
});

test('a selected later day stays in place, but a past one counts as today', () => {
  assert.equal(dayToShow(days, monday.date), monday);
  assert.equal(dayToShow(days, '2026-03-26'), tuesday);
});
