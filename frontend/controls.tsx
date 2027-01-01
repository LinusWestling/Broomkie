import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

export const colors = {
  background: '#e8efeb',
  ink: '#122f2a',
  soft: '#3f5b53',
  green: '#076650',
  outline: '#7fa496',
  edge: '#a9c3b8',
  off: '#d9e1dd',
  offOutline: '#b4c2bc',
  offText: '#6f817a',
};

export function Button({
  children,
  primary = false,
  disabled = false,
  label,
  onPress,
  style,
}: {
  children: ReactNode;
  primary?: boolean;
  disabled?: boolean;
  label?: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary && { backgroundColor: colors.green, borderColor: colors.green },
        style,
        (pressed || disabled) && { opacity: 0.5 },
      ]}
    >
      <Text style={[styles.buttonText, primary && { color: 'white' }]}>{children}</Text>
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  button: {
    minHeight: 54,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.outline,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  buttonText: { fontSize: 17, fontWeight: '600', color: colors.ink },
  note: { fontSize: 15, lineHeight: 21, color: colors.soft },
});
