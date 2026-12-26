import type { BookingRequest, BookingResult } from '../../../shared/bookingApi.ts';
import type { Room, Reservation } from '../domain/selectRoom.ts';

export interface BookingRepository {
  loadDay(date: string): Promise<{ rooms: Room[]; reservations: Reservation[] }>;

  // Select the smallest available room and insert the booking in one transaction.
  reserveIfAvailable(request: BookingRequest): Promise<BookingResult>;
}
