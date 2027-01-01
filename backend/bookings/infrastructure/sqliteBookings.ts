import type { SQLiteDatabase } from 'expo-sqlite';
import type { BookingRepository } from '../application/bookingRepository.ts';
import { selectRoom, type Reservation, type Room } from '../domain/selectRoom.ts';

type Database = Pick<SQLiteDatabase, 'execSync' | 'getAllSync' | 'runSync'>;

export function createSQLiteBookings(db: Database): BookingRepository {
  db.execSync(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 50;
    CREATE TABLE IF NOT EXISTS rooms (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, capacity INTEGER NOT NULL
    );
    INSERT OR IGNORE INTO rooms (id, name, capacity) VALUES
      ('1', 'Aspen', 2), ('2', 'Birch', 4), ('3', 'Cedar', 4),
      ('4', 'Elm', 6), ('5', 'Oak', 8), ('6', 'Pine', 12);

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY,
      roomId TEXT NOT NULL REFERENCES rooms(id),
      date TEXT NOT NULL,
      start INTEGER NOT NULL,
      end INTEGER NOT NULL,
      attendees INTEGER NOT NULL,
      alias TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS bookings_date ON bookings(date);
  `);

  function readDays(from: string, to: string) {
    return {
      rooms: db.getAllSync<Room>('SELECT id, name, capacity FROM rooms ORDER BY id'),
      reservations: db.getAllSync<Reservation & { date: string }>(
        'SELECT roomId, date, start, end FROM bookings WHERE date BETWEEN ? AND ?',
        from,
        to,
      ),
    };
  }

  return {
    async loadDays(from, to) {
      return readDays(from, to);
    },

    async reserveIfAvailable({ date, start, duration, attendees, bookedBy }) {
      // Take the write lock before reading. Keep this short transaction free of awaits.
      let started = false;
      try {
        db.execSync('BEGIN IMMEDIATE');
        started = true;
        const { rooms, reservations } = readDays(date, date);
        const end = start + duration;
        const room = selectRoom(rooms, reservations, { start, end, attendees });
        if (!room) {
          db.execSync('ROLLBACK');
          return { status: 'unavailable' };
        }
        const { lastInsertRowId } = db.runSync(
          'INSERT INTO bookings (roomId, date, start, end, attendees, alias) VALUES (?, ?, ?, ?, ?, ?)',
          room.id,
          date,
          start,
          end,
          attendees,
          bookedBy.alias,
        );
        db.execSync('COMMIT');
        return { status: 'booked', bookingId: lastInsertRowId, roomName: room.name };
      } catch (error) {
        if (started) db.execSync('ROLLBACK');
        if (/SQLITE_BUSY|database is locked/i.test(String(error))) return { status: 'busy' };
        throw error;
      }
    },
  };
}
