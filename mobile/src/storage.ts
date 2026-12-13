import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  token: '@pulsechat/token',
  user: '@pulsechat/user',
  apiUrl: '@pulsechat/apiUrl',
  themeMode: '@pulsechat/themeMode',
} as const;

const safeGet = async (key: string): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem(key);
  } catch {
    return null;
  }
};

const safeSet = async (key: string, value: string): Promise<void> => {
  try {
    await AsyncStorage.setItem(key, value);
  } catch {
    // Storage failures must never break the UI.
  }
};

const safeRemove = async (key: string): Promise<void> => {
  try {
    await AsyncStorage.removeItem(key);
  } catch {
    // ignore
  }
};

export const storage = {
  getToken: () => safeGet(KEYS.token),
  setToken: (token: string) => safeSet(KEYS.token, token),
  clearToken: () => safeRemove(KEYS.token),

  getUser: () => safeGet(KEYS.user),
  setUser: (user: unknown) => safeSet(KEYS.user, JSON.stringify(user)),
  clearUser: () => safeRemove(KEYS.user),

  getApiUrl: () => safeGet(KEYS.apiUrl),
  setApiUrl: (url: string) => safeSet(KEYS.apiUrl, url),

  getThemeMode: () => safeGet(KEYS.themeMode),
  setThemeMode: (mode: string) => safeSet(KEYS.themeMode, mode),

  clearSession: async () => {
    await Promise.all([safeRemove(KEYS.token), safeRemove(KEYS.user)]);
  },
};
