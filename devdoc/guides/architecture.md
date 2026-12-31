# Architecture walkthrough

Broomkie is an Expo/React Native app with a local SQLite database. The TypeScript booking service runs in the app. Each installation has its own database, so bookings on one device are invisible to another.

## Request flow

1. [App](../../App.tsx) creates a local API once and injects it into [Availability](../../frontend/Availability.tsx). The [local adapter](../../backend/localBookingApi.ts) opens `broomkie.db` and composes the service with the SQLite repository.
2. Changing the group size, duration or date triggers [findTimes](../../frontend/schedule.ts), which calls `findAvailability` for the chosen day. When browsing today, it searches later offered days sequentially if necessary. It also refreshes every minute and on foregrounding.
3. The [booking service](../../backend/bookings/application/bookingService.ts) generates allowed starts, loads rooms and reservations for the day, and uses [room selection](../../backend/bookings/domain/selectRoom.ts) to filter starts. The smallest sufficient free room wins. Intervals that touch at their boundaries do not overlap.
4. [Booking review](../../frontend/BookingReview.tsx) submits the selection and guest alias through the [shared API contract](../../shared/bookingApi.ts). The service trims and validates the alias, attendee count and start before asking the repository to reserve. The UI handles booked, invalid, unavailable and busy outcomes.

[Time rules](../../backend/bookings/domain/bookingTimes.ts) use Stockholm calendar time, weekdays, a 14-day horizon, 08:00–18:00 opening hours, half-hour starts and durations of 30, 60, 90 or 120 minutes. Selecting a start time leaves the room available until submission.

## Atomicity and cache

The [SQLite repository](../../backend/bookings/infrastructure/sqliteBookings.ts) starts `BEGIN IMMEDIATE` before reading the day, selects a room from fresh data and inserts within the same short transaction. It commits on success, rolls back if no room is available, and reports lock contention as busy. This serializes cooperating SQLite writers sharing that database. A direct SQL insert can still bypass the overlap check.

For availability, the repository keeps at most two recently used days of rooms and reservations. It clears the cache when SQLite `data_version` or the connection's `total_changes()` changes. Time and capacity filtering is recalculated on each request. Booking bypasses the cache, so a stale availability display cannot by itself create a conflicting reservation.

## Boundaries and evolution

The shared contract defines requests and results. Frontend components depend on that contract, the application service owns validation and orchestration, domain functions contain scheduling and selection rules, and the repository owns persistence and transactional reservation. SQLite seeds a fixed room list. Bookings store a guest alias, with no accounts, cancellation or shared multi-device state.

To share rooms across devices, implement the same `BookingApi` in an HTTP client and run the booking service against one central database. The server must validate every request and reserve atomically. Test simultaneous requests using the new database's locking or constraint semantics. A live update can tell the screen to refresh, but only the transaction can decide who gets a room.
