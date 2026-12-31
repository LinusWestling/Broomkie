import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

export function Choice({
  children,
  selected,
  onPress,
  disabled = false,
  label,
}: {
  children: ReactNode;
  selected?: boolean;
  onPress: () => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        selected && styles.active,
        (pressed || disabled) && { opacity: 0.55 },
      ]}
    >
      <Text style={[styles.choiceText, selected && { color: 'white' }]}>{children}</Text>
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  page: {
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 40,
    gap: 16,
    width: '100%',
    maxWidth: 580,
    alignSelf: 'center',
  },
  title: { fontSize: 34, fontWeight: '700', letterSpacing: -1.2, color: '#122f2a' },
  heading: { fontSize: 17, fontWeight: '700', color: '#122f2a' },
  note: { fontSize: 15, lineHeight: 21, color: '#536963' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  choice: {
    flexGrow: 1,
    minHeight: 48,
    minWidth: 48,
    backgroundColor: '#fff',
    paddingHorizontal: 10,
    borderRadius: 12,
    paddingVertical: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#d0ddd7',
  },
  active: { backgroundColor: '#076650', borderColor: '#076650' },
  choiceText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#16493d',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});
