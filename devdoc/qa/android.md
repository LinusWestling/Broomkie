# Android booking checks

Use a fresh Android emulator with Expo Go for SDK 58. From the project root, run `npm ci` and `npm run android`. Use a test installation because the bookings persist on the device.

## Check bookings with SQLite

1. Check that the screen opens at the first free hour today. On a weekend or after closing, it should open on the next weekday. Swipe sideways and check that the day names follow their columns. Scroll down and check that the day names stay visible.
2. Set 12 participants and tap 08:00–09:00 on a future weekday. Check that clearing the alias disables **Book** and that the dice fills in a new one. Open **To**, pick 10:00, then reopen it and press Android Back. Only the list should close. Press Back again and confirm no room was booked.
3. Book 08:00–10:00 on that day. Expect a toast naming **Pine** with the date and time. Confirm that 08:00 and 09:00 are crossed out and 10:00 is still free. Force-stop Expo Go, reopen the same URL, and check again with 12 participants.
4. Book 10:00–10:30 on the same day. Expect the 10:00 card to split, with only 10:30–11:00 available. Lower the group size to 8 and confirm the whole day is free again.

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
    const free = saves < 3 ? [540, 600] : [600];
    const slots = Array.from({ length: 20 }, (_, index) => {
      const start = 480 + index * 30;
      return { start, longest: free.includes(start) ? 60 : 0 };
    });
    return [{ date, slots }];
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

Reload the running app to restart the failure window. The first 15 seconds cover both the initial lookup and the automatic foreground refresh. Use the default group size.

1. On the first load, expect **Couldn’t load times. Retry**. Wait 15 seconds after reload, then tap it before the one-minute refresh. Expect 09:00 and 10:00 to be available.
2. Tap 09:00 and **Book**. During the six-second delay, check that a second tap and Android Back leave the pending booking alone. Expect the database-busy message after the delay. The second attempt should show the save error. Both should leave the popup open, keep the alias and allow retry.
3. Submit a third time. Expect the popup to stay open with the message that the time is no longer available, and **Book** to be disabled. Pick 10:00 under **From** and book it to confirm recovery. A fixture result of `invalid` on the third submission should behave the same way.
