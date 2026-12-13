import {
  configureStore,
  createListenerMiddleware,
  TypedStartListening,
} from '@reduxjs/toolkit';
import { TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux';

import { api } from '../api/api';
import { storage } from '../storage';
import authReducer, { sessionStarted, signedOut } from './authSlice';
import settingsReducer, { apiUrlChanged, themeModeChanged } from './settingsSlice';

const listener = createListenerMiddleware();

export const store = configureStore({
  reducer: {
    auth: authReducer,
    settings: settingsReducer,
    [api.reducerPath]: api.reducer,
  },
  middleware: getDefaultMiddleware =>
    getDefaultMiddleware({
      serializableCheck: false,
      immutableCheck: false,
    })
      .prepend(listener.middleware)
      .concat(api.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
type AppStartListening = TypedStartListening<RootState, AppDispatch>;

const startAppListening = listener.startListening as unknown as AppStartListening;

// --- persistence side effects ---------------------------------------------
startAppListening({
  actionCreator: sessionStarted,
  effect: async (action, listenerApi) => {
    const state = listenerApi.getState();
    await storage.setToken(action.payload.token);
    await storage.setUser(action.payload.user);
    if (state.settings.apiUrl) {
      await storage.setApiUrl(state.settings.apiUrl);
    }
  },
});

startAppListening({
  actionCreator: signedOut,
  effect: async (_action, listenerApi) => {
    await storage.clearSession();
    // Never leak the previous account's cached chats into the next session.
    listenerApi.dispatch(api.util.resetApiState());
  },
});

startAppListening({
  actionCreator: apiUrlChanged,
  effect: async action => {
    await storage.setApiUrl(action.payload);
  },
});

startAppListening({
  actionCreator: themeModeChanged,
  effect: async action => {
    await storage.setThemeMode(action.payload);
  },
});

export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
