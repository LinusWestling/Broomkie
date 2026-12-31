import { openDatabaseSync } from 'expo-sqlite';
import { createBookingService } from './bookings/application/bookingService.ts';
import { createSQLiteBookings } from './bookings/infrastructure/sqliteBookings.ts';

export function createLocalBookingApi() {
  const database = openDatabaseSync('broomkie.db');
  return createBookingService(createSQLiteBookings(database));
}
