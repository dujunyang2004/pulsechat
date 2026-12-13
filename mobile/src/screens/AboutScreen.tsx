import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSelector } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '../components/ScreenHeader';
import { APP_VERSION } from '../config';
import { strings } from '../i18n/strings';
import { AppStackParamList } from '../navigation/types';
import { selectApiUrl } from '../store/settingsSlice';
import { useTheme } from '../theme/ThemeProvider';
import { fontSize, radius, spacing } from '../theme/palettes';

type Props = NativeStackScreenProps<AppStackParamList, 'About'>;

export const AboutScreen: React.FC<Props> = ({ navigation }) => {
  const { colors } = useTheme();
  const apiUrl = useSelector(selectApiUrl);

  const rows: { label: string; value: string }[] = [
    { label: 'Backend · 后端', value: strings.about.backend },
    { label: 'Клиент · 客户端', value: strings.about.frontend },
    { label: 'Состояние · 状态', value: 'Redux Toolkit / RTK Query' },
    { label: 'Транспорт · 传输', value: strings.about.transport },
    { label: strings.settings.server, value: apiUrl },
    { label: strings.settings.version, value: APP_VERSION },
  ];

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.screen, { backgroundColor: colors.bg }]}
    >
      <ScreenHeader
        title={strings.about.title}
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View style={[styles.mark, { backgroundColor: colors.accent }]}>
            <Text
              allowFontScaling={false}
              style={[styles.markText, { color: colors.onAccent }]}
            >
              П
            </Text>
          </View>
          <Text style={[styles.name, { color: colors.text }]}>
            {strings.appName}
          </Text>
          <Text style={[styles.version, { color: colors.textFaint }]}>
            {strings.settings.version} {APP_VERSION} · ПРИк-223
          </Text>
        </View>

        <Text style={[styles.description, { color: colors.textMuted }]}>
          {strings.about.description}
        </Text>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {rows.map((row, index) => (
            <View key={row.label}>
              <View style={styles.row}>
                <Text style={[styles.rowLabel, { color: colors.textMuted }]}>
                  {row.label}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.rowValue, { color: colors.text }]}
                >
                  {row.value}
                </Text>
              </View>
              {index < rows.length - 1 ? (
                <View
                  style={[styles.divider, { backgroundColor: colors.border }]}
                />
              ) : null}
            </View>
          ))}
        </View>

        <Text style={[styles.footer, { color: colors.textFaint }]}>
          {strings.about.footer}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing.xl },
  hero: { alignItems: 'center', marginTop: spacing.lg },
  mark: {
    width: 76,
    height: 76,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markText: { fontSize: 38, fontWeight: '800' },
  name: {
    fontSize: fontSize.h2,
    fontWeight: '800',
    marginTop: spacing.md,
    letterSpacing: -0.4,
  },
  version: { fontSize: fontSize.small, marginTop: 4 },
  description: {
    fontSize: fontSize.body,
    lineHeight: 22,
    marginTop: spacing.xxl,
  },
  card: {
    marginTop: spacing.xl,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md + 2,
    gap: spacing.md,
  },
  rowLabel: { fontSize: fontSize.small },
  rowValue: {
    fontSize: fontSize.small,
    fontWeight: '600',
    maxWidth: '62%',
    textAlign: 'right',
  },
  divider: { height: StyleSheet.hairlineWidth },
  footer: {
    textAlign: 'center',
    marginTop: spacing.xxl,
    fontSize: fontSize.tiny + 1,
  },
});
