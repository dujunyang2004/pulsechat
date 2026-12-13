import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { fontSize, spacing } from '../theme/palettes';

type ScreenHeaderProps = {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
};

/** Header used by every screen (native-stack headers are disabled). */
export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  subtitle,
  onBack,
  right,
}) => {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { borderBottomColor: colors.border }]}>
      <View style={styles.row}>
        {onBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Назад · 返回"
            hitSlop={12}
            onPress={onBack}
            style={styles.back}
          >
            <Text style={[styles.backGlyph, { color: colors.text }]}>‹</Text>
          </Pressable>
        ) : null}

        <View style={styles.titleBlock}>
          <Text
            numberOfLines={2}
            style={[styles.title, { color: colors.text }]}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              numberOfLines={1}
              style={[styles.subtitle, { color: colors.textMuted }]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>

        {right ? <View style={styles.right}>{right}</View> : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  back: {
    width: 32,
    height: 40,
    justifyContent: 'center',
    marginRight: spacing.xs,
  },
  backGlyph: {
    fontSize: 32,
    lineHeight: 34,
    fontWeight: '400',
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    fontSize: fontSize.h2,
    lineHeight: 27,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: fontSize.small,
    marginTop: 2,
  },
  right: {
    marginLeft: spacing.md,
  },
});
