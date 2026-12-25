import axios from 'axios';
import type { Store } from '@reduxjs/toolkit';
import { installApiSecurity } from './apiSecurity/apiSecurity';
import { isOtherDeviceSession, notifyOtherDeviceSession } from './sessionConflict';

const TOKEN_KEY = 'chit-token';
const USER_KEY = 'chit-user';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

/* Encrypted payloads (<ApiName>Token) and signed responses; must be registered before other interceptors. */
installApiSecurity(api);

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let interceptorsReady = false;

/*
 * This function is used to define the setupApiInterceptors type.
*/
export const setupApiInterceptors = (store: Store) => {
  if (interceptorsReady) return;
  interceptorsReady = true;

  api.interceptors.response.use(
    (response) => response,
    (error) => {
      const status = error?.response?.status;
      const requestUrl = String(error?.config?.url ?? '');
      const isLoginRequest =
        requestUrl.includes('/auth/login') || requestUrl.includes('/auth/biometric/login');
      const isLogoutRequest = requestUrl.includes('/auth/logout');

      if (status === 401 && !isLoginRequest) {
        if (!isLogoutRequest && isOtherDeviceSession(error)) {
          notifyOtherDeviceSession();
          return Promise.reject(error);
        }

        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        store.dispatch({ type: 'auth/clearSession' });

        if (window.location.pathname !== '/login') {
          window.location.assign('/login');
        }
      }

      return Promise.reject(error);
    }
  );
};

export default api;
