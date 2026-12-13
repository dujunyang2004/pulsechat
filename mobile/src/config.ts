/**
 * App-wide constants.
 *
 * The default API host is the Android emulator loopback (10.0.2.2). On a real
 * phone open "Настройки сервера" on the login screen and enter the machine's
 * LAN address, e.g. http://192.168.1.10:8000.
 */
export const DEFAULT_API_URL = 'http://10.0.2.2:8000';
export const API_PATH = '/api';

/** Chat screen polls the sync endpoint; the chat list polls less often. */
export const CHAT_POLL_MS = 2500;
export const LIST_POLL_MS = 5000;

/** Message page size for the initial load and "load earlier". */
export const PAGE_SIZE = 30;

/** A typing event is sent at most once per interval. */
export const TYPING_THROTTLE_MS = 2500;

export const SEARCH_DEBOUNCE_MS = 350;

/** Mirrors ONLINE_WINDOW_SECONDS on the backend. */
export const ONLINE_WINDOW_MS = 70_000;

export const APP_VERSION = '1.0.0';
