import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { strings } from '../i18n/strings';
import { useTheme } from '../theme/ThemeProvider';
import { fontSize, spacing } from '../theme/palettes';
import { Chat, Group, User } from '../types';
import { formatChatTime } from '../utils/time';
import { Avatar } from './Avatar';
import { Badge } from './Feedback';

type ChatListItemProps = {
  chat: Chat;
  onPress: (chat: Chat) => void;
};

export const ChatListItem: React.FC<ChatListItemProps> = ({ chat, onPress }) => {
  const { colors } = useTheme();
  const last = chat.lastMessage;

  const preview = chat.peerTyping
    ? strings.chats.typing
    : last
      ? `${last.mine ? strings.chats.youPrefix : ''}${last.text}`
      : strings.chats.emptyPreview;

  return (
    <Pressable
      onPress={() => onPress(chat)}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: pressed ? colors.surfaceAlt : 'transparent' },
      ]}
    >
      <Avatar
        initials={chat.otherUser.initials}
        color={chat.otherUser.avatarColor}
        online={chat.otherUser.isOnline}
        size={52}
      />

      <View style={styles.body}>
        <View style={styles.topLine}>
          <Text
            numberOfLines={1}
            style={[styles.name, { color: colors.text }]}
          >
            {chat.otherUser.name}
          </Text>
          <Text
            allowFontScaling={false}
            style={[styles.time, { color: colors.textFaint }]}
          >
            {last ? formatChatTime(last.createdAt) : ''}
          </Text>
        </View>

        <View style={styles.bottomLine}>
          <Text
            numberOfLines={1}
            style={[
              styles.preview,
              {
                color: chat.peerTyping
                  ? colors.accent
                  : last && !last.mine && chat.unreadCount > 0
                    ? colors.text
                    : colors.textMuted,
                fontWeight: chat.unreadCount > 0 && !last?.mine ? '600' : '400',
              },
            ]}
          >
            {preview}
          </Text>
          <Badge count={chat.unreadCount} />
        </View>
      </View>
    </Pressable>
  );
};

type GroupListItemProps = {
  group: Group;
  onPress: (group: Group) => void;
};

export const GroupListItem: React.FC<GroupListItemProps> = ({
  group,
  onPress,
}) => {
  const { colors } = useTheme();
  const last = group.lastMessage;

  const preview = last
    ? `${last.mine ? strings.chats.youPrefix : `${last.senderName}: `}${last.text}`
    : strings.chats.emptyPreview;

  return (
    <Pressable
      onPress={() => onPress(group)}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: pressed ? colors.surfaceAlt : 'transparent' },
      ]}
    >
      <Avatar
        initials={group.initials}
        color={group.avatarColor}
        size={52}
        showPresence={false}
      />

      <View style={styles.body}>
        <View style={styles.topLine}>
          <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
            {group.title}
          </Text>
          <Text
            allowFontScaling={false}
            style={[styles.time, { color: colors.textFaint }]}
          >
            {last ? formatChatTime(last.createdAt) : ''}
          </Text>
        </View>

        <View style={styles.bottomLine}>
          <Text
            numberOfLines={1}
            style={[
              styles.preview,
              {
                color:
                  group.unreadCount > 0 && !last?.mine
                    ? colors.text
                    : colors.textMuted,
                fontWeight:
                  group.unreadCount > 0 && !last?.mine ? '600' : '400',
              },
            ]}
          >
            {preview}
          </Text>
          <Badge count={group.unreadCount} />
        </View>
      </View>
    </Pressable>
  );
};

type ContactRowProps = {
  user: User;
  onPress: (user: User) => void;
  right?: React.ReactNode;
  showBio?: boolean;
};

export const ContactRow: React.FC<ContactRowProps> = ({
  user,
  onPress,
  right,
  showBio = false,
}) => {
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={() => onPress(user)}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: pressed ? colors.surfaceAlt : 'transparent' },
      ]}
    >
      <Avatar
        initials={user.initials}
        color={user.avatarColor}
        online={user.isOnline}
        size={46}
      />
      <View style={styles.body}>
        <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
          {user.name}
        </Text>
        <Text
          numberOfLines={1}
          style={[styles.preview, { color: colors.textMuted }]}
        >
          {showBio && user.bio ? user.bio : `@${user.username}`}
        </Text>
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  body: {
    flex: 1,
    marginLeft: spacing.md,
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  bottomLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  name: {
    flex: 1,
    fontSize: fontSize.h3 - 1,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  time: {
    fontSize: fontSize.tiny + 1,
    marginLeft: spacing.sm,
  },
  preview: {
    flex: 1,
    fontSize: fontSize.small + 0.5,
    lineHeight: 18,
  },
  right: {
    marginLeft: spacing.md,
  },
});
