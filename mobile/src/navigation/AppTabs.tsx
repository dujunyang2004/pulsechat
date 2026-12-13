import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useGetChatsQuery, useGetGroupsQuery } from '../api/api';
import { ChatsIcon, ContactsIcon, SettingsIcon } from '../components/icons';
import { LIST_POLL_MS } from '../config';
import { strings } from '../i18n/strings';
import { ChatsScreen } from '../screens/ChatsScreen';
import { ContactsScreen } from '../screens/ContactsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { useTheme } from '../theme/ThemeProvider';
import { TabsParamList } from './types';

const Tab = createBottomTabNavigator<TabsParamList>();

const icon = (route: keyof TabsParamList, color: string) => {
  switch (route) {
    case 'Chats':
      return <ChatsIcon color={color} size={22} />;
    case 'Contacts':
      return <ContactsIcon color={color} size={22} />;
    default:
      return <SettingsIcon color={color} size={22} />;
  }
};

export const AppTabs: React.FC = () => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  // The only place where the chat list polls; screens share this cache entry.
  const { data } = useGetChatsQuery(undefined, { pollingInterval: LIST_POLL_MS });
  const { data: groups } = useGetGroupsQuery(undefined, {
    pollingInterval: LIST_POLL_MS,
  });
  const unread =
    (data?.results ?? []).reduce(
      (total, chat) => total + chat.unreadCount,
      0,
    ) +
    (groups?.results ?? []).reduce(
      (total, group) => total + group.unreadCount,
      0,
    );

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          // CJK labels are taller than Cyrillic ones, so the bar gets an
          // explicit height that accounts for the gesture inset.
          height: 54 + insets.bottom,
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 6),
        },
        tabBarLabelStyle: { fontSize: 10, lineHeight: 12, fontWeight: '600' },
        tabBarIcon: ({ color }) => (
          <View style={styles.icon}>{icon(route.name, color)}</View>
        ),
      })}
    >
      <Tab.Screen
        name="Chats"
        component={ChatsScreen}
        options={{
          title: strings.tabs.chats,
          tabBarBadge: unread > 0 ? (unread > 99 ? '99+' : unread) : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.accent, fontSize: 10 },
        }}
      />
      <Tab.Screen
        name="Contacts"
        component={ContactsScreen}
        options={{ title: strings.tabs.contacts }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ title: strings.tabs.settings }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
