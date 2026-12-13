import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSelector } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  useDissolveGroupMutation,
  useGetGroupQuery,
  useLeaveGroupMutation,
  useRenameGroupMutation,
} from '../api/api';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { ErrorBanner } from '../components/Feedback';
import { ScreenHeader } from '../components/ScreenHeader';
import { TextField } from '../components/TextField';
import { strings } from '../i18n/strings';
import { AppStackParamList } from '../navigation/types';
import { selectCurrentUser } from '../store/authSlice';
import { useTheme } from '../theme/ThemeProvider';
import { fontSize, radius, spacing } from '../theme/palettes';
import { apiErrorMessage } from '../utils/errors';
import { groupMemberLabel } from '../utils/group';

type Props = NativeStackScreenProps<AppStackParamList, 'GroupInfo'>;

export const GroupInfoScreen: React.FC<Props> = ({ route, navigation }) => {
  const { groupId } = route.params;
  const { colors } = useTheme();
  const me = useSelector(selectCurrentUser);
  const { data, isLoading, isError, refetch } = useGetGroupQuery(groupId);
  const [renameGroup, { isLoading: renaming }] = useRenameGroupMutation();
  const [leaveGroup] = useLeaveGroupMutation();
  const [dissolveGroup] = useDissolveGroupMutation();

  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);

  const isOwner = Boolean(me && data && data.ownerId === me.id);

  const startRename = () => {
    setTitle(data?.title ?? '');
    setEditing(true);
  };

  const saveRename = async () => {
    if (!title.trim()) {
      return;
    }
    setError(null);
    try {
      await renameGroup({ groupId, title: title.trim() }).unwrap();
      setEditing(false);
    } catch (err) {
      setError(apiErrorMessage(err, strings.errors.unknown));
    }
  };

  const performLeave = async () => {
    try {
      await leaveGroup(groupId).unwrap();
      navigation.popToTop();
    } catch (err) {
      setError(apiErrorMessage(err, strings.errors.unknown));
    }
  };

  const performDissolve = async () => {
    try {
      await dissolveGroup(groupId).unwrap();
      navigation.popToTop();
    } catch (err) {
      setError(apiErrorMessage(err, strings.errors.unknown));
    }
  };

  const confirmLeave = () => {
    Alert.alert(strings.groups.leaveTitle, strings.groups.leaveText, [
      { text: strings.common.cancel, style: 'cancel' },
      { text: strings.groups.leave, style: 'destructive', onPress: performLeave },
    ]);
  };

  const confirmDissolve = () => {
    Alert.alert(strings.groups.dissolveTitle, strings.groups.dissolveText, [
      { text: strings.common.cancel, style: 'cancel' },
      {
        text: strings.groups.dissolve,
        style: 'destructive',
        onPress: performDissolve,
      },
    ]);
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.screen, { backgroundColor: colors.bg }]}
    >
      <ScreenHeader
        title={strings.groups.info}
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        {isError ? (
          <ErrorBanner message={strings.groups.loadError} onRetry={refetch} />
        ) : null}

        {data ? (
          <>
            <View style={styles.hero}>
              <Avatar
                initials={data.initials}
                color={data.avatarColor}
                size={92}
                showPresence={false}
              />
              <Text style={[styles.title, { color: colors.text }]}>
                {data.title}
              </Text>
              <Text style={[styles.meta, { color: colors.textMuted }]}>
                {groupMemberLabel(data.memberCount)}
              </Text>
            </View>

            {error ? (
              <Text style={[styles.error, { color: colors.danger }]}>
                {error}
              </Text>
            ) : null}

            {isOwner ? (
              editing ? (
                <View
                  style={[
                    styles.renameCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <TextField
                    label={strings.groups.renameLabel}
                    value={title}
                    onChangeText={setTitle}
                    maxLength={60}
                    autoFocus
                  />
                  <View style={styles.renameActions}>
                    <Button
                      title={strings.common.cancel}
                      variant="secondary"
                      compact
                      onPress={() => setEditing(false)}
                    />
                    <Button
                      title={strings.groups.save}
                      compact
                      loading={renaming}
                      onPress={saveRename}
                    />
                  </View>
                </View>
              ) : (
                <Pressable
                  onPress={startRename}
                  style={({ pressed }) => [
                    styles.row,
                    {
                      backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.rowTitle, { color: colors.text }]}>
                    {strings.groups.rename}
                  </Text>
                  <Text style={[styles.chevron, { color: colors.textFaint }]}>
                    ›
                  </Text>
                </Pressable>
              )
            ) : null}

            <Text style={[styles.section, { color: colors.textFaint }]}>
              {strings.groups.members} ({data.memberCount})
            </Text>

            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              {data.members.map((member, index) => (
                <View key={member.id}>
                  <View style={styles.memberRow}>
                    <Avatar
                      initials={member.initials}
                      color={member.avatarColor}
                      size={40}
                      showPresence={false}
                    />
                    <View style={styles.memberText}>
                      <Text
                        numberOfLines={1}
                        style={[styles.memberName, { color: colors.text }]}
                      >
                        {member.name}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[styles.memberUsername, { color: colors.textMuted }]}
                      >
                        @{member.username}
                      </Text>
                    </View>
                    {member.id === data.ownerId ? (
                      <Text style={[styles.ownerBadge, { color: colors.accent }]}>
                        {strings.groups.owner}
                      </Text>
                    ) : null}
                  </View>
                  {index < data.members.length - 1 ? (
                    <View
                      style={[
                        styles.divider,
                        { backgroundColor: colors.border, marginLeft: 72 },
                      ]}
                    />
                  ) : null}
                </View>
              ))}
            </View>

            <View style={styles.actions}>
              {isOwner ? (
                <Button
                  title={strings.groups.dissolve}
                  variant="dangerGhost"
                  onPress={confirmDissolve}
                />
              ) : (
                <Button
                  title={strings.groups.leave}
                  variant="dangerGhost"
                  onPress={confirmLeave}
                />
              )}
            </View>
          </>
        ) : isLoading ? (
          <Text style={[styles.loading, { color: colors.textMuted }]}>
            {strings.common.loading}
          </Text>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing.xl, paddingBottom: spacing.xxl },
  hero: { alignItems: 'center', marginTop: spacing.md },
  title: {
    fontSize: fontSize.h2,
    fontWeight: '700',
    marginTop: spacing.lg,
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  meta: { fontSize: fontSize.small, marginTop: 4 },
  error: { fontSize: fontSize.small, marginTop: spacing.md, textAlign: 'center' },
  renameCard: {
    marginTop: spacing.xl,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  renameActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  rowTitle: { flex: 1, fontSize: fontSize.body, fontWeight: '500' },
  chevron: { fontSize: 24, fontWeight: '300' },
  section: {
    marginTop: spacing.xxl,
    marginBottom: spacing.sm,
    fontSize: fontSize.tiny + 1,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  memberText: { flex: 1, marginLeft: spacing.md },
  memberName: { fontSize: fontSize.body, fontWeight: '600' },
  memberUsername: { fontSize: fontSize.small, marginTop: 1 },
  ownerBadge: { fontSize: 11, fontWeight: '700' },
  divider: { height: StyleSheet.hairlineWidth },
  actions: { marginTop: spacing.xxl },
  loading: { textAlign: 'center', marginTop: spacing.xxl },
});
