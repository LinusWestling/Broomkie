# Android booking checks

Use a fresh Android emulator with Expo Go for SDK 58. From the project root, run `npm ci` and `npm run android`. Use a test installation because the bookings persist on the device.

## Check bookings with SQLite

1. On a weekend or after closing, check that **Today** explains the fallback and shows the next available weekday in Stockholm time. Choose a future weekday explicitly for the remaining checks.
2. Set 12 people and 120 minutes. Open 08:00–10:00. Check that empty and whitespace aliases disable **Book room**. Enter `QA Team`, back out with Android Back or **Change time**, and confirm no room was booked.
3. Reopen the slot and book it. Expect **Room booked**, **Pine**, and the selected date, time and group size. Tap **Done**. Confirm that 08:00 and 08:30 are gone and 10:00 is still available. Force-stop Expo Go, reopen the same URL, and verify those results again using the same filters and day.
4. On a fresh weekday, successive two-hour bookings for 12 people starting at 08:00, 10:00, 12:00, 14:00 and 16:00 occupy Pine for the full day. Expect the empty-state message on that explicitly selected day. Choose a different weekday to recover.

## Check error recovery with a fake booking API

In a disposable checkout, replace the `const api = createLocalBookingApi();` line in [App.tsx](../../App.tsx) with this test double. Local storage works offline, so disconnecting from the network won't simulate these failures.

```ts
import type { BookingApi } from './shared/bookingApi';

const date = new Date().toISOString().slice(0, 10);
const recoverAt = Date.now() + 15_000;
let saves = 0;
const api: BookingApi = {
  async findAvailability() {
    if (Date.now() < recoverAt) throw new Error('QA read failure');
    return [{ date, starts: saves < 3 ? [540, 600] : [600] }];
  },
  async bookRoom() {
    if (!saves) await new Promise((resolve) => setTimeout(resolve, 6000));
    switch (++saves) {
      case 1:
        return { status: 'busy' };
      case 2:
        throw new Error('QA write failure');
      case 3:
        return { status: 'unavailable' };
      default:
        return { status: 'booked', bookingId: 1, roomName: 'Aspen' };
    }
  },
};
```

Reload the running app to restart the failure window. The first 15 seconds cover both the initial lookup and the automatic foreground refresh. Use the default group size and duration.

1. On the first load, expect **Couldn’t load times. Retry**. Wait 15 seconds after reload, then tap it before the one-minute refresh. Expect 09:00 and 10:00.
2. Choose 09:00, enter `QA Team` and submit. During the six-second delay, check that a second tap and Android Back leave the pending booking alone. Expect the database-busy message after the delay. The second should show the save error. Both should leave the review open, preserve the alias and allow retry.
3. Submit a third time. Expect the review to close, the stale-time notice to appear, and the 09:00 slot to disappear. Open 10:00 and submit again to confirm recovery. A fixture result of `invalid` on the third submission should use the same stale-time path.
