import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { createBookingService } from '../backend/bookings/application/bookingService.ts';
import { createSQLiteBookings } from '../backend/bookings/infrastructure/sqliteBookings.ts';

const request = {
  date: '2026-03-23',
  start: 540,
  duration: 60,
  attendees: 12,
  bookedBy: { kind: 'guest', alias: "O'Brien" },
};

// Run the Expo adapter's SQL against real SQLite without a native device.
function connect(t, path = ':memory:') {
  const db = new DatabaseSync(path);
  t.after(() => db.close());
  const repository = createSQLiteBookings({
    execSync: (sql) => db.exec(sql),
    getAllSync: (sql, ...args) => db.prepare(sql).all(...args),
    runSync: (sql, ...args) => ({ lastInsertRowId: db.prepare(sql).run(...args).lastInsertRowid }),
  });
  const api = createBookingService(repository, () => new Date('2026-03-23T06:00Z'));
  return { db, repository, api };
}

test('assigns the smallest free room, keeps adjacent times and separates days', async (t) => {
  const { api, repository } = connect(t);
  const group = { ...request, attendees: 4 };
  assert.deepEqual(await api.bookRoom(group), {
    status: 'booked',
    bookingId: 1,
    roomName: 'Birch',
  });
  assert.deepEqual(await api.bookRoom(group), {
    status: 'booked',
    bookingId: 2,
    roomName: 'Cedar',
  });
  const loaded = await repository.loadDays(request.date, request.date);
  assert.equal(loaded.rooms.length, 6);
  assert.deepEqual(Object.keys(loaded.reservations[0]).sort(), ['date', 'end', 'roomId', 'start']);

  await api.bookRoom(request);
  const [{ starts: times }, tuesday] = await api.findAvailability(request);
  assert.ok(times.includes(480) && times.includes(600));
  assert.ok(!times.includes(510) && !times.includes(540) && !times.includes(570));
  assert.equal(tuesday.date, '2026-03-24');
  assert.ok(tuesday.starts.includes(540));
});

test('two connections see busy during a write and unavailable after the last room is taken', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'broomkie-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const file = join(dir, 'test.db');
  const first = connect(t, file);
  const second = connect(t, file);
  assert.ok((await second.api.findAvailability(request))[0].starts.includes(request.start));
  first.db.exec('BEGIN IMMEDIATE');
  assert.deepEqual(await second.api.bookRoom(request), { status: 'busy' });
  first.db.exec('ROLLBACK');

  assert.deepEqual(await first.api.bookRoom(request), {
    status: 'booked',
    bookingId: 1,
    roomName: 'Pine',
  });
  assert.deepEqual(await second.api.bookRoom({ ...request, start: 570 }), {
    status: 'unavailable',
  });
  assert.ok(!(await second.api.findAvailability(request))[0].starts.includes(request.start));
  const rows = second.db.prepare('SELECT alias FROM bookings').all();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].alias, request.bookedBy.alias);
});

test('an insert failure rolls back the transaction and releases the lock', async (t) => {
  const { db, api } = connect(t);
  db.exec(
    "CREATE TRIGGER fail AFTER INSERT ON bookings BEGIN SELECT RAISE(FAIL, 'test failure'); END",
  );
  await assert.rejects(api.bookRoom(request), /test failure/);
  db.exec('DROP TRIGGER fail');
  assert.equal((await api.bookRoom(request)).status, 'booked');
});

test('loads an inclusive date range and sees new bookings immediately', async (t) => {
  const { repository, api } = connect(t);
  for (const date of ['2026-03-23', '2026-03-24', '2026-03-25', '2026-03-26']) {
    assert.equal((await api.bookRoom({ ...request, date })).status, 'booked');
  }
  const { reservations } = await repository.loadDays('2026-03-24', '2026-03-25');
  assert.deepEqual(reservations.map(({ date }) => date).sort(), ['2026-03-24', '2026-03-25']);

  const days = await api.findAvailability(request);
  assert.ok(days.slice(0, 4).every(({ starts }) => !starts.includes(request.start)));
  assert.ok(days[4].starts.includes(request.start));
});
