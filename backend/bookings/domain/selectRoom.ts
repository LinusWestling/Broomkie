export type Room = {
  id: string;
  name: string;
  capacity: number;
};

// Times are minutes since midnight on the same Stockholm calendar day.
type Interval = {
  start: number;
  end: number;
};

export type Reservation = Interval & { roomId: string };

export function selectRoom(
  rooms: readonly Room[],
  reservations: readonly Reservation[],
  request: Interval & { attendees: number },
): Room | undefined {
  const { start, end, attendees } = request;
  if (!Number.isInteger(attendees) || attendees < 1 || !(start < end)) {
    return undefined;
  }

  return rooms
    .filter((room) => room.capacity >= attendees)
    .sort((a, b) => a.capacity - b.capacity)
    .find(
      (room) =>
        !reservations.some(
          (booking) => booking.roomId === room.id && booking.start < end && start < booking.end,
        ),
    );
}
