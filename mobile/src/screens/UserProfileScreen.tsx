import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  useGetContactsQuery,
  useOpenChatMutation,
  useRemoveContactMutation,
} from '../api/api';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { ScreenHeader } from '../components/ScreenHeader';
import { strings } from '../i18n/strings';
import { AppStackParamList } from '../navigation/types';
import { useTheme } from '../theme/ThemeProvider';
import { fontSize, spacing } from '../theme/palettes';
import { formatPresence, isOnlineNow } from '../utils/time';

type Props = NativeStackScreenProps<AppStackParamList, 'UserProfile'>;

export const UserProfileScreen: React.FC<Props> = ({ route, navigation }) => {
  const { user } = route.params;
  const { colors } = useTheme();
  const { data: contacts } = useGetContactsQuery();
  const [openChat, { isLoading: opening }] = useOpenChatMutation();
  const [removeContact, { isLoading: removing }] = useRemoveContactMutation();

  const isContact = (contacts?.results ?? []).some(
    contact => contact.id === user.id,
  );
  const online = isOnlineNow(user.lastSeen) || user.isOnline;

  const write = async () => {
    try {
      const chat = await openChat(user.id).unwrap();
      navigation.replace('Chat', { chatId: chat.id, peer: chat.otherUser });
    } catch {
      // The button can simply be pressed again.
    }
  };

  const confirmRemove = () => {
    Alert.alert(strings.contacts.deleteTitle, strings.contacts.deleteText, [
      { text: strings.common.cancel, style: 'cancel' },
      {
        text: strings.common.delete,
        style: 'destructive',
        onPress: async () => {
          try {
            await removeContact(user.id).unwrap();
            navigation.goBack();
          } catch {
            // ignored
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.screen, { backgroundColor: colors.bg }]}
    >
      <ScreenHeader
        title={strings.profile.title}
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Avatar
            initials={user.initials}
            color={user.avatarColor}
            size={104}
            online={online}
            ringColor={colors.bg}
          />
          <Text style={[styles.name, { color: colors.text }]}>{user.name}</Text>
          <Text style={[styles.username, { color: colors.textMuted }]}>
            @{user.username}
          </Text>
          <Text
            style={[
              styles.presence,
              { color: online ? colors.success : colors.textFaint },
            ]}
          >
            {formatPresence(user.lastSeen, online)}
          </Text>
        </View>

        {user.bio ? (
          <View
            style={[
              styles.bioCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.bioLabel, { color: colors.textFaint }]}>
              {strings.profile.bio}
            </Text>
            <Text style={[styles.bio, { color: colors.text }]}>{user.bio}</Text>
          </View>
        ) : null}

        <View style={styles.actions}>
          <Button
            title={strings.profile.write}
            onPress={write}
            loading={opening}
          />
          {isContact ? (
            <Button
              title={strings.profile.remove}
              variant="dangerGhost"
              onPress={confirmRemove}
              loading={removing}
              style={styles.removeButton}
            />
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing.xl },
  hero: { alignItems: 'center', marginTop: spacing.lg },
  name: {
    fontSize: fontSize.h2,
    fontWeight: '700',
    letterSpacing: -0.4,
    marginTop: spacing.lg,
  },
  username: { fontSize: fontSize.body, marginTop: 3 },
  presence: { fontSize: fontSize.small, marginTop: spacing.sm },
  bioCard: {
    marginTop: spacing.xxl,
    padding: spacing.lg,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  bioLabel: {
    fontSize: fontSize.tiny + 1,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  bio: { fontSize: fontSize.body, lineHeight: 22 },
  actions: { marginTop: spacing.xxl },
  removeButton: { marginTop: spacing.md },
});
