import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useGetMeQuery, useLogoutMutation } from '../api/api';
import { Avatar } from '../components/Avatar';
import { TabHeader } from '../components/TabHeader';
import { APP_VERSION } from '../config';
import { strings } from '../i18n/strings';
import { AppStackParamList } from '../navigation/types';
import { AppDispatch } from '../store';
import { selectCurrentUser, signedOut } from '../store/authSlice';
import { selectApiUrl, selectThemeMode, themeModeChanged } from '../store/settingsSlice';
import { useTheme } from '../theme/ThemeProvider';
import { cardShadow, fontSize, radius, spacing } from '../theme/palettes';
import { plural } from '../utils/plural';
import { ThemeMode } from '../types';

const THEME_OPTIONS: { mode: ThemeMode; label: string }[] = [
  { mode: 'system', label: strings.settings.themeSystem },
  { mode: 'light', label: strings.settings.themeLight },
  { mode: 'dark', label: strings.settings.themeDark },
];

export const SettingsScreen: React.FC = () => {
  const { colors } = useTheme();
  const dispatch = useDispatch<AppDispatch>();
  const navigation =
    useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const user = useSelector(selectCurrentUser);
  const themeMode = useSelector(selectThemeMode);
  const apiUrl = useSelector(selectApiUrl);
  const { data: me } = useGetMeQuery();
  const [logout] = useLogoutMutation();

  const performLogout = async () => {
    try {
      await logout().unwrap();
    } catch {
      // Offline logout still clears the local session.
    }
    dispatch(signedOut());
  };

  const confirmLogout = () => {
    Alert.alert(strings.settings.logoutTitle, strings.settings.logoutText, [
      { text: strings.common.cancel, style: 'cancel' },
      { text: strings.settings.logout, style: 'destructive', onPress: performLogout },
    ]);
  };

  const stats = me?.stats;

  return (
    <SafeAreaView edges={['top']} style={[styles.screen, { backgroundColor: colors.bg }]}>
      <TabHeader title={strings.settings.title} subtitle={strings.settings.subtitle} />

      <ScrollView contentContainerStyle={styles.content}>
        <Pressable
          onPress={() => navigation.navigate('EditProfile')}
          style={({ pressed }) => [
            styles.profileCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              opacity: pressed ? 0.9 : 1,
            },
            cardShadow,
          ]}
        >
          <Avatar
            initials={user?.initials ?? '?'}
            color={user?.avatarColor ?? colors.accent}
            online={user?.isOnline}
            ringColor={colors.surface}
            size={58}
          />
          <View style={styles.profileText}>
            <Text style={[styles.name, { color: colors.text }]}>
              {user?.name ?? '—'}
            </Text>
            <Text style={[styles.username, { color: colors.textMuted }]}>
              @{user?.username ?? '—'}
            </Text>
            {user?.bio ? (
              <Text
                numberOfLines={2}
                style={[styles.bio, { color: colors.textMuted }]}
              >
                {user.bio}
              </Text>
            ) : null}
          </View>
          <Text style={[styles.chevron, { color: colors.textFaint }]}>›</Text>
        </Pressable>

        {stats ? (
          <View
            style={[
              styles.stats,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Stat
              value={stats.contacts}
              label={`${plural(
                stats.contacts,
                'контакт',
                'контакта',
                'контактов',
              )} · 联系人`}
            />
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <Stat
              value={stats.chats}
              label={`${plural(stats.chats, 'чат', 'чата', 'чатов')} · 聊天`}
            />
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <Stat
              value={stats.unread}
              label={`${plural(
                stats.unread,
                'непрочитанное',
                'непрочитанных',
                'непрочитанных',
              )} · 未读`}
            />
          </View>
        ) : null}

        <Text style={[styles.groupTitle, { color: colors.textFaint }]}>
          {strings.settings.profile}
        </Text>
        <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Row
            title={strings.profile.edit}
            onPress={() => navigation.navigate('EditProfile')}
          />
          <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
          <Row
            title={strings.settings.password}
            onPress={() => navigation.navigate('ChangePassword')}
          />
        </View>

        <Text style={[styles.groupTitle, { color: colors.textFaint }]}>
          {strings.settings.appearance}
        </Text>
        <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.segment}>
            {THEME_OPTIONS.map(option => {
              const active = option.mode === themeMode;
              return (
                <Pressable
                  key={option.mode}
                  onPress={() => dispatch(themeModeChanged(option.mode))}
                  style={[
                    styles.segmentItem,
                    active && { backgroundColor: colors.accent },
                  ]}
                >
                  <Text
                    allowFontScaling={false}
                    style={[
                      styles.segmentLabel,
                      { color: active ? colors.onAccent : colors.textMuted },
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Text style={[styles.groupTitle, { color: colors.textFaint }]}>
          {strings.settings.about}
        </Text>
        <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Row
            title={strings.about.title}
            value={`${strings.settings.version} ${APP_VERSION}`}
            onPress={() => navigation.navigate('About')}
          />
          <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
          <Row title={strings.settings.server} value={apiUrl} />
        </View>

        <Pressable
          onPress={confirmLogout}
          style={({ pressed }) => [
            styles.logout,
            {
              borderColor: colors.danger,
              backgroundColor: pressed ? colors.dangerSoft : 'transparent',
            },
          ]}
        >
          <Text style={[styles.logoutText, { color: colors.danger }]}>
            {strings.settings.logout}
          </Text>
        </Pressable>

        <Text style={[styles.footer, { color: colors.textFaint }]}>
          {strings.settings.footer}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
};

const Stat: React.FC<{ value: number; label: string }> = ({ value, label }) => {
  const { colors } = useTheme();
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color: colors.text }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.textMuted }]}>{label}</Text>
    </View>
  );
};

const Row: React.FC<{ title: string; value?: string; onPress?: () => void }> = ({
  title,
  value,
  onPress,
}) => {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
    >
      <Text style={[styles.rowTitle, { color: colors.text }]}>{title}</Text>
      {value ? (
        <Text
          numberOfLines={1}
          style={[styles.rowValue, { color: colors.textMuted }]}
        >
          {value}
        </Text>
      ) : null}
      {onPress ? (
        <Text style={[styles.chevron, { color: colors.textFaint }]}>›</Text>
      ) : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
  },
  profileText: { flex: 1, marginLeft: spacing.md },
  name: { fontSize: fontSize.h3 + 1, fontWeight: '700', letterSpacing: -0.3 },
  username: { fontSize: fontSize.small, marginTop: 2 },
  bio: { fontSize: fontSize.small, marginTop: 4, lineHeight: 17 },
  chevron: { fontSize: 26, fontWeight: '300', marginLeft: spacing.sm },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing.md,
  },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: fontSize.h3, fontWeight: '700' },
  statLabel: {
    fontSize: 10.5,
    lineHeight: 14,
    marginTop: 2,
    textAlign: 'center',
    paddingHorizontal: 4,
  },
  statDivider: { width: StyleSheet.hairlineWidth, height: 26 },
  groupTitle: {
    fontSize: fontSize.tiny + 1,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
    marginLeft: 4,
  },
  group: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    gap: spacing.sm,
  },
  rowTitle: { flex: 1, fontSize: fontSize.body, fontWeight: '500' },
  rowValue: { fontSize: fontSize.small, maxWidth: '55%' },
  rowDivider: { height: StyleSheet.hairlineWidth, marginLeft: spacing.lg },
  segment: { flexDirection: 'row', padding: 4, gap: 4 },
  segmentItem: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radius.md - 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentLabel: {
    fontSize: 12,
    lineHeight: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  logout: {
    marginTop: spacing.xl,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
  },
  logoutText: { fontSize: fontSize.body, fontWeight: '600' },
  footer: {
    textAlign: 'center',
    marginTop: spacing.xl,
    fontSize: fontSize.tiny + 1,
  },
});
