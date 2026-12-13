import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { fontSize, radius, spacing } from '../theme/palettes';

export const Badge: React.FC<{ count: number }> = ({ count }) => {
  const { colors } = useTheme();
  if (count <= 0) {
    return null;
  }

  return (
    <View style={[styles.badge, { backgroundColor: colors.accent }]}>
      <Text allowFontScaling={false} style={styles.text}>
        {count > 99 ? '99+' : count}
      </Text>
    </View>
  );
};

type ErrorBannerProps = {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
};

export const ErrorBanner: React.FC<ErrorBannerProps> = ({
  message,
  onRetry,
  retryLabel = 'Повторить · 重试',
}) => {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
      ]}
    >
      <Text style={[styles.bannerText, { color: colors.danger }]}>{message}</Text>
      {onRetry ? (
        <Pressable onPress={onRetry} hitSlop={8}>
          <Text style={[styles.retry, { color: colors.danger }]}>{retryLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
};

type EmptyStateProps = {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
};

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionLabel,
  onAction,
  icon,
}) => {
  const { colors } = useTheme();

  return (
    <View style={styles.empty}>
      <View
        style={[styles.emptyIcon, { backgroundColor: colors.accentSoft }]}
      >
        {icon ?? (
          <Text
            allowFontScaling={false}
            style={[styles.emptyGlyph, { color: colors.accent }]}
          >
            ✦
          </Text>
        )}
      </View>
      <Text style={[styles.emptyTitle, { color: colors.text }]}>{title}</Text>
      {description ? (
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>
          {description}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          style={({ pressed }) => [
            styles.emptyButton,
            { backgroundColor: colors.accent, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Text style={[styles.emptyButtonText, { color: colors.onAccent }]}>
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    gap: spacing.md,
  },
  bannerText: {
    flex: 1,
    fontSize: fontSize.small,
    fontWeight: '500',
  },
  retry: {
    fontSize: fontSize.small,
    fontWeight: '700',
  },
  empty: {
    alignItems: 'center',
    paddingHorizontal: spacing.xxxl,
    paddingVertical: spacing.xxl,
  },
  emptyIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  emptyGlyph: {
    fontSize: 30,
  },
  emptyTitle: {
    fontSize: fontSize.h3,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  emptyText: {
    fontSize: fontSize.body,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: spacing.xl,
  },
  emptyButton: {
    borderRadius: radius.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  emptyButtonText: {
    fontSize: fontSize.body,
    fontWeight: '600',
  },
});
