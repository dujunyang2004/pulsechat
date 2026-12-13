import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { strings } from '../i18n/strings';
import { useTheme } from '../theme/ThemeProvider';
import { fontSize, spacing } from '../theme/palettes';

export const SplashScreen: React.FC = () => {
  const { colors } = useTheme();

  return (
    <SafeAreaView
      style={[styles.screen, { backgroundColor: colors.bg }]}
      edges={['top', 'bottom']}
    >
      <View style={styles.center}>
        <View style={[styles.mark, { backgroundColor: colors.accent }]}>
          <Text
            allowFontScaling={false}
            style={[styles.markText, { color: colors.onAccent }]}
          >
            П
          </Text>
        </View>
        <Text style={[styles.brand, { color: colors.text }]}>
          {strings.appName}
        </Text>
        <Text style={[styles.tagline, { color: colors.textMuted }]}>
          {strings.tagline}
        </Text>
        <ActivityIndicator
          color={colors.textFaint}
          style={styles.loader}
          size="small"
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  mark: {
    width: 84,
    height: 84,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  markText: { fontSize: 42, fontWeight: '800' },
  brand: { fontSize: 34, fontWeight: '800', letterSpacing: -0.8 },
  tagline: { fontSize: fontSize.small, marginTop: 6 },
  loader: { marginTop: spacing.xxl },
});
