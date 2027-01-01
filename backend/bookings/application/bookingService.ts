import type { BookingApi } from '../../../shared/bookingApi.ts';
import type { BookingRepository } from './bookingRepository.ts';
import { allowedStartTimes, bookingDates } from '../domain/bookingTimes.ts';
import { selectRoom } from '../domain/selectRoom.ts';

export function createBookingService(
  repository: BookingRepository,
  now = () => new Date(),
): BookingApi {
  return {
    async findAvailability({ duration, attendees }) {
      const time = now();
      const dates = bookingDates(time);
      const { rooms, reservations } = await repository.loadDays(dates[0], dates[dates.length - 1]);

      return dates.map((date) => {
        const booked = reservations.filter((reservation) => reservation.date === date);
        const starts = allowedStartTimes(date, duration, time).filter((start) =>
          selectRoom(rooms, booked, { start, end: start + duration, attendees }),
        );
        return { date, starts };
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
