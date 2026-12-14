/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the api security for the services api security.
 */
import CryptoJS from 'crypto-js';
import type { AxiosError, AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { API_REGISTRY } from './apiRegistry.generated';

/*
  Every API call is sent as  { "<ApiName>Token": "<hex>" }  (payload encrypted with that API's key)
  and answered as            { "statusCode": "01", "response": "<JWT HS512>" }.
  The interceptors below do this transparently, so services keep working with the plain payload/response.
*/

type Entry = {
  method: string;
  tokenName: string;
  key: string;
  segments: string[];
};

const ENTRIES: Entry[] = API_REGISTRY.map(([method, pattern, tokenName, , key]) => ({
  method,
  tokenName,
  key,
  segments: pattern.split('/').filter(Boolean),
}));

const SECURED = Symbol.for('chit.apiSecurity.entry');

/*
 * This function is used to define the SecuredConfig type.
*/
type SecuredConfig = InternalAxiosRequestConfig & { [SECURED]?: Entry };

/*
 * This function is used to define the matchEntry type.
*/
const matchEntry = (method: string, pathname: string): Entry | null => {
  const parts = pathname.split('/').filter(Boolean);
  let best: Entry | null = null;
  let bestScore = -1;
  for (const entry of ENTRIES) {
    if (entry.method !== method || entry.segments.length !== parts.length) continue;
    let score = 0;
    let ok = true;
    for (let i = 0; i < parts.length; i += 1) {
      const pattern = entry.segments[i];
      if (pattern.startsWith(':')) continue;
      if (pattern.toLowerCase() !== parts[i].toLowerCase()) {
        ok = false;
        break;
      }
      score += 1;
    }
    if (ok && score > bestScore) {
      best = entry;
      bestScore = score;
    }
  }
  return best;
};

/** AES-256-CBC, random IV in front, hex encoded. */
const encrypt = (keyHex: string, payload: unknown): string => {
  const iv = CryptoJS.lib.WordArray.random(16);
  const encrypted = CryptoJS.AES.encrypt(CryptoJS.enc.Utf8.parse(JSON.stringify(payload ?? {})), CryptoJS.enc.Hex.parse(keyHex), {
    iv,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  });
  return iv.toString(CryptoJS.enc.Hex) + encrypted.ciphertext.toString(CryptoJS.enc.Hex);
};

/*
 * This function is used to define the base64Url type.
*/
const base64Url = (wordArray: CryptoJS.lib.WordArray) =>
  CryptoJS.enc.Base64.stringify(wordArray).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

/** Verify the HS512 signature and return the JWT payload. */
const openResponse = (keyHex: string, jwt: string): Record<string, unknown> => {
  const [header, body, signature] = jwt.split('.');
  if (!header || !body || !signature) throw new Error('Malformed response token');
  const expected = base64Url(CryptoJS.HmacSHA512(`${header}.${body}`, keyHex));
  if (expected !== signature) throw new Error('Response signature mismatch');
  const base64 = body.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  return JSON.parse(CryptoJS.enc.Base64.parse(padded).toString(CryptoJS.enc.Utf8)) as Record<string, unknown>;
};

/*
 * This function is used to define the pathOf type.
*/
const pathOf = (config: InternalAxiosRequestConfig) => {
  const base = String(config.baseURL ?? '');
  const basePath = /^https?:\/\//i.test(base) ? new URL(base).pathname : base;
  const [urlPath, query = ''] = String(config.url ?? '').split('?');
  const full = /^https?:\/\//i.test(urlPath) ? new URL(urlPath).pathname : `${basePath}/${urlPath}`;
  return { pathname: full.replace(/\/+/g, '/'), query };
};

/*
 * This function is used to define the stringifyParams type.
*/
const stringifyParams = (params: Record<string, unknown>) => {
  const out: Record<string, unknown> = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    out[key] = Array.isArray(value) ? value.map(String) : typeof value === 'object' ? JSON.stringify(value) : String(value);
  });
  return out;
};

/*
 * This function is used to define the isBinaryBody type.
*/
const isBinaryBody = (data: unknown) =>
  typeof FormData !== 'undefined' && data instanceof FormData
    ? true
    : typeof Blob !== 'undefined' && data instanceof Blob
      ? true
      : typeof ArrayBuffer !== 'undefined' && data instanceof ArrayBuffer;

/*
 * This function is used to define the secureRequest type.
*/
const secureRequest = (config: InternalAxiosRequestConfig): InternalAxiosRequestConfig => {
  const method = String(config.method ?? 'get').toUpperCase();
  const { pathname, query } = pathOf(config);
  const entry = matchEntry(method, pathname);
  if (!entry) return config; // login / logout / refresh / health stay plain

  (config as SecuredConfig)[SECURED] = entry;

  if (method === 'GET') {
    const merged: Record<string, unknown> = {};
    new URLSearchParams(query).forEach((value, key) => {
      merged[key] = value;
    });
    Object.assign(merged, (config.params ?? {}) as Record<string, unknown>);
    config.url = String(config.url ?? '').split('?')[0];
    config.params = { [entry.tokenName]: encrypt(entry.key, stringifyParams(merged)) };
    return config;
  }

  if (isBinaryBody(config.data)) return config; // multipart uploads are sent as they are

  let payload: unknown = config.data ?? {};
  if (typeof payload === 'string') {
    try {
      payload = JSON.parse(payload);
    } catch {
      payload = {};
    }
  }
  config.data = { [entry.tokenName]: encrypt(entry.key, payload) };
  config.headers.set('Content-Type', 'application/json');
  return config;
};

const toPlainResponse = <T extends { data?: unknown; config?: InternalAxiosRequestConfig }>(response: T): T => {
  const entry = response.config ? (response.config as SecuredConfig)[SECURED] : undefined;
  const body = response.data as { statusCode?: unknown; response?: unknown } | null;
  if (!entry || !body || typeof body !== 'object' || typeof body.response !== 'string') return response;

  const payload = openResponse(entry.key, body.response);
  const statusCode = String(payload.statusCode ?? body.statusCode ?? '');
  // Same shape the screens already understand: { status, message, data }
  response.data = {
    status: Number(payload.status ?? (statusCode === '01' ? 101 : Number(statusCode) || 103)),
    statusCode,
    message: payload.message ?? '',
    data: payload.data ?? null,
  };
  return response;
};

/*
 * This function is used to define the installApiSecurity type.
*/
export const installApiSecurity = (client: AxiosInstance) => {
  client.interceptors.request.use(secureRequest);
  client.interceptors.response.use(
    (response: AxiosResponse) => toPlainResponse(response),
    (error: AxiosError) => {
      if (error.response) {
        try {
          toPlainResponse(error.response);
        } catch {
          /* keep the original error */
        }
      }
      return Promise.reject(error);
    }
  );
};
