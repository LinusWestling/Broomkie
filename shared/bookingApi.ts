// Stockholm calendar date (YYYY-MM-DD). All times and durations are in minutes.
export type AvailabilityQuery = {
  date: string;
  duration: number;
  attendees: number;
};

export type BookingRequest = AvailabilityQuery & {
  start: number;
  bookedBy: { kind: 'guest'; alias: string };
};

export type BookingResult =
  | { status: 'booked'; bookingId: number; roomName: string }
  | { status: 'invalid' | 'unavailable' | 'busy' };

export interface BookingApi {
  findAvailability(query: AvailabilityQuery): Promise<number[]>;
  bookRoom(request: BookingRequest): Promise<BookingResult>;
}
