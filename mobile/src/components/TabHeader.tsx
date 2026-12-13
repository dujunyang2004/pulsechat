import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { fontSize, radius, spacing } from '../theme/palettes';
import { SearchIcon } from './icons';

type TabHeaderProps = {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
};

/** Large title block used by the three tab screens. */
export const TabHeader: React.FC<TabHeaderProps> = ({ title, subtitle, right }) => {
  const { colors } = useTheme();

  return (
    <View style={styles.header}>
      <View style={styles.textBlock}>
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
};

type RoundActionProps = {
  onPress: () => void;
  label: string;
  glyph?: string;
};

export const RoundAction: React.FC<RoundActionProps> = ({
  onPress,
  label,
  glyph = '+',
}) => {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        {
          backgroundColor: colors.accentSoft,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      <Text
        allowFontScaling={false}
        style={[styles.actionGlyph, { color: colors.accent }]}
      >
        {glyph}
      </Text>
    </Pressable>
  );
};

type SearchBarProps = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
};

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChangeText,
  placeholder = 'Поиск · 搜索',
  autoFocus = false,
}) => {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.search,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <SearchIcon color={colors.textFaint} size={16} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textFaint}
        autoFocus={autoFocus}
        autoCapitalize="none"
        autoCorrect={false}
        allowFontScaling={false}
        returnKeyType="search"
        style={[styles.searchInput, { color: colors.text }]}
      />
      {value.length > 0 ? (
        <Pressable onPress={() => onChangeText('')} hitSlop={10}>
          <Text style={[styles.clear, { color: colors.textFaint }]}>✕</Text>
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  textBlock: {
    flex: 1,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  subtitle: {
    fontSize: fontSize.small + 0.5,
    marginTop: 3,
  },
  action: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionGlyph: {
    fontSize: 26,
    lineHeight: 30,
    fontWeight: '400',
    marginTop: -2,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
    height: 42,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: fontSize.body,
    paddingVertical: 0,
  },
  clear: {
    fontSize: 13,
    fontWeight: '600',
  },
});
