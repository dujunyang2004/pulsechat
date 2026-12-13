import { createSlice, PayloadAction } from '@reduxjs/toolkit';

import { AuthResponse, User } from '../types';

export type AuthState = {
  token: string | null;
  user: User | null;
  /** False until AsyncStorage has been read on cold start. */
  bootstrapped: boolean;
};

const initialState: AuthState = {
  token: null,
  user: null,
  bootstrapped: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    sessionStarted(state, action: PayloadAction<AuthResponse>) {
      state.token = action.payload.token;
      state.user = action.payload.user;
      state.bootstrapped = true;
    },
    userUpdated(state, action: PayloadAction<User>) {
      state.user = action.payload;
    },
    signedOut(state) {
      state.token = null;
      state.user = null;
      state.bootstrapped = true;
    },
    authHydrated(
      state,
      action: PayloadAction<{ token: string | null; user: User | null }>,
    ) {
      state.token = action.payload.token;
      state.user = action.payload.user;
      state.bootstrapped = true;
    },
  },
});

export const { sessionStarted, userUpdated, signedOut, authHydrated } =
  authSlice.actions;

export const selectToken = (state: { auth: AuthState }) => state.auth.token;
export const selectCurrentUser = (state: { auth: AuthState }) => state.auth.user;
export const selectBootstrapped = (state: { auth: AuthState }) =>
  state.auth.bootstrapped;

export default authSlice.reducer;
