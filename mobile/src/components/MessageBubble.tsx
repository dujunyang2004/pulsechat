import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { fontSize, radius, spacing } from '../theme/palettes';
import { formatTime } from '../utils/time';

const PENDING = 0.65;

const Ticks: React.FC<{ read: boolean; color: string }> = ({ read, color }) => (
  <Text
    allowFontScaling={false}
    style={[styles.ticks, { color, opacity: read ? 1 : 0.7 }]}
  >
    {read ? '✓✓' : '✓'}
  </Text>
);

type BubbleMessage = {
  id: number;
  text: string;
  createdAt: string;
  mine: boolean;
  pending?: boolean;
  failed?: boolean;
  status?: 'sent' | 'read';
};

type MessageBubbleProps = {
  message: BubbleMessage;
  onLongPress: (message: BubbleMessage) => void;
  onRetry?: (message: BubbleMessage) => void;
  /** Group chats: author name above incoming bubbles. */
  senderName?: string;
  /** Group chats: how many members have read the message. */
  readCount?: number;
  /** Group chats: total members, rendered as "✓✓ 2/5". */
  memberCount?: number;
};

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  onLongPress,
  onRetry,
  senderName,
  readCount,
  memberCount,
}) => {
  const { colors } = useTheme();
  const mine = message.mine;
  const background = mine ? colors.bubbleOut : colors.bubbleIn;
  const textColor = mine ? colors.bubbleOutText : colors.text;
  const metaColor = mine
    ? 'rgba(255,255,255,0.72)'
    : 'rgba(120,132,155,0.85)';

  return (
    <View
      style={[
        styles.wrapper,
        { alignItems: mine ? 'flex-end' : 'flex-start' },
      ]}
    >
      <Pressable
        onLongPress={() => onLongPress(message)}
        delayLongPress={260}
        style={[
          styles.bubble,
          {
            backgroundColor: background,
            opacity: message.pending ? PENDING : 1,
            borderTopLeftRadius: mine ? radius.lg : radius.sm,
            borderTopRightRadius: mine ? radius.sm : radius.lg,
            borderColor: mine ? 'transparent' : colors.border,
            borderWidth: mine ? 0 : StyleSheet.hairlineWidth,
          },
        ]}
      >
        {!mine && senderName ? (
          <Text
            allowFontScaling={false}
            style={[styles.sender, { color: colors.accent }]}
          >
            {senderName}
          </Text>
        ) : null}

        <Text
          allowFontScaling={false}
          style={[styles.text, { color: textColor }]}
        >
          {message.text}
        </Text>

        <View style={styles.meta}>
          <Text
            allowFontScaling={false}
            style={[styles.time, { color: metaColor }]}
          >
            {formatTime(message.createdAt)}
          </Text>
          {mine ? (
            readCount !== undefined ? (
              <Text
                allowFontScaling={false}
                style={[styles.ticksWide, { color: metaColor }]}
              >
                ✓✓ {readCount}/{memberCount}
              </Text>
            ) : (
              <Ticks read={message.status === 'read'} color={metaColor} />
            )
          ) : null}
        </View>
      </Pressable>

      {message.failed ? (
        <View style={styles.failedRow}>
          <Text style={[styles.failedText, { color: colors.danger }]}>
            Не отправлено · 未发送
          </Text>
          {onRetry ? (
            <Text
              onPress={() => onRetry(message)}
              style={[styles.retry, { color: colors.accent }]}
            >
              Повторить · 重试
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};

/** Three bouncing dots shown inside the peer's chat bubble. */
export const TypingBubble: React.FC = () => {
  const { colors } = useTheme();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: 1200,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [progress]);

  return (
    <View style={[styles.row, { justifyContent: 'flex-start' }]}>
      <View
        style={[
          styles.bubble,
          styles.typing,
          { backgroundColor: colors.bubbleIn, borderColor: colors.border },
        ]}
      >
        {[0, 1, 2].map(index => {
          const opacity = progress.interpolate({
            inputRange: [0, 0.2, 0.4, 1],
            outputRange: index === 0 ? [0.3, 1, 0.3, 0.3] : [0.3, 0.3, 0.3, 0.3],
          });
          const translateY = progress.interpolate({
            inputRange: [0, 0.2, 0.4, 1],
            outputRange: index === 1 ? [0, -3, 0, 0] : index === 2 ? [0, 0, -3, 0] : [0, -3, 0, 0],
          });
          return (
            <Animated.View
              key={index}
              style={[
                styles.dot,
                { backgroundColor: colors.textMuted, opacity, transform: [{ translateY }] },
              ]}
            />
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: spacing.lg,
    marginBottom: 2,
  },
  row: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    marginBottom: 2,
  },
  bubble: {
    maxWidth: '82%',
    paddingHorizontal: spacing.md + 2,
    paddingTop: spacing.sm + 2,
    paddingBottom: 6,
    borderRadius: radius.lg,
  },
  text: {
    fontSize: fontSize.body,
    lineHeight: 21,
  },
  sender: {
    fontSize: 11.5,
    fontWeight: '700',
    marginBottom: 3,
    letterSpacing: 0.2,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 2,
  },
  time: {
    fontSize: 10.5,
    marginRight: 3,
  },
  ticks: {
    fontSize: 11,
    letterSpacing: -2.5,
    fontWeight: '700',
  },
  ticksWide: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  failedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: spacing.md,
  },
  failedText: {
    fontSize: 12,
    fontWeight: '500',
  },
  retry: {
    fontSize: 12,
    fontWeight: '700',
  },
  typing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
