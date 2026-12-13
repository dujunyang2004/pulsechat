import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useGetChatsQuery, useGetGroupsQuery } from '../api/api';
import { EmptyState, ErrorBanner } from '../components/Feedback';
import { ChatListItem, GroupListItem } from '../components/Rows';
import { RoundAction, SearchBar, TabHeader } from '../components/TabHeader';
import { ChatsIcon } from '../components/icons';
import { strings } from '../i18n/strings';
import { AppStackParamList } from '../navigation/types';
import { useTheme } from '../theme/ThemeProvider';
import { fontSize, spacing } from '../theme/palettes';
import { Chat, Group } from '../types';
import { plural } from '../utils/plural';

type FeedItem =
  | { kind: 'dm'; chat: Chat; at: string }
  | { kind: 'group'; group: Group; at: string };

export const ChatsScreen: React.FC = () => {
  const { colors } = useTheme();
  const navigation =
    useNavigation<NativeStackNavigationProp<AppStackParamList>>();

  const chatsQuery = useGetChatsQuery();
  const groupsQuery = useGetGroupsQuery();
  const [query, setQuery] = useState('');

  const chats = chatsQuery.data?.results ?? [];
  const groups = groupsQuery.data?.results ?? [];
  const isLoading = chatsQuery.isLoading || groupsQuery.isLoading;
  const isError = chatsQuery.isError || groupsQuery.isError;
  const isFetching = chatsQuery.isFetching || groupsQuery.isFetching;

  const unread =
    chats.reduce((total, chat) => total + chat.unreadCount, 0) +
    groups.reduce((total, group) => total + group.unreadCount, 0);

  const feed = useMemo<FeedItem[]>(() => {
    const items: FeedItem[] = [];
    chats.forEach(chat =>
      items.push({
        kind: 'dm',
        chat,
        at: chat.lastMessage?.createdAt ?? chat.createdAt,
      }),
    );
    groups.forEach(group =>
      items.push({
        kind: 'group',
        group,
        at: group.lastMessage?.createdAt ?? group.createdAt,
      }),
    );
    return items.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
  }, [chats, groups]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return feed;
    }
    return feed.filter(item => {
      if (item.kind === 'group') {
        return (
          item.group.title.toLowerCase().includes(needle) ||
          (item.group.lastMessage?.text.toLowerCase().includes(needle) ?? false)
        );
      }
      const user = item.chat.otherUser;
      return (
        user.name.toLowerCase().includes(needle) ||
        user.username.toLowerCase().includes(needle) ||
        (item.chat.lastMessage?.text.toLowerCase().includes(needle) ?? false)
      );
    });
  }, [feed, query]);

  const openChat = (chat: Chat) => {
    navigation.navigate('Chat', { chatId: chat.id, peer: chat.otherUser });
  };

  const openGroup = (group: Group) => {
    navigation.navigate('GroupChat', {
      groupId: group.id,
      title: group.title,
      memberCount: group.memberCount,
    });
  };

  const showActions = () => {
    Alert.alert(strings.chats.title, undefined, [
      {
        text: strings.groups.actionFind,
        onPress: () => navigation.navigate('UserSearch'),
      },
      {
        text: strings.groups.action,
        onPress: () => navigation.navigate('NewGroup'),
      },
      { text: strings.common.cancel, style: 'cancel' },
    ]);
  };

  const subtitle =
    unread > 0
      ? `${unread} ${plural(
          unread,
          'непрочитанное',
          'непрочитанных',
          'непрочитанных',
        )} · ${unread} 条未读`
      : strings.chats.subtitle;

  const isEmpty = chats.length === 0 && groups.length === 0;

  return (
    <SafeAreaView edges={['top']} style={[styles.screen, { backgroundColor: colors.bg }]}>
      <TabHeader
        title={strings.chats.title}
        subtitle={subtitle}
        right={<RoundAction onPress={showActions} label={strings.contacts.add} />}
      />

      {!isEmpty ? (
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder={strings.chats.searchPlaceholder}
        />
      ) : null}

      {isError ? (
        <ErrorBanner
          message={strings.chats.errorText}
          onRetry={() => {
            void chatsQuery.refetch();
            void groupsQuery.refetch();
          }}
        />
      ) : null}

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item =>
            item.kind === 'dm' ? `chat-${item.chat.id}` : `group-${item.group.id}`
          }
          renderItem={({ item }) =>
            item.kind === 'dm' ? (
              <ChatListItem chat={item.chat} onPress={openChat} />
            ) : (
              <GroupListItem group={item.group} onPress={openGroup} />
            )
          }
          ItemSeparatorComponent={() => (
            <View
              style={[
                styles.separator,
                { backgroundColor: colors.border, marginLeft: 84 },
              ]}
            />
          )}
          contentContainerStyle={
            filtered.length === 0 ? styles.emptyContent : styles.content
          }
          refreshControl={
            <RefreshControl
              refreshing={isFetching && !isLoading}
              onRefresh={() => {
                void chatsQuery.refetch();
                void groupsQuery.refetch();
              }}
              tintColor={colors.accent}
              colors={[colors.accent]}
            />
          }
          ListEmptyComponent={
            isEmpty ? (
              <EmptyState
                icon={<ChatsIcon color={colors.accent} size={34} />}
                title={strings.chats.emptyTitle}
                description={strings.chats.emptyText}
                actionLabel={strings.chats.emptyAction}
                onAction={() => navigation.navigate('UserSearch')}
              />
            ) : (
              <Text style={[styles.noResults, { color: colors.textMuted }]}>
                {strings.chats.noResults}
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
  separator: {
    height: StyleSheet.hairlineWidth,
  },
  noResults: {
    textAlign: 'center',
    marginTop: spacing.xxl,
    fontSize: fontSize.body,
  },
});
