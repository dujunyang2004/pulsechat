import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useGetContactsQuery, useCreateGroupMutation } from '../api/api';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { EmptyState, ErrorBanner } from '../components/Feedback';
import { ScreenHeader } from '../components/ScreenHeader';
import { TextField } from '../components/TextField';
import { strings } from '../i18n/strings';
import { AppStackParamList } from '../navigation/types';
import { useTheme } from '../theme/ThemeProvider';
import { fontSize, radius, spacing } from '../theme/palettes';
import { User } from '../types';
import { apiErrorMessage } from '../utils/errors';

type Props = NativeStackScreenProps<AppStackParamList, 'NewGroup'>;

export const NewGroupScreen: React.FC<Props> = ({ navigation }) => {
  const { colors } = useTheme();
  const { data, isLoading, isError, refetch } = useGetContactsQuery();
  const [createGroup, { isLoading: creating }] = useCreateGroupMutation();

  const [title, setTitle] = useState('');
  const [selected, setSelected] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);

  const contacts = data?.results ?? [];

  const toggle = (user: User) => {
    setSelected(prev =>
      prev.includes(user.id)
        ? prev.filter(id => id !== user.id)
        : [...prev, user.id],
    );
  };

  const canCreate = title.trim().length > 0 && selected.length > 0;

  const submit = async () => {
    if (!canCreate) {
      setError(strings.groups.emptySelect);
      return;
    }
    setError(null);
    try {
      const group = await createGroup({
        title: title.trim(),
        memberIds: selected,
      }).unwrap();
      navigation.replace('GroupChat', {
        groupId: group.id,
        title: group.title,
        memberCount: group.memberCount,
      });
    } catch (err) {
      setError(apiErrorMessage(err, strings.errors.unknown));
    }
  };

  const selectedSet = useMemo(() => new Set(selected), [selected]);

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.screen, { backgroundColor: colors.bg }]}
    >
      <ScreenHeader
        title={strings.groups.newTitle}
        onBack={() => navigation.goBack()}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <FlatList
          data={contacts}
          keyExtractor={item => `pick-${item.id}`}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View>
              <View style={styles.form}>
                <TextField
                  label={strings.groups.titleLabel}
                  value={title}
                  onChangeText={setTitle}
                  placeholder={strings.groups.titlePlaceholder}
                  maxLength={60}
                  hint={strings.groups.membersHint}
                />
                {error ? (
                  <Text style={[styles.error, { color: colors.danger }]}>
                    {error}
                  </Text>
                ) : null}
                <Button
                  title={creating ? strings.groups.creating : strings.groups.create}
                  onPress={submit}
                  loading={creating}
                  disabled={!canCreate}
                />
                <Text style={[styles.membersLabel, { color: colors.textFaint }]}>
                  {strings.groups.membersLabel} ({selected.length})
                </Text>
              </View>
              {isError ? (
                <ErrorBanner message={strings.contacts.errorText} onRetry={refetch} />
              ) : null}
            </View>
          }
          renderItem={({ item }) => {
            const checked = selectedSet.has(item.id);
            return (
              <Pressable
                onPress={() => toggle(item)}
                style={({ pressed }) => [
                  styles.row,
                  { backgroundColor: pressed ? colors.surfaceAlt : 'transparent' },
                ]}
              >
                <Avatar
                  initials={item.initials}
                  color={item.avatarColor}
                  size={44}
                  online={item.isOnline}
                />
                <View style={styles.rowText}>
                  <Text
                    numberOfLines={1}
                    style={[styles.name, { color: colors.text }]}
                  >
                    {item.name}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.username, { color: colors.textMuted }]}
                  >
                    @{item.username}
                  </Text>
                </View>
                <View
                  style={[
                    styles.check,
                    {
                      borderColor: checked ? colors.accent : colors.border,
                      backgroundColor: checked ? colors.accent : 'transparent',
                    },
                  ]}
                >
                  {checked ? <Text style={styles.checkMark}>✓</Text> : null}
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            isLoading ? (
              <View style={styles.center}>
                <ActivityIndicator color={colors.accent} />
              </View>
            ) : (
              <EmptyState
                title={strings.groups.noContacts}
                description={strings.groups.noContactsHint}
                actionLabel={strings.contacts.add}
                onAction={() => navigation.navigate('UserSearch')}
              />
            )
          }
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  list: { paddingBottom: spacing.xxl },
  form: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg },
  error: { fontSize: fontSize.small, marginBottom: spacing.md },
  membersLabel: {
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
    fontSize: fontSize.small,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  rowText: { flex: 1, marginLeft: spacing.md },
  name: { fontSize: fontSize.h3 - 1, fontWeight: '600' },
  username: { fontSize: fontSize.small, marginTop: 2 },
  check: {
    width: 26,
    height: 26,
    borderRadius: radius.pill,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  center: { paddingVertical: spacing.xxxl, alignItems: 'center' },
});
