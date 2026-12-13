import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  ViewStyle,
} from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing } from '../theme/palettes';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dangerGhost';

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  compact?: boolean;
};

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
  compact = false,
}) => {
  const { colors } = useTheme();
  const isDisabled = disabled || loading;

  const background =
    variant === 'primary'
      ? colors.accent
      : variant === 'danger'
        ? colors.danger
        : variant === 'secondary'
          ? colors.surfaceAlt
          : 'transparent';

  const textColor =
    variant === 'primary'
      ? colors.onAccent
      : variant === 'danger'
        ? '#FFFFFF'
        : variant === 'secondary'
          ? colors.text
          : variant === 'dangerGhost'
            ? colors.danger
            : colors.accent;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: background,
          opacity: isDisabled ? 0.45 : pressed ? 0.85 : 1,
          paddingVertical: compact ? spacing.sm + 2 : spacing.lg - 2,
          paddingHorizontal: compact ? spacing.lg : spacing.xl,
          borderWidth: variant === 'dangerGhost' ? 1.5 : 0,
          borderColor: variant === 'dangerGhost' ? colors.danger : 'transparent',
        },
        variant === 'ghost' && styles.ghost,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <Text
          allowFontScaling={false}
          style={[styles.label, { color: textColor }]}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
  },
  ghost: {
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  label: {
    fontSize: 15.5,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
