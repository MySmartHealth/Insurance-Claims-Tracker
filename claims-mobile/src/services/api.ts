import axios, { AxiosError, AxiosRequestConfig } from 'axios';
import * as SecureStore from 'expo-secure-store';

// Smart CRM member API. The host selects the tenant (InsureCorrect / Way2Wealth);
// never reuse tokens across hosts. See "Smart CRM Mobile App API Integration".
export const API_HOST = 'https://insurecorrect.smart-crm.in';

const TOKEN_KEY = 'w2w.access_token';
const REFRESH_KEY = 'w2w.refresh_token';

let accessToken: string | null = null;
let refreshToken: string | null = null;

// Tokens live in Android Keystore / iOS Keychain backed storage (§13).
export const session = {
  get token() {
    return accessToken;
  },
  get refresh() {
    return refreshToken;
  },
  async load() {
    try {
      [accessToken, refreshToken] = await Promise.all([SecureStore.getItemAsync(TOKEN_KEY), SecureStore.getItemAsync(REFRESH_KEY)]);
    } catch {
      accessToken = refreshToken = null;
    }
    return !!accessToken;
  },
  async save(token: string, refresh?: string | null) {
    accessToken = token;
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    if (refresh) {
      refreshToken = refresh;
      await SecureStore.setItemAsync(REFRESH_KEY, refresh);
    }
  },
  async clear() {
    accessToken = null;
    refreshToken = null;
    await Promise.all([SecureStore.deleteItemAsync(TOKEN_KEY), SecureStore.deleteItemAsync(REFRESH_KEY)]).catch(() => {});
  },
};

export const api = axios.create({ baseURL: API_HOST, timeout: 20000, headers: { Accept: 'application/json' } });

// Routes that must not carry the member Bearer token
const PUBLIC_ROUTES = ['/auth/login/', '/auth/logout/', '/auth/token/refresh/', '/auth/password-reset/', '/auth/employee/', '/mobile/config/', '/member/corporates/', '/member/enrollment/'];

api.interceptors.request.use((config) => {
  const url = config.url || '';
  // Never send the member token to another host (documents can carry absolute URLs).
  const ours = !/^https?:\/\//i.test(url) || url.startsWith(API_HOST + '/');
  if (accessToken && ours && !PUBLIC_ROUTES.some((r) => url.includes(r))) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// Single refresh queue (§3.4, §13): on the first 401, refresh once, store both
// rotated tokens (refresh tokens are blacklisted after use), replay once.
let refreshing: Promise<string | null> | null = null;

const refreshAccessToken = async (): Promise<string | null> => {
  if (!refreshToken) return null;
  try {
    const { data } = await axios.post(`${API_HOST}/api/v2/mobile/auth/token/refresh/`, { refresh: refreshToken }, { headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, timeout: 20000 });
    const next = (data?.access || data?.token) as string | undefined;
    if (!next) return null;
    await session.save(next, data?.refresh || data?.refresh_token || null);
    return next;
  } catch {
    return null;
  }
};

let onSessionExpired: (() => void) | null = null;
export const setSessionExpiredHandler = (fn: (() => void) | null) => {
  onSessionExpired = fn;
};

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as (AxiosRequestConfig & { _retried?: boolean }) | undefined;
    const url = original?.url || '';
    if (error.response?.status === 401 && original && !original._retried && refreshToken && !PUBLIC_ROUTES.some((r) => url.includes(r))) {
      original._retried = true;
      refreshing = refreshing ?? refreshAccessToken();
      const token = await refreshing;
      refreshing = null;
      if (token) {
        original.headers = { ...(original.headers as object), Authorization: `Bearer ${token}` };
        return api.request(original);
      }
      await session.clear();
      onSessionExpired?.();
    }
    return Promise.reject(error);
  }
);

// Error contract (§9): read detail / error / code / DRF field errors.
export const apiErrorMessage = (error: any, fallback = 'Something went wrong. Please try again.'): string => {
  const status = error?.response?.status;
  const data = error?.response?.data;
  if (!error?.response) {
    if (error?.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.';
    if (error?.message === 'Network Error') return 'No internet connection. Please check your network.';
    return error?.message || fallback;
  }
  if (status === 429) return 'Too many attempts. Please wait a few minutes and try again.';
  if (status === 403 && !data?.detail && !data?.error) return 'This account belongs to a different organisation.';
  if (status === 424) return 'The insurer / TPA service is not responding right now. Please try again later or contact support.';
  if (!data || typeof data !== 'object') return typeof data === 'string' && data.length < 200 ? data : fallback;
  if (data.detail) return String(data.detail);
  if (data.error) return typeof data.error === 'object' ? String(data.error.message || fallback) : String(data.error);
  if (data.message && status >= 400) return String(data.message);
  if (Array.isArray(data.non_field_errors)) return data.non_field_errors.join(' ');
  const parts = Object.entries(data)
    .filter(([k]) => !['code', 'success'].includes(k))
    .flatMap(([k, v]) => (Array.isArray(v) ? v : [v]).filter((m) => typeof m === 'string').map((m) => `${k.replace(/_/g, ' ')}: ${m}`));
  return parts.length ? parts.join(' | ') : fallback;
};
