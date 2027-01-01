import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, Text, View } from 'react-native';
import { colors } from './controls';

export function Toast({
  title,
  detail,
  onHide,
}: {
  title: string;
  detail: string;
  onHide: () => void;
}) {
  const visible = useRef(new Animated.Value(0)).current;
  const hide = useRef(onHide);
  hide.current = onHide;

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(`${title}. ${detail}`);
    const fade = (toValue: number) =>
      Animated.timing(visible, { toValue, duration: 200, useNativeDriver: true });
    const animation = Animated.sequence([fade(1), Animated.delay(4000), fade(0)]);
    animation.start(({ finished }) => {
      if (finished) hide.current();
    });
    return () => animation.stop();
  }, [title, detail, visible]);

  return (
    <Animated.View style={[styles.toast, { opacity: visible }]}>
      <View style={styles.check}>
        <Text allowFontScaling={false} style={{ color: 'white', fontWeight: '800' }}>
          ✓
        </Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.ink,
    boxShadow: '0 8px 24px rgba(18, 47, 42, 0.3)',
    pointerEvents: 'none',
  },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2fa383',
  },
  title: { fontSize: 16, fontWeight: '700', color: 'white' },
  detail: { fontSize: 15, color: 'white', marginTop: 1 },
});
