import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { BookingApi, AvailabilityQuery } from '../shared/bookingApi.ts';
import { Choice, styles as s } from './controls';
import { dateLabel, timeLabel } from './schedule';

type Props = {
  api: BookingApi;
  selection: AvailabilityQuery & { start: number };
  alias: string;
  onAlias: (value: string) => void;
  onClose: (message?: string) => void;
};

export function BookingReview({ api, selection, alias, onAlias, onClose }: Props) {
  const { start, date, duration, attendees } = selection;
  const [room, setRoom] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const inFlight = useRef(false);

  async function submit() {
    if (inFlight.current || !alias.trim()) return;
    inFlight.current = true;
    setSaving(true);
    setError('');
    try {
      const result = await api.bookRoom({ ...selection, bookedBy: { kind: 'guest', alias } });
      switch (result.status) {
        case 'booked':
          setRoom(result.roomName);
          onAlias('');
          break;
        case 'busy':
          setError('The database is busy. Please try again.');
          break;
        case 'invalid':
        case 'unavailable':
          onClose('That time is no longer available. Choose another time.');
      }
    } catch {
      setError('Couldn’t save your booking. Please try again.');
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return (
    <Modal
      onRequestClose={() => {
        if (!saving) onClose();
      }}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f5f8f6' }}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.page}>
            <Text accessibilityRole="header" style={s.title}>
              {room ? 'Room booked' : 'Review booking'}
            </Text>
            <View
              style={{
                gap: 10,
                backgroundColor: 'white',
                borderRadius: 18,
                padding: 20,
                borderWidth: 1,
                borderColor: '#d0ddd7',
              }}
            >
              <Text style={{ color: '#076650', fontSize: 12, fontWeight: '700', letterSpacing: 1 }}>
                MEETING DETAILS
              </Text>
              {!!room && <Text style={[s.title, { color: '#076650' }]}>{room}</Text>}
              <Text style={s.heading}>
                {dateLabel(date)} · {timeLabel(start)} – {timeLabel(start + duration)}
              </Text>
              <Text style={s.note}>
                Stockholm time · {attendees} {attendees === 1 ? 'person' : 'people'}
              </Text>
            </View>
            {room ? (
              <Choice selected onPress={() => onClose()}>
                Done
              </Choice>
            ) : (
              <>
                <Text style={s.heading}>Booking alias</Text>
                <Text style={s.note}>Use a team nickname. No personal details needed.</Text>
                <TextInput
                  autoFocus
                  accessibilityLabel="Booking alias"
                  placeholder="e.g. Team Atlas"
                  placeholderTextColor="#657872"
                  value={alias}
                  onChangeText={onAlias}
                  editable={!saving}
                  style={[s.choice, { fontSize: 18, color: '#122f2a', paddingHorizontal: 16 }]}
                />
                {!!error && (
                  <Text accessibilityRole="alert" style={s.note}>
                    {error}
                  </Text>
                )}
                <Choice selected disabled={saving || !alias.trim()} onPress={submit}>
                  {saving ? 'Booking…' : 'Book room'}
                </Choice>
                <Choice disabled={saving} onPress={() => onClose()}>
                  Change time
                </Choice>
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}
