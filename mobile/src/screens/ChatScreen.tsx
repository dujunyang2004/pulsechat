import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  useChatSyncQuery,
  useDeleteMessageMutation,
  useGetMessagesQuery,
  useLazyGetMessagesQuery,
  useMarkReadMutation,
  useSendMessageMutation,
  useSendTypingMutation,
} from '../api/api';
import { Avatar } from '../components/Avatar';
import { EmptyState, ErrorBanner } from '../components/Feedback';
import { MessageBubble, TypingBubble } from '../components/MessageBubble';
import { SendIcon } from '../components/icons';
import { CHAT_POLL_MS, PAGE_SIZE, TYPING_THROTTLE_MS } from '../config';
import { strings } from '../i18n/strings';
import { AppStackParamList } from '../navigation/types';
import { useTheme } from '../theme/ThemeProvider';
import { fontSize, radius, spacing } from '../theme/palettes';
import { ChatMessage, LocalMessage } from '../types';
import {
  dayKey,
  formatDayLabel,
  formatFull,
  formatPresence,
  isOnlineNow,
} from '../utils/time';

type Props = NativeStackScreenProps<AppStackParamList, 'Chat'>;

type RowItem =
  | { type: 'day'; key: string; label: string }
  | { type: 'message'; message: LocalMessage }
  | { type: 'typing' };

const maxId = (messages: ChatMessage[]): number =>
  messages.reduce((max, message) => (message.id > max ? message.id : max), 0);

const mergeMessages = (
  older: LocalMessage[],
  newer: LocalMessage[],
): LocalMessage[] => {
  const map = new Map<number, LocalMessage>();
  [...older, ...newer].forEach(message => {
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

/**
 * A pending bubble is dropped once the server copy of the same text shows up
 * (the sync poll can beat the POST response).
 */
const reconcilePending = (list: LocalMessage[]): LocalMessage[] => {
  const confirmed = list.filter(item => !item.pending && item.id > 0);
  return list.filter(item => {
    if (!item.pending) {
      return true;
    }
    const duplicate = confirmed.some(
      other =>
        other.mine &&
        other.text === item.text &&
        Math.abs(
          new Date(other.createdAt).getTime() -
            new Date(item.createdAt).getTime(),
        ) < 15_000,
    );
    return !duplicate;
  });
};

export const ChatScreen: React.FC<Props> = ({ route, navigation }) => {
  const { chatId, peer } = route.params;
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<RowItem>>(null);
  const typingSentAt = useRef(0);
  const lastMarkedRef = useRef(0);
  const atBottomRef = useRef(true);

  const [messages, setMessages] = useState<LocalMessage[]>([]);
  const [lastId, setLastId] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [draft, setDraft] = useState('');
  const [actionTarget, setActionTarget] = useState<LocalMessage | null>(null);
  const [atBottom, setAtBottom] = useState(true);

  const { data: page, isLoading, isError, refetch } = useGetMessagesQuery({
    chatId,
    limit: PAGE_SIZE,
  });

  const [loadOlderMessages, { isFetching: loadingOlder }] =
    useLazyGetMessagesQuery();
  const [sendMessage] = useSendMessageMutation();
  const [deleteMessage] = useDeleteMessageMutation();
  const [markRead] = useMarkReadMutation();
  const [sendTyping] = useSendTypingMutation();

  const { data: sync } = useChatSyncQuery(
    { chatId, afterId: lastId },
    { skip: !initialized, pollingInterval: CHAT_POLL_MS },
  );

  const notifyRead = useCallback(
    (incoming: ChatMessage[]) => {
      const peerMax = maxId(incoming.filter(message => !message.mine));
      if (peerMax > lastMarkedRef.current) {
        lastMarkedRef.current = peerMax;
        markRead(chatId).catch(() => undefined);
      }
    },
    [chatId, markRead],
  );

  // Initial page.
  useEffect(() => {
    if (!page) {
      return;
    }
    setMessages(prev => (prev.length > 0 ? prev : page.messages));
    setLastId(prev => Math.max(prev, maxId(page.messages)));
    setHasMore(page.hasMore);
    setInitialized(true);
    notifyRead(page.messages);
  }, [page, notifyRead]);

  // Polling result.
  useEffect(() => {
    if (!sync) {
      return;
    }
    const incoming = sync.messages;
    setMessages(prev => {
      let next = mergeMessages(prev, incoming);
      if (sync.peerReadUpTo > 0) {
        next = next.map(message =>
          message.mine &&
          message.id > 0 &&
          message.id <= sync.peerReadUpTo &&
          message.status !== 'read'
            ? { ...message, status: 'read', readAt: message.readAt ?? new Date().toISOString() }
            : message,
        );
      }
      return reconcilePending(next);
    });
    if (incoming.length > 0) {
      setLastId(prev => Math.max(prev, maxId(incoming)));
    }
    notifyRead(incoming);
  }, [sync, notifyRead]);

  // Keep the view pinned to the newest message when the user is at the bottom.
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

  const deliver = useCallback(
    async (text: string) => {
      const tempId = -Date.now();
      const temp: LocalMessage = {
        id: tempId,
        chatId,
        senderId: 0,
        text,
        createdAt: new Date().toISOString(),
        readAt: null,
        status: 'sent',
        mine: true,
        pending: true,
      };
      atBottomRef.current = true;
      setMessages(prev => [...prev, temp]);

      try {
        const saved = await sendMessage({ chatId, text }).unwrap();
        setMessages(prev =>
          reconcilePending(
            // The sync poll may already have delivered the saved message, so
            // merge by id after swapping the optimistic bubble.
            mergeMessages(
              [],
              prev.map(message =>
                message.id === tempId ? { ...saved, pending: false } : message,
              ),
            ),
          ),
        );
        setLastId(prev => Math.max(prev, saved.id));
      } catch {
        setMessages(prev =>
          prev.map(message =>
            message.id === tempId
              ? { ...message, pending: false, failed: true }
              : message,
          ),
        );
      }
    },
    [chatId, sendMessage],
  );

  const submit = () => {
    const text = draft.trim();
    if (!text) {
      return;
    }
    setDraft('');
    deliver(text);
  };

  const retry = (message: LocalMessage) => {
    setMessages(prev => prev.filter(item => item.id !== message.id));
    deliver(message.text);
  };

  const removeMessage = async (message: LocalMessage) => {
    setActionTarget(null);
    setMessages(prev => prev.filter(item => item.id !== message.id));
    if (message.id > 0) {
      try {
        await deleteMessage(message.id).unwrap();
      } catch {
        refetch();
      }
    }
  };

  const loadEarlier = async () => {
    const oldest = messages.find(message => message.id > 0);
    if (!oldest || loadingOlder) {
      return;
    }
    try {
      const result = await loadOlderMessages({
        chatId,
        beforeId: oldest.id,
        limit: PAGE_SIZE,
      }).unwrap();
      setMessages(prev => mergeMessages(result.messages, prev));
      setHasMore(result.hasMore);
    } catch {
      // The button simply stays available for another attempt.
    }
  };

  const onChangeDraft = (value: string) => {
    setDraft(value);
    const now = Date.now();
    if (value.length > 0 && now - typingSentAt.current > TYPING_THROTTLE_MS) {
      typingSentAt.current = now;
      sendTyping(chatId).catch(() => undefined);
    }
  };

  const online = isOnlineNow(sync?.peerLastSeen ?? peer.lastSeen);
  const typing = sync?.peerTyping ?? false;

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
    if (typing) {
      output.push({ type: 'typing' });
    }
    return output;
  }, [messages, typing]);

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
    if (item.type === 'typing') {
      return <TypingBubble />;
    }
    return (
      <MessageBubble
        message={item.message}
        onLongPress={message => setActionTarget(message as LocalMessage)}
        onRetry={message => retry(message as LocalMessage)}
      />
    );
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.screen, { backgroundColor: colors.bg }]}
    >
      <View
        style={[styles.header, { borderBottomColor: colors.border }]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.common.back}
          onPress={() => navigation.goBack()}
          hitSlop={12}
          style={styles.back}
        >
          <Text style={[styles.backGlyph, { color: colors.text }]}>‹</Text>
        </Pressable>

        <Pressable
          style={styles.headerMain}
          onPress={() => navigation.navigate('UserProfile', { user: peer })}
        >
          <Avatar
            initials={peer.initials}
            color={peer.avatarColor}
            size={40}
            online={online}
            ringColor={colors.bg}
          />
          <View style={styles.headerText}>
            <Text
              numberOfLines={1}
              style={[styles.headerName, { color: colors.text }]}
            >
              {peer.name}
            </Text>
            <Text
              numberOfLines={1}
              style={[
                styles.headerPresence,
                { color: typing ? colors.accent : colors.textMuted },
              ]}
            >
              {typing
                ? strings.chats.typing
                : formatPresence(sync?.peerLastSeen ?? peer.lastSeen, online)}
            </Text>
          </View>
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        {isError ? (
          <View style={styles.errorWrap}>
            <ErrorBanner message={strings.chat.loadError} onRetry={refetch} />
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
              item.type === 'day'
                ? `day-${item.key}`
                : item.type === 'typing'
                  ? 'typing'
                  : `m-${item.message.id}`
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
              hasMore ? (
                <Pressable
                  onPress={loadEarlier}
                  style={styles.earlierButton}
                  disabled={loadingOlder}
                >
                  {loadingOlder ? (
                    <ActivityIndicator color={colors.accent} size="small" />
                  ) : (
                    <Text style={[styles.earlierText, { color: colors.accent }]}>
                      {strings.chat.loadEarlier}
                    </Text>
                  )}
                </Pressable>
              ) : undefined
            }
            ListEmptyComponent={
              <EmptyState
                title={strings.chat.emptyTitle}
                description={strings.chat.emptyText}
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
            onChangeText={onChangeDraft}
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
            accessibilityLabel="Отправить · 发送"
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

      {actionTarget ? (
        <Modal transparent visible animationType="fade" onRequestClose={() => setActionTarget(null)}>
          <Pressable
            style={[styles.overlay, { backgroundColor: colors.overlay }]}
            onPress={() => setActionTarget(null)}
          >
            <View
              style={[
                styles.sheet,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.sheetText, { color: colors.textMuted }]} numberOfLines={4}>
                {actionTarget.text}
              </Text>
              <Text style={[styles.sheetMeta, { color: colors.textFaint }]}>
                {formatFull(actionTarget.createdAt)}
                {actionTarget.mine
                  ? ` · ${
                      actionTarget.status === 'read'
                        ? strings.chat.read
                        : strings.chat.delivered
                    }`
                  : ''}
              </Text>

              {actionTarget.mine ? (
                <Pressable
                  onPress={() => removeMessage(actionTarget)}
                  style={styles.sheetAction}
                >
                  <Text style={[styles.sheetDanger, { color: colors.danger }]}>
                    {strings.common.delete}
                  </Text>
                </Pressable>
              ) : null}

              <Pressable
                onPress={() => setActionTarget(null)}
                style={styles.sheetAction}
              >
                <Text style={[styles.sheetCancel, { color: colors.text }]}>
                  {strings.common.cancel}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Modal>
      ) : null}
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
  headerPresence: { fontSize: 12, marginTop: 1 },
  errorWrap: { marginBottom: spacing.sm },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { paddingTop: spacing.sm, paddingBottom: spacing.md },
  listContentFilled: { flexGrow: 1, justifyContent: 'flex-end' },
  dayRow: { alignItems: 'center', marginVertical: spacing.md },
  dayLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
    backgroundColor: 'transparent',
  },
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
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl,
    borderWidth: StyleSheet.hairlineWidth,
  },
  sheetText: { fontSize: fontSize.body, lineHeight: 21 },
  sheetMeta: { fontSize: fontSize.tiny + 1, marginTop: spacing.sm },
  sheetAction: { paddingVertical: spacing.lg, alignItems: 'center' },
  sheetDanger: { fontSize: fontSize.body, fontWeight: '700' },
  sheetCancel: { fontSize: fontSize.body, fontWeight: '600' },
});
