import { createSlice, PayloadAction } from '@reduxjs/toolkit';

import { DEFAULT_API_URL } from '../config';
import { ThemeMode } from '../types';

export type SettingsState = {
  apiUrl: string;
  themeMode: ThemeMode;
};

const initialState: SettingsState = {
  apiUrl: DEFAULT_API_URL,
  themeMode: 'system',
};

const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    apiUrlChanged(state, action: PayloadAction<string>) {
      state.apiUrl = action.payload;
    },
    themeModeChanged(state, action: PayloadAction<ThemeMode>) {
      state.themeMode = action.payload;
    },
    settingsHydrated(
      state,
      action: PayloadAction<{ apiUrl: string | null; themeMode: ThemeMode | null }>,
    ) {
      if (action.payload.apiUrl) {
        state.apiUrl = action.payload.apiUrl;
      }
      if (action.payload.themeMode) {
        state.themeMode = action.payload.themeMode;
      }
    },
  },
});

export const { apiUrlChanged, themeModeChanged, settingsHydrated } =
  settingsSlice.actions;

export const selectApiUrl = (state: { settings: SettingsState }) =>
  state.settings.apiUrl;
export const selectThemeMode = (state: { settings: SettingsState }) =>
  state.settings.themeMode;

export default settingsSlice.reducer;
