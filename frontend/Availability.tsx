import { useEffect, useState } from 'react';
import { AppState, ScrollView, Text, View } from 'react-native';
import type { BookingApi } from '../shared/bookingApi.ts';
import { Choice, styles as s } from './controls';
import { bookingDays, dateLabel, findTimes, stockholmToday, timeLabel } from './schedule';

export function Availability({ api }: { api: BookingApi }) {
  const [today, setToday] = useState(() => stockholmToday(new Date()));
  const [date, setDate] = useState(today);
  const [attendees, setAttendees] = useState(1);
  const [duration, setDuration] = useState(60);
  const [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState<Awaited<ReturnType<typeof findTimes>> | 'error'>();
  const days = bookingDays(today);

  useEffect(() => {
    function reload() {
      const current = stockholmToday(new Date());
      setToday(current);
      setDate((previous) => (previous < current ? current : previous));
      setRefresh((value) => value + 1);
    }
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
    setResult(undefined);
    findTimes(api, { date, attendees, duration }, bookingDays(today)).then(
      (times) => {
        if (active) setResult(times);
      },
      () => {
        if (active) setResult('error');
      },
    );
    return () => {
      active = false;
    };
  }, [api, today, date, attendees, duration, refresh]);

  return (
    <ScrollView contentContainerStyle={s.page}>
      <Text style={s.title}>Book a room</Text>
      <View style={s.row}>
        <Text style={[s.heading, { flex: 1 }]}>People</Text>
        <View style={[s.row, { width: 160 }]}>
          <Choice
            label="Remove one person"
            disabled={attendees === 1}
            onPress={() => setAttendees(attendees - 1)}
          >
            −
          </Choice>
          <Text style={[s.heading, { minWidth: 32, textAlign: 'center' }]}>{attendees}</Text>
          <Choice
            label="Add one person"
            disabled={attendees === 12}
            onPress={() => setAttendees(attendees + 1)}
          >
            +
          </Choice>
        </View>
      </View>
      <Text style={s.heading}>Duration in minutes</Text>
      <View style={[s.row, { flexWrap: 'wrap' }]}>
        {[30, 60, 90, 120].map((value) => (
          <Choice key={value} selected={duration === value} onPress={() => setDuration(value)}>
            {value}
          </Choice>
        ))}
      </View>
      <Text style={s.heading}>Date</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.row}>
        {days.map((day) => (
          <Choice key={day} selected={day === date} onPress={() => setDate(day)}>
            {day === today ? 'Today' : dateLabel(day)}
          </Choice>
        ))}
      </ScrollView>
      <View style={{ height: 1, backgroundColor: '#d5e0dc', marginVertical: 6 }} />
      <Text style={s.heading}>Available times</Text>
      {!result ? (
        <Text style={s.note}>Checking availability…</Text>
      ) : result === 'error' ? (
        <Choice onPress={() => setRefresh(refresh + 1)}>Couldn’t load times. Retry</Choice>
      ) : !result.starts.length ? (
        <Text style={s.note}>No times left. Try a different date or duration.</Text>
      ) : (
        <>
          {date !== result.date && <Text style={s.note}>No times left today. Next available</Text>}
          <Text style={s.note}>{dateLabel(result.date)} · Stockholm time</Text>
          {result.starts.map((start) => (
            <Text style={s.heading} key={start}>
              {timeLabel(start)} – {timeLabel(start + duration)}
            </Text>
          ))}
        </>
      )}
    </ScrollView>
  );
}
