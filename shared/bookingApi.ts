// Dates are Stockholm calendar dates (YYYY-MM-DD). All times and durations are in minutes.
export const slotMinutes = 30;
export const durations = [30, 60, 90, 120] as const;

// The longest booking one suitable room can take from this start. Zero means it can't be booked.
export type Slot = { start: number; longest: number };

// Every half-hour slot of the day, in order.
export type DayAvailability = { date: string; slots: Slot[] };

// Each API call takes one payload object, so a new field is added here and where it is built.
export type AvailabilityQuery = { attendees: number };

export type BookingRequest = {
  date: string;
  duration: number;
  attendees: number;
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
