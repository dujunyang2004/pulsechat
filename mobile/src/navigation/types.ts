import { NavigatorScreenParams } from '@react-navigation/native';

import { User } from '../types';

export type TabsParamList = {
  Chats: undefined;
  Contacts: undefined;
  Settings: undefined;
};

export type AppStackParamList = {
  Tabs: NavigatorScreenParams<TabsParamList> | undefined;
  Chat: { chatId: number; peer: User };
  UserProfile: { user: User };
  UserSearch: undefined;
  EditProfile: undefined;
  ChangePassword: undefined;
  About: undefined;
  NewGroup: undefined;
  GroupChat: { groupId: number; title: string; memberCount: number };
  GroupInfo: { groupId: number };
};

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-interface
    interface RootParamList extends AppStackParamList {}
  }
}
