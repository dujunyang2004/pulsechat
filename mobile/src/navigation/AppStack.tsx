import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

import { AboutScreen } from '../screens/AboutScreen';
import { ChangePasswordScreen } from '../screens/ChangePasswordScreen';
import { ChatScreen } from '../screens/ChatScreen';
import { EditProfileScreen } from '../screens/EditProfileScreen';
import { GroupChatScreen } from '../screens/GroupChatScreen';
import { GroupInfoScreen } from '../screens/GroupInfoScreen';
import { NewGroupScreen } from '../screens/NewGroupScreen';
import { UserProfileScreen } from '../screens/UserProfileScreen';
import { UserSearchScreen } from '../screens/UserSearchScreen';
import { useTheme } from '../theme/ThemeProvider';
import { AppTabs } from './AppTabs';
import { AppStackParamList } from './types';

const Stack = createNativeStackNavigator<AppStackParamList>();

export const AppStack: React.FC = () => {
  const { colors } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="Tabs" component={AppTabs} />
      <Stack.Screen name="Chat" component={ChatScreen} />
      <Stack.Screen name="GroupChat" component={GroupChatScreen} />
      <Stack.Screen name="GroupInfo" component={GroupInfoScreen} />
      <Stack.Screen name="NewGroup" component={NewGroupScreen} />
      <Stack.Screen name="UserProfile" component={UserProfileScreen} />
      <Stack.Screen name="UserSearch" component={UserSearchScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="About" component={AboutScreen} />
    </Stack.Navigator>
  );
};
