/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the auth slice for the store slices.
 */
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '../../lib/api';

const TOKEN_KEY = 'chit-token';
const USER_KEY = 'chit-user';

/*
 * This function is used to define the AuthUser type.
*/
export type AuthUser = {
  userId: number;
  userName: string;
  email?: string | null;
  fullName?: string | null;
  phoneNumber?: string | null;
  role: string;
};

/*
 * This function is used to define the AuthState type.
*/
type AuthState = {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  error: string | null;
};

/*
 * This function is used to define the readStoredUser type.
*/
const readStoredUser = (): AuthUser | null => {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
};

const initialState: AuthState = {
  token: localStorage.getItem(TOKEN_KEY),
  user: localStorage.getItem(TOKEN_KEY) ? readStoredUser() : null,
  loading: false,
  error: null,
};

export const login = createAsyncThunk(
  'auth/login',
  async (
    credentials: { username: string; password: string },
    { rejectWithValue }
  ) => {
    try {
      const { data } = await api.post('/auth/login', credentials);
      return data as {
        token: string;
        user: AuthUser;
        message?: string;
      };
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { error?: string } } })?.response?.data?.error ??
        'Login failed. Please try again.';
      return rejectWithValue(message);
    }
  }
);

export const logout = createAsyncThunk('auth/logout', async (_, { getState }) => {
  const state = getState() as { auth: AuthState };
  try {
    if (state.auth.token) {
      await api.post('/auth/logout');
    }
  } catch {
    // Clear local session even if API logout fails.
  }
});

/*
 * This function is used to define the clearAuthStorage type.
*/
const clearAuthStorage = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError(state) {
      state.error = null;
    },
    clearSession(state) {
      state.token = null;
      state.user = null;
      state.error = null;
      state.loading = false;
      clearAuthStorage();
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
        localStorage.setItem(TOKEN_KEY, action.payload.token);
        localStorage.setItem(USER_KEY, JSON.stringify(action.payload.user));
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = String(action.payload ?? 'Login failed.');
      })
      .addCase(logout.fulfilled, (state) => {
        state.token = null;
        state.user = null;
        state.error = null;
        clearAuthStorage();
      })
      .addCase(logout.rejected, (state) => {
        state.token = null;
        state.user = null;
        state.error = null;
        clearAuthStorage();
      });
  },
});

export const { clearError, clearSession } = authSlice.actions;
export default authSlice.reducer;
