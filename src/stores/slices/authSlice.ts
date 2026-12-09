import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api from '../../services/apiClient';
import { getApiMessage, unwrapApiData } from '../../services/apiEnvelope';

const TOKEN_KEY = 'chit-token';
const REFRESH_KEY = 'chit-refresh-token';
const USER_KEY = 'chit-user';

export type AuthUser = {
  userId: number;
  userName: string;
  email?: string | null;
  fullName?: string | null;
  phoneNumber?: string | null;
  role: string;
  branchId?: number | null;
  employeeCode?: string | null;
  employeePhoto?: string | null;
};

type AuthState = {
  user: AuthUser | null;
  token: string | null;
  refreshToken: string | null;
  loading: boolean;
  error: string | null;
};

type LoginPayload = {
  token: string;
  refreshToken?: string;
  expiresAt?: string;
  user: AuthUser;
  message?: string;
};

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
  refreshToken: localStorage.getItem(REFRESH_KEY),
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
      return unwrapApiData<LoginPayload>(data);
    } catch (error: unknown) {
      return rejectWithValue(getApiMessage(error, 'Login failed. Please try again.'));
    }
  }
);

export const logout = createAsyncThunk('auth/logout', async (_, { getState }) => {
  const state = getState() as { auth: AuthState };
  try {
    if (state.auth.token) {
      await api.post('/auth/logout', {
        refreshToken: state.auth.refreshToken,
      });
    }
  } catch {
    // Clear local session even if API logout fails.
  }
});

const clearAuthStorage = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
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
      state.refreshToken = null;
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
        state.refreshToken = action.payload.refreshToken ?? null;
        state.user = action.payload.user;
        localStorage.setItem(TOKEN_KEY, action.payload.token);
        if (action.payload.refreshToken) {
          localStorage.setItem(REFRESH_KEY, action.payload.refreshToken);
        }
        localStorage.setItem(USER_KEY, JSON.stringify(action.payload.user));
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = String(action.payload ?? 'Login failed.');
      })
      .addCase(logout.fulfilled, (state) => {
        state.token = null;
        state.refreshToken = null;
        state.user = null;
        state.error = null;
        clearAuthStorage();
      })
      .addCase(logout.rejected, (state) => {
        state.token = null;
        state.refreshToken = null;
        state.user = null;
        state.error = null;
        clearAuthStorage();
      });
  },
});

export const { clearError, clearSession } = authSlice.actions;
export default authSlice.reducer;
