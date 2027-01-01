// Dates are Stockholm calendar dates (YYYY-MM-DD). All times and durations are in minutes.
export type AvailabilityQuery = {
  duration: number;
  attendees: number;
};

export type DayAvailability = { date: string; starts: number[] };

export type BookingRequest = AvailabilityQuery & {
  date: string;
  start: number;
  bookedBy: { kind: 'guest'; alias: string };
};

export type BookingResult =
  | { status: 'booked'; bookingId: number; roomName: string }
  | { status: 'invalid' | 'unavailable' | 'busy' };

export interface BookingApi {
  // Every bookable day from today through 14 days ahead. Today comes first, even on a weekend.
  findAvailability(query: AvailabilityQuery): Promise<DayAvailability[]>;
  bookRoom(request: BookingRequest): Promise<BookingResult>;
}
