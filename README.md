# Broomkie

Broomkie is a mobile meeting-room booking prototype built with Expo and React Native. Choose the number of people, duration and date, then select an available time and review the booking.

<p>
  <img src="devdoc/screenshots/availability.png" alt="Available meeting times" width="220" />
  <img src="devdoc/screenshots/review.png" alt="Booking review" width="220" />
  <img src="devdoc/screenshots/confirmation.png" alt="Booking confirmation" width="220" />
</p>

## Run locally

Use Node.js 24.15 and a compatible Expo Go app for SDK 58 on your phone. From the repository root, install dependencies and start the development server.

```sh
npm ci
npm start
```

Scan the QR code with Expo Go on Android or the camera on iOS. The phone and development server need network connectivity to each other. Expo also offers `npm run android` and `npm run ios` for local emulators or simulators.

## Checks

```sh
npm test
npx tsc --noEmit
npm run format:check
```

The test suite uses Node's built-in test runner and covers booking rules, room selection, scheduling and SQLite persistence.

## Design and scope

The first screen shows times immediately, with one person and 60 minutes selected. If today is full, the next available day appears under its own date. Choosing a specific date keeps that date selected. The review screen shows the date, time and group size before asking for a team alias.

All six rooms have the same equipment. Group size filters rooms by capacity (2, 4, 4, 6, 8 or 12 seats), so there is no separate room picker. Try booking the same hour twice for three people on an empty day. The first booking gets Birch and the next gets Cedar.

Bookings and room data are stored locally in SQLite on the device. Availability and reservations are therefore local to that installation, with no shared server, account system or synchronization between devices. The app selects the smallest available room that fits the group and checks availability again when booking.

The prototype assumes Stockholm time, weekday bookings between 08:00 and 18:00, half-hour start intervals and a booking window through 14 days ahead. Durations are 30, 60, 90 or 120 minutes. Bookings include the alias and group size. There are no participant lists, edits or cancellations.

See the [Android and error recovery checks](devdoc/qa/android.md) for a manual test plan.

[Follow a booking through the code](devdoc/guides/architecture.md) to see how the app handles overlapping requests.
