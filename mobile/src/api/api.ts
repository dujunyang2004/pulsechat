import {
  BaseQueryFn,
  createApi,
  FetchArgs,
  fetchBaseQuery,
  FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';

import { API_PATH } from '../config';
import type { AuthState } from '../store/authSlice';
import { signedOut } from '../store/authSlice';
import type { SettingsState } from '../store/settingsSlice';
import {
  AuthResponse,
  Chat,
  ChatMessage,
  ChatsResponse,
  ChatSyncResponse,
  ContactsResponse,
  Group,
  GroupDetail,
  GroupMessage,
  GroupMessagePage,
  GroupsResponse,
  GroupSyncResponse,
  MeResponse,
  MessagePage,
  SearchResponse,
  User,
} from '../types';

type ApiState = { auth: AuthState; settings: SettingsState };

/**
 * Base query that reads the API host and token from the store on every call,
 * so changing the server address on the login screen takes effect at once.
 */
const apiBaseQuery: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const state = api.getState() as ApiState;
  const baseUrl = `${state.settings.apiUrl.replace(/\/+$/, '')}${API_PATH}`;
  const token = state.auth.token;

  const request = fetchBaseQuery({
    baseUrl,
    prepareHeaders: headers => {
      headers.set('accept', 'application/json');
      if (token) {
        headers.set('authorization', `Token ${token}`);
      }
      return headers;
    },
  });

  const result = await request(args, api, extraOptions);

  // An invalid/expired token kicks the user back to the login screen.
  if (result.error && result.error.status === 401 && token) {
    api.dispatch(signedOut());
  }

  return result;
};

export const api = createApi({
  reducerPath: 'api',
  baseQuery: apiBaseQuery,
  tagTypes: ['Chats', 'Contacts', 'Me', 'Groups'],
  endpoints: builder => ({
    register: builder.mutation<
      AuthResponse,
      { username: string; password: string; nickname?: string }
    >({
      query: body => ({ url: '/auth/register/', method: 'POST', body }),
    }),

    login: builder.mutation<AuthResponse, { username: string; password: string }>({
      query: body => ({ url: '/auth/login/', method: 'POST', body }),
    }),

    logout: builder.mutation<void, void>({
      query: () => ({ url: '/auth/logout/', method: 'POST' }),
    }),

    getMe: builder.query<MeResponse, void>({
      query: () => '/me/',
      providesTags: ['Me'],
    }),

    updateProfile: builder.mutation<
      { user: User },
      { nickname?: string; bio?: string; avatarColor?: string }
    >({
      query: body => ({ url: '/me/', method: 'PATCH', body }),
      invalidatesTags: ['Me'],
    }),

    changePassword: builder.mutation<
      { token: string },
      { oldPassword: string; newPassword: string }
    >({
      query: body => ({ url: '/me/password/', method: 'POST', body }),
    }),

    searchUsers: builder.query<SearchResponse, string>({
      query: q => ({ url: '/users/search/', params: { q } }),
      keepUnusedDataFor: 20,
    }),

    getContacts: builder.query<ContactsResponse, void>({
      query: () => '/contacts/',
      providesTags: ['Contacts'],
    }),

    addContact: builder.mutation<User, number>({
      query: userId => ({
        url: '/contacts/',
        method: 'POST',
        body: { userId },
      }),
      invalidatesTags: ['Contacts'],
    }),

    removeContact: builder.mutation<void, number>({
      query: userId => ({ url: `/contacts/${userId}/`, method: 'DELETE' }),
      invalidatesTags: ['Contacts', 'Chats'],
    }),

    getChats: builder.query<ChatsResponse, void>({
      query: () => '/chats/',
      providesTags: ['Chats'],
    }),

    openChat: builder.mutation<Chat, number>({
      query: userId => ({ url: '/chats/', method: 'POST', body: { userId } }),
      invalidatesTags: ['Chats'],
    }),

    getMessages: builder.query<
      MessagePage,
      { chatId: number; beforeId?: number; limit?: number }
    >({
      query: ({ chatId, beforeId, limit = 30 }) => ({
        url: `/chats/${chatId}/messages/`,
        params: { limit, ...(beforeId ? { beforeId } : {}) },
      }),
    }),

    chatSync: builder.query<
      ChatSyncResponse,
      { chatId: number; afterId: number }
    >({
      query: ({ chatId, afterId }) => ({
        url: `/chats/${chatId}/sync/`,
        params: { afterId },
      }),
    }),

    sendMessage: builder.mutation<ChatMessage, { chatId: number; text: string }>({
      query: ({ chatId, text }) => ({
        url: `/chats/${chatId}/messages/`,
        method: 'POST',
        body: { text },
      }),
      invalidatesTags: ['Chats'],
    }),

    deleteMessage: builder.mutation<void, number>({
      query: messageId => ({ url: `/messages/${messageId}/`, method: 'DELETE' }),
      invalidatesTags: ['Chats'],
    }),

    markRead: builder.mutation<{ marked: number }, number>({
      query: chatId => ({
        url: `/chats/${chatId}/read/`,
        method: 'POST',
        body: {},
      }),
      invalidatesTags: ['Chats'],
    }),

    sendTyping: builder.mutation<void, number>({
      query: chatId => ({
        url: `/chats/${chatId}/typing/`,
        method: 'POST',
        body: {},
      }),
    }),

    // -- group chats --------------------------------------------------------
    getGroups: builder.query<GroupsResponse, void>({
      query: () => '/groups/',
      providesTags: ['Groups'],
    }),

    createGroup: builder.mutation<
      GroupDetail,
      { title: string; memberIds: number[] }
    >({
      query: body => ({ url: '/groups/', method: 'POST', body }),
      invalidatesTags: ['Groups'],
    }),

    getGroup: builder.query<GroupDetail, number>({
      query: groupId => `/groups/${groupId}/`,
      providesTags: ['Groups'],
    }),

    renameGroup: builder.mutation<
      GroupDetail,
      { groupId: number; title: string }
    >({
      query: ({ groupId, title }) => ({
        url: `/groups/${groupId}/`,
        method: 'PATCH',
        body: { title },
      }),
      invalidatesTags: ['Groups'],
    }),

    dissolveGroup: builder.mutation<void, number>({
      query: groupId => ({ url: `/groups/${groupId}/`, method: 'DELETE' }),
      invalidatesTags: ['Groups'],
    }),

    leaveGroup: builder.mutation<void, number>({
      query: groupId => ({
        url: `/groups/${groupId}/leave/`,
        method: 'POST',
        body: {},
      }),
      invalidatesTags: ['Groups'],
    }),

    getGroupMessages: builder.query<
      GroupMessagePage,
      { groupId: number; beforeId?: number; limit?: number }
    >({
      query: ({ groupId, beforeId, limit = 30 }) => ({
        url: `/groups/${groupId}/messages/`,
        params: { limit, ...(beforeId ? { beforeId } : {}) },
      }),
    }),

    groupSync: builder.query<
      GroupSyncResponse,
      { groupId: number; afterId: number }
    >({
      query: ({ groupId, afterId }) => ({
        url: `/groups/${groupId}/sync/`,
        params: { afterId },
      }),
    }),

    sendGroupMessage: builder.mutation<
      GroupMessage,
      { groupId: number; text: string }
    >({
      query: ({ groupId, text }) => ({
        url: `/groups/${groupId}/messages/`,
        method: 'POST',
        body: { text },
      }),
      invalidatesTags: ['Groups'],
    }),

    markGroupRead: builder.mutation<{ marked: number }, number>({
      query: groupId => ({
        url: `/groups/${groupId}/read/`,
        method: 'POST',
        body: {},
      }),
      invalidatesTags: ['Groups'],
    }),
  }),
});

export const {
  useRegisterMutation,
  useLoginMutation,
  useLogoutMutation,
  useGetMeQuery,
  useUpdateProfileMutation,
  useChangePasswordMutation,
  useSearchUsersQuery,
  useGetContactsQuery,
  useAddContactMutation,
  useRemoveContactMutation,
  useGetChatsQuery,
  useOpenChatMutation,
  useGetMessagesQuery,
  useLazyGetMessagesQuery,
  useChatSyncQuery,
  useSendMessageMutation,
  useDeleteMessageMutation,
  useMarkReadMutation,
  useSendTypingMutation,
  useGetGroupsQuery,
  useCreateGroupMutation,
  useGetGroupQuery,
  useRenameGroupMutation,
  useDissolveGroupMutation,
  useLeaveGroupMutation,
  useGetGroupMessagesQuery,
  useLazyGetGroupMessagesQuery,
  useGroupSyncQuery,
  useSendGroupMessageMutation,
  useMarkGroupReadMutation,
} = api;
