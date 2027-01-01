import { useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { BookingApi, BookingRequest, Slot } from '../shared/bookingApi.ts';
import { randomAlias } from './aliases';
import { Button, colors, styles as shared } from './controls';
import {
  fromOptions,
  longestFrom,
  shortDate,
  timeLabel,
  toOptions,
  weekdayLabel,
  type TimeOption,
} from './schedule';

export type Booked = BookingRequest & { roomName: string };

type Props = {
  api: BookingApi;
  date: string;
  slots: Slot[];
  attendees: number;
  start: number;
  end: number;
  onCancel: () => void;
  onBooked: (booking: Booked) => void;
  onStale: () => void;
};

export function BookingPopup({ api, date, slots, attendees, onCancel, onBooked, ...props }: Props) {
  const [from, setFrom] = useState(props.start);
  const [to, setTo] = useState(props.end);
  const [alias, setAlias] = useState(() => randomAlias());
  const [open, setOpen] = useState<'from' | 'to'>();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const inFlight = useRef(false);
  const fits = to - from <= longestFrom(slots, from);

  function toggle(field: 'from' | 'to') {
    Keyboard.dismiss();
    setOpen(open === field ? undefined : field);
  }

  function pickFrom(time: number) {
    // Keep the length when it still fits.
    setTo(time + Math.min(to - from, longestFrom(slots, time)));
    setFrom(time);
    setOpen(undefined);
    setError('');
  }

  function pickTo(time: number) {
    setTo(time);
    setOpen(undefined);
    setError('');
  }

  async function book() {
    if (inFlight.current || !alias.trim() || !fits) return;
    const payload: BookingRequest = {
      date,
      start: from,
      duration: to - from,
      attendees,
      bookedBy: { kind: 'guest', alias },
    };
    inFlight.current = true;
    setOpen(undefined);
    setSaving(true);
    setError('');
    try {
      const result = await api.bookRoom(payload);
      switch (result.status) {
        case 'booked':
          onBooked({ ...payload, roomName: result.roomName });
          break;
        case 'busy':
          setError('The database is busy. Please try again.');
          break;
        case 'invalid':
        case 'unavailable':
          setError('That time is no longer available. Pick another time.');
          props.onStale();
      }
    } catch {
      setError('Couldn’t save your booking. Please try again.');
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  const message = error || (fits ? '' : 'That time is no longer available. Pick another time.');

  return (
    <Modal
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (open) setOpen(undefined);
        else if (!saving) onCancel();
      }}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* A tap outside an open list closes only the list. */}
        {open && <Dismiss onPress={() => setOpen(undefined)} />}
        <View accessibilityViewIsModal style={styles.popup}>
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.weekday}>
              {weekdayLabel(date)}
            </Text>
            <Text style={styles.people}>
              {attendees} {attendees === 1 ? 'person' : 'people'}
            </Text>
          </View>
          <Text style={styles.date}>{shortDate(date)}</Text>

          <Text style={styles.label}>Alias</Text>
          <View style={[styles.field, { paddingRight: 0, marginBottom: 18 }]}>
            <TextInput
              accessibilityLabel="Alias"
              value={alias}
              onChangeText={setAlias}
              onFocus={() => setOpen(undefined)}
              editable={!saving}
              selectTextOnFocus
              returnKeyType="done"
              style={styles.input}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="New random alias"
              disabled={saving}
              onPress={() => setAlias(randomAlias(alias))}
              style={({ pressed }) => [styles.dice, pressed && { opacity: 0.5 }]}
            >
              <Dice />
            </Pressable>
          </View>

          {open && <Dismiss onPress={() => setOpen(undefined)} />}
          <View style={styles.times}>
            <TimeField
              label="From"
              value={from}
              options={fromOptions(slots, from)}
              open={open === 'from'}
              disabled={saving}
              onToggle={() => toggle('from')}
              onPick={pickFrom}
            />
            <TimeField
              label="To"
              value={to}
              options={toOptions(slots, from, to)}
              open={open === 'to'}
              disabled={saving}
              onToggle={() => toggle('to')}
              onPick={pickTo}
            />
          </View>

          {!!message && (
            <Text accessibilityRole="alert" style={[shared.note, styles.error]}>
              {message}
            </Text>
          )}

          <View style={styles.actions}>
            <Button style={{ flex: 1 }} disabled={saving} onPress={onCancel}>
              Cancel
            </Button>
            <Button
              primary
              style={{ flex: 1 }}
              disabled={saving || !alias.trim() || !fits}
              onPress={book}
            >
              {saving ? 'Booking…' : 'Book'}
            </Button>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Dismiss({ onPress }: { onPress: () => void }) {
  return <Pressable accessible={false} onPress={onPress} style={StyleSheet.absoluteFill} />;
}

function TimeField({
  label,
  value,
  options,
  open,
  disabled,
  onToggle,
  onPick,
}: {
  label: string;
  value: number;
  options: TimeOption[];
  open: boolean;
  disabled: boolean;
  onToggle: () => void;
  onPick: (time: number) => void;
}) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} ${timeLabel(value)}`}
        accessibilityState={{ expanded: open, disabled }}
        disabled={disabled}
        onPress={onToggle}
        style={[styles.field, open && { borderColor: colors.green, borderWidth: 2 }]}
      >
        <Text style={[styles.time, { flex: 1 }]}>{timeLabel(value)}</Text>
        <View style={[styles.chevron, open && styles.chevronOpen]} />
      </Pressable>
      {open && (
        <View style={styles.list}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 4 }}>
            {options.map(({ time, available }) => (
              <Pressable
                key={time}
                accessibilityRole="button"
                accessibilityLabel={`${label} ${timeLabel(time)}${available ? '' : ', unavailable'}`}
                accessibilityState={{ selected: time === value, disabled: !available }}
                disabled={!available}
                onPress={() => onPick(time)}
                style={({ pressed }) => [
                  styles.option,
                  pressed && { backgroundColor: colors.background },
                  time === value && { backgroundColor: colors.green },
                ]}
              >
                <Text
                  style={[
                    styles.time,
                    !available && styles.unavailable,
                    time === value && { color: 'white' },
                  ]}
                >
                  {timeLabel(time)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const dots = [
  { left: 3, top: 3 },
  { right: 3, top: 3 },
  { left: 7.25, top: 7.25 },
  { left: 3, bottom: 3 },
  { right: 3, bottom: 3 },
];

function Dice() {
  return (
    <View style={styles.diceFace}>
      {dots.map((position, index) => (
        <View key={index} style={[styles.dot, position]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: 'rgba(11, 31, 27, 0.5)',
  },
  popup: {
    width: '100%',
    maxWidth: 440,
    padding: 22,
    borderRadius: 22,
    backgroundColor: 'white',
    boxShadow: '0 20px 50px rgba(11, 31, 27, 0.35)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
  },
  weekday: { fontSize: 24, fontWeight: '700', color: colors.ink },
  people: { fontSize: 19, fontWeight: '600', color: colors.ink },
  date: { fontSize: 14, color: colors.soft, marginTop: 2, marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: colors.ink, marginBottom: 6 },
  field: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderRadius: 12,
    borderColor: '#9db8ad',
    backgroundColor: 'white',
  },
  input: { flex: 1, height: '100%', padding: 0, fontSize: 17, color: colors.ink },
  dice: { width: 50, height: '100%', alignItems: 'center', justifyContent: 'center' },
  diceFace: {
    width: 22,
    height: 22,
    borderWidth: 2,
    borderRadius: 5,
    borderColor: colors.green,
  },
  dot: {
    position: 'absolute',
    width: 3.5,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: colors.green,
  },
  // Above the buttons below, which the open list overlaps.
  times: { flexDirection: 'row', gap: 12, zIndex: 1 },
  time: { fontSize: 18, fontWeight: '600', color: colors.ink, fontVariant: ['tabular-nums'] },
  chevron: {
    width: 9,
    height: 9,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.green,
    transform: [{ translateY: -2 }, { rotate: '45deg' }],
  },
  chevronOpen: { transform: [{ translateY: 2 }, { rotate: '225deg' }] },
  list: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: 6,
    maxHeight: 262,
    borderWidth: 1.5,
    borderRadius: 12,
    borderColor: colors.outline,
    backgroundColor: 'white',
    boxShadow: '0 12px 28px rgba(18, 47, 42, 0.25)',
  },
  option: { height: 46, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 8 },
  unavailable: {
    color: colors.offText,
    fontWeight: '500',
    textDecorationLine: 'line-through',
  },
  error: { color: '#9b2c1f', marginTop: 14 },
  actions: { flexDirection: 'row', gap: 12, marginTop: 24 },
});
