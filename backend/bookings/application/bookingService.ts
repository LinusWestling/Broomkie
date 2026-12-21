import type { BookingApi } from '../../../shared/bookingApi.ts';
import type { BookingRepository } from './bookingRepository.ts';
import { allowedStartTimes } from '../domain/bookingTimes.ts';
import { selectRoom } from '../domain/selectRoom.ts';

export function createBookingService(
  repository: BookingRepository,
  now = () => new Date(),
): BookingApi {
  return {
    async findAvailability({ date, duration, attendees }) {
      const starts = allowedStartTimes(date, duration, now());
      if (!starts.length) return [];

      const { rooms, reservations } = await repository.loadDay(date);
      return starts.filter((start) =>
        selectRoom(rooms, reservations, { start, end: start + duration, attendees }),
      );
    },

    async bookRoom(request) {
      const { date, duration, start, attendees, bookedBy } = request;
      const alias = bookedBy.alias.trim();
      if (
        !alias ||
        !Number.isInteger(attendees) ||
        attendees < 1 ||
        !allowedStartTimes(date, duration, now()).includes(start)
      ) {
        return { status: 'invalid' };
      }

      return repository.reserveIfAvailable({ ...request, bookedBy: { ...bookedBy, alias } });
    },
  };
}
