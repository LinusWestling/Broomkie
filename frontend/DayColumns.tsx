import { useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewInstance,
  useWindowDimensions,
} from 'react-native';
import type { DayAvailability } from '../shared/bookingApi.ts';
import { colors } from './controls';
import { dateLabel, dayLabel, hourRows, openingPosition, timeLabel, type Card } from './schedule';

const margin = 20;
const gap = 26;
const cardHeight = 84;
const rowHeight = cardHeight + 12;
const bottomSpace = 32;

type Props = {
  days: DayAvailability[];
  onSelect: (date: string, card: Card) => void;
};

export function DayColumns({ days, onSelect }: Props) {
  const { width } = useWindowDimensions();
  // Two full days plus half of the third, which shows that the row scrolls sideways.
  const columnWidth = Math.min(180, Math.floor((width - margin - 2 * gap) / 2.5));
  const step = columnWidth + gap;
  const scrollX = useRef(new Animated.Value(0)).current;
  const vertical = useRef<ScrollViewInstance>(null);
  const horizontal = useRef<ScrollViewInstance>(null);
  const positioned = useRef({ x: false, y: false });
  const [opening] = useState(() => openingPosition(days));
  const columns = days.map(({ date, slots }) => ({ date, rows: hourRows(slots) }));
  const contentHeight = columns[0].rows.length * rowHeight + bottomSpace;

  return (
    <View style={{ flex: 1 }}>
      {/* The day names stay above the vertical scroll and follow the horizontal one. */}
      <View style={{ overflow: 'hidden' }}>
        <Animated.View
          style={[
            styles.columns,
            { transform: [{ translateX: Animated.multiply(scrollX, -1) }], paddingBottom: 8 },
          ]}
        >
          {days.map(({ date }, index) => (
            <View key={date} style={{ width: columnWidth }}>
              {index > 0 && <View style={[styles.line, { bottom: -8 }]} />}
              <View style={[styles.day, index === 0 && { backgroundColor: colors.green }]}>
                <Text
                  accessibilityRole="header"
                  accessibilityLabel={index === 0 ? `Today, ${dateLabel(date)}` : dateLabel(date)}
                  maxFontSizeMultiplier={1.2}
                  style={[styles.dayText, index === 0 && { color: 'white' }]}
                >
                  {index === 0 ? 'TODAY' : dayLabel(date)}
                </Text>
              </View>
            </View>
          ))}
        </Animated.View>
      </View>
      <ScrollView
        ref={vertical}
        showsVerticalScrollIndicator={false}
        onLayout={({ nativeEvent }) => {
          if (positioned.current.y) return;
          positioned.current.y = true;
          const furthest = Math.max(0, contentHeight - nativeEvent.layout.height);
          vertical.current?.scrollTo({
            y: Math.min(opening.row * rowHeight, furthest),
            animated: false,
          });
        }}
      >
        <Animated.ScrollView
          ref={horizontal}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={step}
          decelerationRate="fast"
          scrollEventThrottle={16}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
            useNativeDriver: true,
          })}
          onLayout={() => {
            if (positioned.current.x) return;
            positioned.current.x = true;
            horizontal.current?.scrollTo({ x: opening.day * step, animated: false });
          }}
          contentContainerStyle={[styles.columns, { height: contentHeight }]}
        >
          {columns.map(({ date, rows }, index) => (
            <View key={date} style={{ width: columnWidth }}>
              {index > 0 && <View style={[styles.line, { bottom: 0 }]} />}
              {rows.map((row) => (
                <View key={row[0].start} style={styles.row}>
                  {row.map((card) => (
                    <TimeCard
                      key={card.start}
                      card={card}
                      date={date}
                      half={row.length > 1}
                      onPress={() => onSelect(date, card)}
                    />
                  ))}
                </View>
              ))}
            </View>
          ))}
        </Animated.ScrollView>
      </ScrollView>
      <View style={styles.fade} />
    </View>
  );
}

function TimeCard({
  card: { start, end, available },
  date,
  half,
  onPress,
}: {
  card: Card;
  date: string;
  half: boolean;
  onPress: () => void;
}) {
  const time = [half ? styles.halfTime : styles.time, !available && styles.unavailableTime];
  const fit = { numberOfLines: 1, adjustsFontSizeToFit: true, maxFontSizeMultiplier: 1.2 };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${dateLabel(date)}, ${timeLabel(start)} to ${timeLabel(end)}${available ? '' : ', unavailable'}`}
      accessibilityState={{ disabled: !available }}
      disabled={!available}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        available ? styles.available : styles.unavailable,
        pressed && styles.pressed,
      ]}
    >
      <Text {...fit} style={time}>
        {timeLabel(start)}
      </Text>
      <Text {...fit} style={[time, available && { color: colors.soft, fontWeight: '600' }]}>
        {timeLabel(end)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  columns: { flexDirection: 'row', gap, paddingHorizontal: margin },
  line: {
    position: 'absolute',
    top: 0,
    left: -gap / 2 - 1,
    width: 2,
    backgroundColor: '#4f7a6b',
  },
  day: {
    height: 54,
    borderRadius: 14,
    backgroundColor: '#c3dacf',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: { fontSize: 21, fontWeight: '700', color: '#0b4a3c' },
  row: { flexDirection: 'row', gap: 7, height: rowHeight },
  card: {
    flex: 1,
    height: cardHeight,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  available: {
    backgroundColor: 'white',
    borderColor: colors.outline,
    boxShadow: `0 3px 0 ${colors.edge}, 0 6px 14px rgba(18, 47, 42, 0.12)`,
  },
  pressed: { transform: [{ translateY: 2 }], boxShadow: `0 1px 0 ${colors.edge}` },
  unavailable: {
    backgroundColor: colors.off,
    borderColor: colors.offOutline,
    borderStyle: 'dashed',
  },
  time: {
    fontSize: 23,
    lineHeight: 30,
    fontWeight: '700',
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
  halfTime: {
    fontSize: 16,
    lineHeight: 25,
    letterSpacing: -0.3,
    fontWeight: '700',
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
  unavailableTime: {
    color: colors.offText,
    fontWeight: '500',
    textDecorationLine: 'line-through',
  },
  fade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 36,
    pointerEvents: 'none',
    backgroundImage: `linear-gradient(to bottom, rgba(232, 239, 235, 0), ${colors.background})`,
  },
});
