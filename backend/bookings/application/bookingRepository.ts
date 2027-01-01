import type { BookingRequest, BookingResult } from '../../../shared/bookingApi.ts';
import type { Room, Reservation } from '../domain/selectRoom.ts';

export interface BookingRepository {
  // Both dates are included.
  loadDays(
    from: string,
    to: string,
  ): Promise<{ rooms: Room[]; reservations: (Reservation & { date: string })[] }>;

  // Select the smallest available room and insert the booking in one transaction.
  reserveIfAvailable(request: BookingRequest): Promise<BookingResult>;
}
