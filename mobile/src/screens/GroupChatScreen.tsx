import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  useGetGroupMessagesQuery,
  useGetGroupQuery,
  useLazyGetGroupMessagesQuery,
  useMarkGroupReadMutation,
  useSendGroupMessageMutation,
} from '../api/api';
import { Avatar } from '../components/Avatar';
import { EmptyState, ErrorBanner } from '../components/Feedback';
import { MessageBubble } from '../components/MessageBubble';
import { SendIcon } from '../components/icons';
import { CHAT_POLL_MS, PAGE_SIZE } from '../config';
import { strings } from '../i18n/strings';
import { AppStackParamList } from '../navigation/types';
import { useTheme } from '../theme/ThemeProvider';
import { fontSize, radius, spacing } from '../theme/palettes';
import { GroupMessage, LocalGroupMessage } from '../types';
import { groupInitials, groupMemberLabel } from '../utils/group';
import { dayKey, formatDayLabel } from '../utils/time';

type Props = NativeStackScreenProps<AppStackParamList, 'GroupChat'>;

type RowItem =
  | { type: 'day'; key: string; label: string }
  | { type: 'message'; message: LocalGroupMessage };

const maxId = (messages: { id: number }[]): number =>
  messages.reduce((max, item) => (item.id > max ? item.id : max), 0);

const mergeMessages = (
  current: LocalGroupMessage[],
  incoming: GroupMessage[],
): LocalGroupMessage[] => {
  const map = new Map<number, LocalGroupMessage>();
  [...current, ...incoming].forEach(message => {
    const existing = map.get(message.id);
    map.set(message.id, existing ? { ...existing, ...message } : message);
  });
  return Array.from(map.values()).sort((a, b) => {
    if (a.createdAt === b.createdAt) {
      return a.id - b.id;
    }
    return a.createdAt < b.createdAt ? -1 : 1;
  });
};

const dropConfirmedDuplicates = (
  list: LocalGroupMessage[],
): LocalGroupMessage[] => {
  const confirmed = list.filter(item => !item.pending && item.id > 0);
  return list.filter(item => {
    if (!item.pending) {
      return true;
    }
    return !confirmed.some(
      other =>
        other.mine &&
        other.text === item.text &&
        Math.abs(
          new Date(other.createdAt).getTime() -
            new Date(item.createdAt).getTime(),
        ) < 15_000,
    );
  });
};

export const GroupChatScreen: React.FC<Props> = ({ route, navigation }) => {
  const { groupId, title, memberCount } = route.params;
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<RowItem>>(null);
  const atBottomRef = useRef(true);
  const lastMarkedRef = useRef(0);

  const [messages, setMessages] = useState<LocalGroupMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [initialized, setInitialized] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);

  const { data: page, isLoading, isError, refetch } = useGetGroupMessagesQuery(
    { groupId, limit: PAGE_SIZE },
    { pollingInterval: CHAT_POLL_MS },
  );
  const { data: groupInfo } = useGetGroupQuery(groupId);
  const [loadOlder] = useLazyGetGroupMessagesQuery();
  const [sendMessage] = useSendGroupMessageMutation();
  const [markRead] = useMarkGroupReadMutation();

  useEffect(() => {
    if (!page) {
      return;
    }
    setMessages(prev => mergeMessages(prev, page.messages));
    setInitialized(true);
    const peerMax = maxId(page.messages.filter(message => !message.mine));
    if (peerMax > lastMarkedRef.current) {
      lastMarkedRef.current = peerMax;
      markRead(groupId).catch(() => undefined);
    }
  }, [page, groupId, markRead]);

  useEffect(() => {
    if (!initialized || messages.length === 0) {
      return;
    }
    if (atBottomRef.current) {
      const timer = setTimeout(
        () => listRef.current?.scrollToEnd({ animated: true }),
        60,
      );
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [messages.length, initialized]);

  const deliver = async (text: string) => {
    const tempId = -Date.now();
    const temp: LocalGroupMessage = {
      id: tempId,
      groupId,
      senderId: 0,
      senderName: 'Вы · 我',
      senderInitials: 'Я',
      senderColor: colors.accent,
      text,
      createdAt: new Date().toISOString(),
      readCount: 1,
      mine: true,
      pending: true,
    };
    atBottomRef.current = true;
    setMessages(prev => [...prev, temp]);
    try {
      const saved = await sendMessage({ groupId, text }).unwrap();
      setMessages(prev =>
        dropConfirmedDuplicates(
          mergeMessages(
            [],
            prev.map(message =>
              message.id === tempId ? { ...saved, pending: false } : message,
            ),
          ),
        ),
      );
    } catch {
      setMessages(prev =>
        prev.map(message =>
          message.id === tempId
            ? { ...message, pending: false, failed: true }
            : message,
        ),
      );
    }
  };

  const submit = () => {
    const text = draft.trim();
    if (!text) {
      return;
    }
    setDraft('');
    deliver(text);
  };

  const onLoadEarlier = async () => {
    const oldest = messages.find(message => message.id > 0);
    if (!oldest || loadingOlder) {
      return;
    }
    setLoadingOlder(true);
    try {
      const older = await loadOlder({
        groupId,
        beforeId: oldest.id,
        limit: PAGE_SIZE,
      }).unwrap();
      setMessages(prev => mergeMessages(prev, older.messages));
    } catch {
      // keep the button available
    } finally {
      setLoadingOlder(false);
    }
  };

  const rows = useMemo<RowItem[]>(() => {
    const output: RowItem[] = [];
    let currentDay = '';
    messages.forEach(message => {
      const key = dayKey(message.createdAt);
      if (key !== currentDay) {
        currentDay = key;
        output.push({
          type: 'day',
          key,
          label: formatDayLabel(message.createdAt),
        });
      }
      output.push({ type: 'message', message });
    });
    return output;
  }, [messages]);

  const renderItem = ({ item }: { item: RowItem }) => {
    if (item.type === 'day') {
      return (
        <View style={styles.dayRow}>
          <Text style={[styles.dayLabel, { color: colors.textFaint }]}>
            {item.label}
          </Text>
        </View>
      );
    }
    return (
      <MessageBubble
        message={item.message}
        onLongPress={() => undefined}
        senderName={item.message.mine ? undefined : item.message.senderName}
        readCount={item.message.mine ? item.message.readCount : undefined}
        memberCount={displayMemberCount}
      />
    );
  };

  const displayTitle = groupInfo?.title ?? title;
  const displayMemberCount = groupInfo?.memberCount ?? memberCount;
  const displayColor = groupInfo?.avatarColor ?? colors.accent;
  const displayInitials = groupInfo?.initials ?? groupInitials(title);

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.screen, { backgroundColor: colors.bg }]}
    >
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={12}
          style={styles.back}
        >
          <Text style={[styles.backGlyph, { color: colors.text }]}>‹</Text>
        </Pressable>

        <Pressable
          style={styles.headerMain}
          onPress={() => navigation.navigate('GroupInfo', { groupId })}
        >
          <Avatar
            initials={displayInitials}
            color={displayColor}
            size={40}
            showPresence={false}
          />
          <View style={styles.headerText}>
            <Text
              numberOfLines={1}
              style={[styles.headerName, { color: colors.text }]}
            >
              {displayTitle}
            </Text>
            <Text
              numberOfLines={1}
              style={[styles.headerPresence, { color: colors.textMuted }]}
            >
              {groupMemberLabel(displayMemberCount)}
            </Text>
          </View>
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {isError ? (
          <View style={styles.errorWrap}>
            <ErrorBanner message={strings.groups.loadError} onRetry={refetch} />
          </View>
        ) : null}

        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.accent} />
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={rows}
            keyExtractor={item =>
              item.type === 'day' ? `day-${item.key}` : `m-${item.message.id}`
            }
            renderItem={renderItem}
            contentContainerStyle={[
              styles.listContent,
              messages.length > 0 && styles.listContentFilled,
            ]}
            keyboardShouldPersistTaps="handled"
            onScroll={event => {
              const { contentOffset, contentSize, layoutMeasurement } =
                event.nativeEvent;
              const distance =
                contentSize.height -
                contentOffset.y -
                layoutMeasurement.height;
              atBottomRef.current = distance < 120;
              setAtBottom(distance < 120);
            }}
            scrollEventThrottle={64}
            ListHeaderComponent={
              messages.length >= PAGE_SIZE ? (
                <Pressable
                  onPress={onLoadEarlier}
                  style={styles.earlierButton}
                  disabled={loadingOlder}
                >
                  {loadingOlder ? (
                    <ActivityIndicator color={colors.accent} size="small" />
                  ) : (
                    <Text
                      style={[styles.earlierText, { color: colors.accent }]}
                    >
                      {strings.chat.loadEarlier}
                    </Text>
                  )}
                </Pressable>
              ) : undefined
            }
            ListEmptyComponent={
              <EmptyState
                title={strings.groups.emptyChat}
                description={strings.groups.emptyChatText}
              />
            }
          />
        )}

        {!atBottom && messages.length > 3 ? (
          <Pressable
            onPress={() => {
              atBottomRef.current = true;
              listRef.current?.scrollToEnd({ animated: true });
            }}
            style={[
              styles.scrollDown,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.scrollDownText, { color: colors.accent }]}>
              ↓
            </Text>
          </Pressable>
        ) : null}

        <View
          style={[
            styles.composer,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 8),
            },
          ]}
        >
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={strings.chat.inputPlaceholder}
            placeholderTextColor={colors.textFaint}
            selectionColor={colors.accent}
            multiline
            maxLength={4000}
            allowFontScaling={false}
            style={[
              styles.input,
              { backgroundColor: colors.surfaceAlt, color: colors.text },
            ]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.chat.send}
            disabled={!draft.trim()}
            onPress={submit}
            style={[
              styles.send,
              {
                backgroundColor: draft.trim() ? colors.accent : colors.surfaceAlt,
              },
            ]}
          >
            <SendIcon
              color={draft.trim() ? colors.onAccent : colors.textFaint}
              size={17}
            />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  back: { width: 34, height: 44, justifyContent: 'center', alignItems: 'center' },
  backGlyph: { fontSize: 32, lineHeight: 34, marginTop: -2 },
  headerMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 2,
  },
  headerText: { flex: 1, marginLeft: spacing.md },
  headerName: { fontSize: fontSize.h3, fontWeight: '600', letterSpacing: -0.2 },
  headerPresence: { fontSize: 12, marginTop: 2 },
  errorWrap: { marginBottom: spacing.sm },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { paddingTop: spacing.sm, paddingBottom: spacing.md },
  listContentFilled: { flexGrow: 1, justifyContent: 'flex-end' },
  dayRow: { alignItems: 'center', marginVertical: spacing.md },
  dayLabel: { fontSize: 11, fontWeight: '600', letterSpacing: 0.3 },
  earlierButton: { alignSelf: 'center', padding: spacing.md },
  earlierText: { fontSize: fontSize.small, fontWeight: '600' },
  scrollDown: {
    position: 'absolute',
    right: spacing.lg,
    bottom: 92,
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollDownText: { fontSize: 18, fontWeight: '600' },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderRadius: radius.xl - 2,
    paddingHorizontal: spacing.lg,
    paddingTop: 11,
    paddingBottom: 11,
    fontSize: fontSize.body,
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
