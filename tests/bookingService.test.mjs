import assert from 'node:assert/strict';
import test from 'node:test';
import { createBookingService } from '../backend/bookings/application/bookingService.ts';

const now = () => new Date('2026-03-23T14:00Z'); // 15:00 in Stockholm
const query = { duration: 60, attendees: 4 };
const request = {
  ...query,
  date: '2026-03-23',
  start: 960,
  bookedBy: { kind: 'guest', alias: '  Team A  ' },
};

test('one load covers two weeks, with starts only when a suitable room is free', async () => {
  let loads = 0;
  const api = createBookingService(
    {
      async loadDays(from, to) {
        loads++;
        assert.deepEqual([from, to], ['2026-03-23', '2026-04-06']);
        return {
          rooms: [
            { id: 'a', capacity: 4 },
            { id: 'b', capacity: 2 },
          ],
          reservations: [{ roomId: 'a', date: request.date, start: 930, end: 960 }],
        };
      },
    },
    now,
  );
  const days = await api.findAvailability(query);
  assert.equal(loads, 1);
  assert.equal(days.length, 11);
  assert.deepEqual(days[0], { date: '2026-03-23', starts: [960, 990, 1020] });
  assert.equal(days[1].date, '2026-03-24');
  assert.equal(days[1].starts.length, 19);

  const [pair] = await api.findAvailability({ ...query, attendees: 2 });
  assert.deepEqual(pair.starts, [900, 930, 960, 990, 1020]);
});

test('rejects invalid bookings before calling storage', async () => {
  const api = createBookingService({}, now);
  for (const change of [
    { start: 870 },
    { start: 901 },
    { duration: 45 },
    { attendees: 0 },
    { attendees: 2.5 },
    { bookedBy: { kind: 'guest', alias: '   ' } },
  ]) {
    assert.deepEqual(await api.bookRoom({ ...request, ...change }), { status: 'invalid' });
  }
});

test('trims the alias and lets the atomic reservation decide whether the slot is still free', async () => {
  const api = createBookingService(
    {
      async reserveIfAvailable(booking) {
        assert.equal(booking.bookedBy.alias, 'Team A');
        return { status: 'unavailable' };
      },
    },
    now,
  );
  assert.deepEqual(await api.bookRoom(request), { status: 'unavailable' });
});

test('rejects a slot that expires while the guest reviews it', async () => {
  let time = new Date('2026-03-23T15:00:00Z'); // 16:00 in Stockholm
  const api = createBookingService(
    {
      async loadDays() {
        return { rooms: [{ id: 'a', capacity: 4 }], reservations: [] };
      },
      async reserveIfAvailable() {
        assert.fail('an expired slot must not reach storage');
      },
    },
    () => time,
  );

  assert.ok((await api.findAvailability(query))[0].starts.includes(request.start));
  time = new Date('2026-03-23T15:00:01Z');
  assert.deepEqual(await api.bookRoom(request), { status: 'invalid' });
  assert.ok(!(await api.findAvailability(query))[0].starts.includes(request.start));
});
