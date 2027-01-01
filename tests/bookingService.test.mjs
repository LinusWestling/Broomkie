import assert from 'node:assert/strict';
import test from 'node:test';
import { createBookingService } from '../backend/bookings/application/bookingService.ts';

const now = () => new Date('2026-03-23T14:00Z'); // 15:00 in Stockholm
const request = {
  duration: 60,
  attendees: 4,
  date: '2026-03-23',
  start: 960,
  bookedBy: { kind: 'guest', alias: '  Team A  ' },
};

const bookable = ({ slots }) =>
  Object.fromEntries(slots.filter((s) => s.longest).map((s) => [s.start, s.longest]));

test('one load covers two weeks, with the longest booking per half hour', async () => {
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
  const days = await api.findAvailability({ attendees: 4 });
  assert.equal(loads, 1);
  assert.equal(days.length, 11);
  assert.equal(days[0].date, '2026-03-23');
  assert.equal(days[0].slots.length, 20);
  assert.deepEqual(bookable(days[0]), { 900: 30, 960: 120, 990: 90, 1020: 60, 1050: 30 });
  assert.equal(days[1].date, '2026-03-24');
  assert.ok(days[1].slots.every(({ longest }) => longest > 0));

  // The two-seat room stays free, so a pair can book straight through.
  const [pair] = await api.findAvailability({ attendees: 2 });
  assert.deepEqual(bookable(pair), { 900: 120, 930: 120, 960: 120, 990: 90, 1020: 60, 1050: 30 });
});

test('never joins two rooms into one longer booking', async () => {
  const api = createBookingService(
    {
      async loadDays() {
        return {
          rooms: [
            { id: 'a', capacity: 4 },
            { id: 'b', capacity: 4 },
          ],
          reservations: [
            { roomId: 'a', date: request.date, start: 990, end: 1080 },
            { roomId: 'b', date: request.date, start: 900, end: 990 },
          ],
        };
      },
    },
    now,
  );
  const [today] = await api.findAvailability({ attendees: 4 });
  assert.deepEqual(bookable(today), { 900: 90, 930: 60, 960: 30, 990: 90, 1020: 60, 1050: 30 });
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

  assert.ok(bookable((await api.findAvailability({ attendees: 4 }))[0])[request.start]);
  time = new Date('2026-03-23T15:00:01Z');
  assert.deepEqual(await api.bookRoom(request), { status: 'invalid' });
  assert.ok(!bookable((await api.findAvailability({ attendees: 4 }))[0])[request.start]);
});
