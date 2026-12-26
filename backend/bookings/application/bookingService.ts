import type { AvailabilityQuery, BookingApi } from '../../../shared/bookingApi.ts';
import type { BookingRepository } from './bookingRepository.ts';
import { allowedStartTimes } from '../domain/bookingTimes.ts';
import { selectRoom } from '../domain/selectRoom.ts';

export function createBookingService(
  repository: BookingRepository,
  now = () => new Date(),
): BookingApi {
  function startsFor(query: AvailabilityQuery) {
    return allowedStartTimes(query.date, query.duration, now());
  }

  return {
    async findAvailability(query) {
      const starts = startsFor(query);
      if (!starts.length) return [];

      const { rooms, reservations } = await repository.loadDay(query.date);
      return starts.filter((start) =>
        selectRoom(rooms, reservations, {
          start,
          end: start + query.duration,
          attendees: query.attendees,
        }),
      );
    },

    async bookRoom(request) {
      const { start, attendees, bookedBy } = request;
      const alias = bookedBy.alias.trim();
      if (
        !alias ||
        !Number.isInteger(attendees) ||
        attendees < 1 ||
        !startsFor(request).includes(start)
      ) {
        return { status: 'invalid' };
      }

      return repository.reserveIfAvailable({ ...request, bookedBy: { ...bookedBy, alias } });
    },
  };
}
