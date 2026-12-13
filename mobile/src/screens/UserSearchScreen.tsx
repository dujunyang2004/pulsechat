import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  useAddContactMutation,
  useOpenChatMutation,
  useSearchUsersQuery,
} from '../api/api';
import { EmptyState, ErrorBanner } from '../components/Feedback';
import { ContactRow } from '../components/Rows';
import { SearchBar } from '../components/TabHeader';
import { ScreenHeader } from '../components/ScreenHeader';
import { SEARCH_DEBOUNCE_MS } from '../config';
import { strings } from '../i18n/strings';
import { AppStackParamList } from '../navigation/types';
import { useTheme } from '../theme/ThemeProvider';
import { fontSize, radius, spacing } from '../theme/palettes';
import { SearchUser } from '../types';

type Props = NativeStackScreenProps<AppStackParamList, 'UserSearch'>;

export const UserSearchScreen: React.FC<Props> = ({ navigation }) => {
  const { colors } = useTheme();
  const [term, setTerm] = useState('');
  const [debounced, setDebounced] = useState('');
  const [added, setAdded] = useState<number[]>([]);
  const [busyId, setBusyId] = useState<number | null>(null);

  const [addContact] = useAddContactMutation();
  const [openChat] = useOpenChatMutation();

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(term.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [term]);

  const active = debounced.length >= 2;
  const { data, isFetching, isError, refetch } = useSearchUsersQuery(
    debounced,
    { skip: !active },
  );

  const results = data?.results ?? [];

  const isContact = (user: SearchUser) =>
    user.isContact || added.includes(user.id);

  const add = async (user: SearchUser) => {
    setBusyId(user.id);
    try {
      await addContact(user.id).unwrap();
      setAdded(prev => (prev.includes(user.id) ? prev : [...prev, user.id]));
    } catch {
      // Keep the button available; the error is not fatal here.
    } finally {
      setBusyId(null);
    }
  };

  const write = async (user: SearchUser) => {
    setBusyId(user.id);
    try {
      const chat = await openChat(user.id).unwrap();
      navigation.replace('Chat', { chatId: chat.id, peer: chat.otherUser });
    } catch {
      // ignored
    } finally {
      setBusyId(null);
    }
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.screen, { backgroundColor: colors.bg }]}
    >
      <ScreenHeader
        title={strings.search.title}
        onBack={() => navigation.goBack()}
      />

      <SearchBar
        value={term}
        onChangeText={setTerm}
        placeholder={strings.search.hint}
        autoFocus
      />

      {isError ? (
        <ErrorBanner message={strings.search.error} onRetry={refetch} />
      ) : null}

      {!active ? (
        <EmptyState
          title={strings.search.emptyTitle}
          description={strings.search.hint}
        />
      ) : isFetching && results.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={item => `search-${item.id}`}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={
            results.length === 0 ? styles.emptyContent : styles.content
          }
          renderItem={({ item }) => {
            const contact = isContact(item);
            return (
              <ContactRow
                user={item}
                showBio
                onPress={user =>
                  navigation.navigate('UserProfile', { user })
                }
                right={
                  busyId === item.id ? (
                    <ActivityIndicator color={colors.accent} size="small" />
                  ) : (
                    <Pressable
                      onPress={() => (contact ? write(item) : add(item))}
                      style={({ pressed }) => [
                        styles.action,
                        {
                          backgroundColor: contact
                            ? colors.surfaceAlt
                            : colors.accent,
                          opacity: pressed ? 0.8 : 1,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.actionText,
                          {
                            color: contact ? colors.textMuted : colors.onAccent,
                          },
                        ]}
                      >
                        {contact ? strings.search.write : strings.search.add}
                      </Text>
                    </Pressable>
                  )
                }
              />
            );
          }}
          ItemSeparatorComponent={() => (
            <View
              style={[
                styles.separator,
                { backgroundColor: colors.border, marginLeft: 78 },
              ]}
            />
          )}
          ListEmptyComponent={
            <Text style={[styles.noResults, { color: colors.textMuted }]}>
              {strings.search.noResults}
            </Text>
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { paddingBottom: spacing.xl },
  emptyContent: { flexGrow: 1 },
  separator: { height: StyleSheet.hairlineWidth },
  action: {
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: 7,
    minWidth: 84,
    alignItems: 'center',
  },
  actionText: { fontSize: fontSize.small, fontWeight: '600' },
  noResults: {
    textAlign: 'center',
    marginTop: spacing.xxl,
    fontSize: fontSize.body,
  },
});
