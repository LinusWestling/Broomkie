import { durations, type BookingApi } from '../../../shared/bookingApi.ts';
import type { BookingRepository } from './bookingRepository.ts';
import { allowedStartTimes, bookingDates, slotStarts } from '../domain/bookingTimes.ts';
import { selectRoom } from '../domain/selectRoom.ts';

export function createBookingService(
  repository: BookingRepository,
  now = () => new Date(),
): BookingApi {
  return {
    async findAvailability({ attendees }) {
      const time = now();
      const dates = bookingDates(time);
      const { rooms, reservations } = await repository.loadDays(dates[0], dates[dates.length - 1]);

      return dates.map((date) => {
        const booked = reservations.filter((reservation) => reservation.date === date);
        const longest = new Map<number, number>();
        // Durations ascend, so the last one that fits wins.
        for (const duration of durations) {
          for (const start of allowedStartTimes(date, duration, time)) {
            if (selectRoom(rooms, booked, { start, end: start + duration, attendees })) {
              longest.set(start, duration);
            }
          }
        }
        return {
          date,
          slots: slotStarts.map((start) => ({ start, longest: longest.get(start) ?? 0 })),
        };
      });
    },

    async bookRoom(request) {
      const { start, attendees, bookedBy } = request;
      const alias = bookedBy.alias.trim();
      if (
        !alias ||
        !Number.isInteger(attendees) ||
        attendees < 1 ||
        !allowedStartTimes(request.date, request.duration, now()).includes(start)
      ) {
        return { status: 'invalid' };
      }

      return repository.reserveIfAvailable({ ...request, bookedBy: { ...bookedBy, alias } });
    },
  };
}
