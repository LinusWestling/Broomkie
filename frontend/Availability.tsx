import { useEffect, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import type { BookingApi, DayAvailability } from '../shared/bookingApi.ts';
import { BookingPopup, type Booked } from './BookingPopup';
import { Button, colors, styles as shared } from './controls';
import { DayColumns } from './DayColumns';
import { dateLabel, timeLabel, type Card } from './schedule';
import { Toast } from './Toast';

const mostAttendees = 12;

export function Availability({ api }: { api: BookingApi }) {
  const [attendees, setAttendees] = useState(3);
  const [refresh, setRefresh] = useState(0);
  // The last two-week fetch and the group size it was made for.
  const [cached, setCached] = useState<{ attendees: number; days: DayAvailability[] }>();
  const [failed, setFailed] = useState(false);
  const [selection, setSelection] = useState<Card & { date: string }>();
  const [booked, setBooked] = useState<Booked & { id: number }>();
  const reload = () => setRefresh((value) => value + 1);

  useEffect(() => {
    const timer = setInterval(reload, 60000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') reload();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    let active = true;
    setFailed(false);
    api.findAvailability({ attendees }).then(
      (days) => {
        if (active) setCached({ attendees, days });
      },
      () => {
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, [api, attendees, refresh]);

  // While a new group size loads, the old times stay visible but can't be pressed.
  const current = cached?.attendees === attendees;

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.participants}>
        <Text style={styles.label}>Participants</Text>
        <Button
          label="Remove one participant"
          disabled={attendees === 1}
          onPress={() => setAttendees(attendees - 1)}
          style={styles.step}
        >
          <Text style={styles.sign}>−</Text>
        </Button>
        <Text
          accessibilityLabel={`${attendees} ${attendees === 1 ? 'participant' : 'participants'}`}
          accessibilityLiveRegion="polite"
          style={styles.count}
        >
          {attendees}
        </Text>
        <Button
          label="Add one participant"
          disabled={attendees === mostAttendees}
          onPress={() => setAttendees(attendees + 1)}
          style={styles.step}
        >
          <Text style={styles.sign}>+</Text>
        </Button>
      </View>

      {failed && (
        <Button style={{ marginHorizontal: 20, marginBottom: 12 }} onPress={reload}>
          Couldn’t load times. Retry
        </Button>
      )}
      {cached && (current || !failed) ? (
        <View style={{ flex: 1, pointerEvents: current ? 'auto' : 'none' }}>
          <DayColumns
            days={cached.days}
            onSelect={(date, card) => {
              setBooked(undefined);
              setSelection({ date, ...card });
            }}
          />
        </View>
      ) : (
        <View style={{ flex: 1, paddingHorizontal: 20 }}>
          {!failed && <Text style={shared.note}>Checking availability…</Text>}
        </View>
      )}
      <Text style={styles.footer}>powered by Broomkie</Text>

      {booked && (
        <Toast
          key={booked.id}
          title={`${booked.roomName} is booked`}
          detail={`${dateLabel(booked.date)}, ${timeLabel(booked.start)} – ${timeLabel(booked.start + booked.duration)}`}
          onHide={() => setBooked(undefined)}
        />
      )}
      {selection && (
        <BookingPopup
          api={api}
          date={selection.date}
          slots={cached?.days.find(({ date }) => date === selection.date)?.slots ?? []}
          attendees={attendees}
          start={selection.start}
          end={selection.end}
          onCancel={() => setSelection(undefined)}
          onBooked={(booking) => {
            setSelection(undefined);
            setBooked({ ...booking, id: refresh });
            reload();
          }}
          onStale={reload}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  participants: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 18,
  },
  label: { flex: 1, fontSize: 22, fontWeight: '700', color: colors.ink },
  step: {
    width: 64,
    height: 58,
    borderRadius: 16,
    paddingHorizontal: 0,
    boxShadow: `0 3px 0 ${colors.edge}`,
  },
  sign: { fontSize: 32, lineHeight: 36, fontWeight: '500', color: colors.green },
  count: {
    width: 56,
    textAlign: 'center',
    fontSize: 28,
    fontWeight: '700',
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
  footer: {
    fontSize: 11,
    color: colors.soft,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 8,
  },
});
