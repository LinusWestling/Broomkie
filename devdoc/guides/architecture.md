# Architecture walkthrough

Broomkie is an Expo/React Native app with a local SQLite database. The TypeScript booking service runs in the app. Each installation has its own database, so bookings on one device are invisible to another.

## Request flow

1. [App](../../App.tsx) creates a local API once and injects it into [Availability](../../frontend/Availability.tsx). The [local adapter](../../backend/localBookingApi.ts) opens `broomkie.db` and composes the service with the SQLite repository.
2. Availability calls `findAvailability` with the group size. It gets every bookable day from today through 14 days ahead and keeps the result in component state. Each half-hour slot carries `longest`, the longest booking a single room can take from that start. The [schedule helpers](../../frontend/schedule.ts) turn those slots into hour cards, split cards and the From and To lists, so none of them need another request. Changing the group size, the one-minute timer, foregrounding the app, a completed booking and a booking conflict all fetch the full range again.
3. The [booking service](../../backend/bookings/application/bookingService.ts) lists the bookable dates, loads rooms and reservations for the whole range in one call, generates allowed starts per day and duration, and uses [room selection](../../backend/bookings/domain/selectRoom.ts) to find the longest duration that fits each start. The smallest sufficient free room wins. Intervals that touch at their boundaries do not overlap.
4. The [booking popup](../../frontend/BookingPopup.tsx) submits the times and guest alias through the [shared API contract](../../shared/bookingApi.ts). The service trims and validates the alias, attendee count and start before asking the repository to reserve. A booking closes the popup and shows a [toast](../../frontend/Toast.tsx) with the room. Invalid, unavailable and busy outcomes keep the popup open with a message.

[Time rules](../../backend/bookings/domain/bookingTimes.ts) use Stockholm calendar time, weekdays, a 14-day horizon, 08:00–18:00 opening hours, half-hour starts and durations of 30, 60, 90 or 120 minutes. Selecting a start time leaves the room available until submission.

## Atomicity and cache

The [SQLite repository](../../backend/bookings/infrastructure/sqliteBookings.ts) starts `BEGIN IMMEDIATE` before reading the day, selects a room from fresh data and inserts within the same short transaction. It commits on success, rolls back if no room is available, and reports lock contention as busy. This serializes cooperating SQLite writers sharing that database. A direct SQL insert can still bypass the overlap check.

Availability is cached only in the frontend, as the last fetched range and its group size. The repository reads SQLite on every request. Booking never uses the cached range, so a stale availability display cannot by itself create a conflicting reservation.

## Boundaries and evolution

The shared contract defines requests and results. Frontend components depend on that contract, the application service owns validation and orchestration, domain functions contain scheduling and selection rules, and the repository owns persistence and transactional reservation. SQLite seeds a fixed room list. Bookings store a guest alias, with no accounts, cancellation or shared multi-device state.

To share rooms across devices, implement the same `BookingApi` in an HTTP client and run the booking service against one central database. The server must validate every request and reserve atomically. Test simultaneous requests using the new database's locking or constraint semantics. A live update can tell the screen to refresh, but only the transaction can decide who gets a room.
