import assert from 'node:assert/strict';
import test from 'node:test';
import { createBookingService } from '../backend/bookings/application/bookingService.ts';

const now = () => new Date('2026-03-23T14:00Z'); // 15:00 in Stockholm
const query = { date: '2026-03-23', duration: 60, attendees: 4 };
const request = { ...query, start: 960, bookedBy: { kind: 'guest', alias: '  Team A  ' } };

test('returns each start once, only when a suitable room is free for the full hour', async () => {
  const api = createBookingService(
    {
      async loadDay(date) {
        assert.equal(date, query.date);
        return {
          rooms: [
            { id: 'a', capacity: 4 },
            { id: 'b', capacity: 2 },
          ],
          reservations: [{ roomId: 'a', start: 930, end: 960 }],
        };
      },
    },
    now,
  );
  assert.deepEqual(await api.findAvailability(query), [960, 990, 1020]);
  assert.deepEqual(await api.findAvailability(request), [960, 990, 1020]);
  assert.deepEqual(
    await api.findAvailability({ ...query, attendees: 2 }),
    [900, 930, 960, 990, 1020],
  );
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
      async loadDay() {
        return { rooms: [{ id: 'a', capacity: 4 }], reservations: [] };
      },
      async reserveIfAvailable() {
        assert.fail('an expired slot must not reach storage');
      },
    },
    () => time,
  );

  assert.ok((await api.findAvailability(query)).includes(request.start));
  time = new Date('2026-03-23T15:00:01Z');
  assert.deepEqual(await api.bookRoom(request), { status: 'invalid' });
  assert.ok(!(await api.findAvailability(query)).includes(request.start));
});
