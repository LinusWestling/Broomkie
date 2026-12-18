import assert from 'node:assert/strict';
import test from 'node:test';
import { selectRoom } from '../backend/bookings/domain/selectRoom.ts';

const rooms = [
  { id: 'a', name: 'Aspen', capacity: 6 },
  { id: 'b', name: 'Birch', capacity: 4 },
  { id: 'c', name: 'Cedar', capacity: 4 },
  { id: 'd', name: 'Dogwood', capacity: 2 },
];
const request = { start: 540, end: 600, attendees: 3 };

test('chooses the smallest fit and keeps input order for ties', () => {
  assert.equal(selectRoom(rooms, [], request)?.id, 'b');
});

test('rejects overlaps at either end and uses the next room that fits', () => {
  const busy = [
    { roomId: 'b', start: 510, end: 570 },
    { roomId: 'c', start: 570, end: 630 },
  ];
  assert.equal(selectRoom(rooms, busy, request)?.id, 'a');
});

test('allows back-to-back bookings', () => {
  const adjacent = [
    { roomId: 'b', start: 480, end: 540 },
    { roomId: 'b', start: 600, end: 660 },
  ];
  assert.equal(selectRoom(rooms, adjacent, request)?.id, 'b');
});

test('returns no room when every suitable room is occupied', () => {
  const busy = [
    { roomId: 'a', start: 540, end: 600 },
    { roomId: 'b', start: 480, end: 660 },
    { roomId: 'c', start: 540, end: 570 },
  ];
  assert.equal(selectRoom(rooms, busy, request), undefined);
});

test('rejects invalid group sizes, insufficient capacity and empty intervals', () => {
  for (const attendees of [0, -1, 1.5, 7]) {
    assert.equal(selectRoom(rooms, [], { ...request, attendees }), undefined);
  }
  assert.equal(selectRoom(rooms, [], { ...request, end: request.start }), undefined);
});
