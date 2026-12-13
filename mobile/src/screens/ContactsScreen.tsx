import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useGetContactsQuery } from '../api/api';
import { EmptyState, ErrorBanner } from '../components/Feedback';
import { ContactRow } from '../components/Rows';
import { RoundAction, SearchBar, TabHeader } from '../components/TabHeader';
import { ContactsIcon } from '../components/icons';
import { strings } from '../i18n/strings';
import { AppStackParamList } from '../navigation/types';
import { useTheme } from '../theme/ThemeProvider';
import { fontSize, spacing } from '../theme/palettes';
import { plural } from '../utils/plural';
import { User } from '../types';

type Section = { title: string; data: User[] };

const groupByLetter = (users: User[]): Section[] => {
  const groups = new Map<string, User[]>();
  users.forEach(user => {
    const letter = (user.name.trim()[0] ?? '#').toUpperCase();
    const bucket = groups.get(letter) ?? [];
    bucket.push(user);
    groups.set(letter, bucket);
  });
  return Array.from(groups.entries())
    .sort((a, b) => a[0].localeCompare(b[0], 'ru'))
    .map(([title, data]) => ({ title, data }));
};

export const ContactsScreen: React.FC = () => {
  const { colors } = useTheme();
  const navigation =
    useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { data, isLoading, isError, refetch, isFetching } =
    useGetContactsQuery();
  const [query, setQuery] = useState('');

  const contacts = data?.results ?? [];

  const sections = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = needle
      ? contacts.filter(
          user =>
            user.name.toLowerCase().includes(needle) ||
            user.username.toLowerCase().includes(needle) ||
            user.bio.toLowerCase().includes(needle),
        )
      : contacts;
    return groupByLetter(filtered);
  }, [contacts, query]);

  const openProfile = (user: User) => {
    navigation.navigate('UserProfile', { user });
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.screen, { backgroundColor: colors.bg }]}>
      <TabHeader
        title={strings.contacts.title}
        subtitle={`${contacts.length} ${plural(
          contacts.length,
          'человек',
          'человека',
          'человек',
        )} · ${contacts.length} 位联系人`}
        right={
          <RoundAction
            onPress={() => navigation.navigate('UserSearch')}
            label={strings.contacts.add}
          />
        }
      />

      {contacts.length > 0 ? (
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder={strings.contacts.searchPlaceholder}
        />
      ) : null}

      {isError ? (
        <ErrorBanner message={strings.contacts.errorText} onRetry={refetch} />
      ) : null}

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={item => `contact-${item.id}`}
          renderItem={({ item }) => (
            <ContactRow user={item} onPress={openProfile} showBio />
          )}
          renderSectionHeader={({ section }) => (
            <Text style={[styles.sectionTitle, { color: colors.textFaint }]}>
              {section.title}
            </Text>
          )}
          stickySectionHeadersEnabled={false}
          ItemSeparatorComponent={() => (
            <View
              style={[
                styles.separator,
                { backgroundColor: colors.border, marginLeft: 78 },
              ]}
            />
          )}
          contentContainerStyle={
            sections.length === 0 ? styles.emptyContent : styles.content
          }
          refreshControl={
            <RefreshControl
              refreshing={isFetching && !isLoading}
              onRefresh={() => {
                void refetch();
              }}
              tintColor={colors.accent}
              colors={[colors.accent]}
            />
          }
          ListEmptyComponent={
            contacts.length === 0 ? (
              <EmptyState
                icon={<ContactsIcon color={colors.accent} size={34} />}
                title={strings.contacts.emptyTitle}
                description={strings.contacts.emptyText}
                actionLabel={strings.contacts.add}
                onAction={() => navigation.navigate('UserSearch')}
              />
            ) : (
              <Text style={[styles.noResults, { color: colors.textMuted }]}>
                {strings.contacts.noResults}
              </Text>
            )
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingBottom: spacing.xl,
  },
  emptyContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: fontSize.tiny + 1,
    fontWeight: '700',
    letterSpacing: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
    textTransform: 'uppercase',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
  },
  noResults: {
    textAlign: 'center',
    marginTop: spacing.xxl,
    fontSize: fontSize.body,
  },
});
