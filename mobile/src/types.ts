/** Shapes returned by the Django API (camelCase, see the camel-case renderer). */

export type User = {
  id: number;
  username: string;
  nickname: string;
  name: string;
  bio: string;
  avatarColor: string;
  initials: string;
  isOnline: boolean;
  lastSeen: string;
};

export type SearchUser = User & { isContact: boolean };

export type MessageStatus = 'sent' | 'read';

export type ChatMessage = {
  id: number;
  chatId: number;
  senderId: number;
  text: string;
  createdAt: string;
  readAt: string | null;
  status: MessageStatus;
  mine: boolean;
};

/** Message as rendered locally: adds optimistic-send bookkeeping. */
export type LocalMessage = ChatMessage & {
  failed?: boolean;
  pending?: boolean;
};

export type Chat = {
  id: number;
  otherUser: User;
  lastMessage: ChatMessage | null;
  unreadCount: number;
  peerTyping: boolean;
  createdAt: string;
};

export type AuthResponse = { token: string; user: User };

export type MeResponse = {
  user: User;
  stats: { contacts: number; chats: number; unread: number };
};

export type ContactsResponse = { results: User[] };
export type ChatsResponse = { results: Chat[] };
export type SearchResponse = { results: SearchUser[]; query: string };

export type MessagePage = { messages: ChatMessage[]; hasMore: boolean };
export type ChatSyncResponse = {
  messages: ChatMessage[];
  hasMore: boolean;
  peerTyping: boolean;
  peerLastSeen: string | null;
  peerReadUpTo: number;
  serverTime: string;
};

export type ThemeMode = 'system' | 'light' | 'dark';

// ---------------------------------------------------------------------------
// Group chats
// ---------------------------------------------------------------------------
export type GroupMessage = {
  id: number;
  groupId: number;
  senderId: number;
  senderName: string;
  senderInitials: string;
  senderColor: string;
  text: string;
  createdAt: string;
  readCount: number;
  mine: boolean;
};

export type LocalGroupMessage = GroupMessage & {
  failed?: boolean;
  pending?: boolean;
};

export type Group = {
  id: number;
  title: string;
  avatarColor: string;
  initials: string;
  ownerId: number;
  memberCount: number;
  unreadCount: number;
  lastMessage: GroupMessage | null;
  createdAt: string;
};

export type GroupDetail = Group & { members: User[] };

export type GroupsResponse = { results: Group[] };

export type GroupMessagePage = { messages: GroupMessage[]; hasMore: boolean };

export type GroupSyncResponse = {
  messages: GroupMessage[];
  hasMore: boolean;
  memberCount: number;
  serverTime: string;
};
