import test from 'node:test';
import assert from 'node:assert/strict';
import { bookingDays, findTimes, stockholmToday, timeLabel } from '../frontend/schedule.ts';

const friday = '2026-03-27';
const days = bookingDays(friday);
const query = { date: friday, attendees: 3, duration: 60 };

test('Stockholm dates cross weekends, clock changes and the inclusive two week limit', () => {
  assert.equal(stockholmToday(new Date('2026-03-29T22:30Z')), '2026-03-30');
  assert.equal(days[1], '2026-03-30');
  assert.equal(days.at(-1), '2026-04-10');
  assert.equal(timeLabel(510), '08:30');
});

test('today falls forward to the first free weekday, keeping the filters', async () => {
  const api = {
    async findAvailability({ date, attendees, duration }) {
      assert.equal(attendees, 3);
      assert.equal(duration, 60);
      return date === days[2] ? [540] : [];
    },
  };
  assert.deepEqual(await findTimes(api, query, days), { date: days[2], starts: [540] });
  assert.deepEqual(await findTimes(api, { ...query, date: days[1] }, days), {
    date: days[1],
    starts: [],
  });
});

test('a failed fallback day surfaces the error and can be found on retry', async () => {
  const failure = new Error('test availability read failed');
  const visited = [];
  let shouldFail = true;
  const api = {
    async findAvailability({ date }) {
      visited.push(date);
      if (date === days[1] && shouldFail) throw failure;
      return date === days[1] ? [540] : [];
    },
  };

  await assert.rejects(findTimes(api, query, days), (error) => error === failure);
  assert.deepEqual(visited, days.slice(0, 2));

  shouldFail = false;
  assert.deepEqual(await findTimes(api, query, days), { date: days[1], starts: [540] });
  assert.deepEqual(visited, [...days.slice(0, 2), ...days.slice(0, 2)]);
});
