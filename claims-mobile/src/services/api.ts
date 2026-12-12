import axios, { AxiosError, AxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// InsureCorrect / Smart CRM member API. Change the host here for staging or a
// white-labelled tenant.
export const API_HOST = 'https://insurecorrect.smart-crm.in';

const TOKEN_KEY = 'w2w.access_token';
const REFRESH_KEY = 'w2w.refresh_token';

let accessToken: string | null = null;
let refreshToken: string | null = null;

export const session = {
  get token() {
    return accessToken;
  },
  async load() {
    const [a, r] = await Promise.all([AsyncStorage.getItem(TOKEN_KEY), AsyncStorage.getItem(REFRESH_KEY)]);
    accessToken = a;
    refreshToken = r;
    return !!a;
  },
  async save(token: string, refresh: string) {
    accessToken = token;
    refreshToken = refresh;
    await AsyncStorage.multiSet([
      [TOKEN_KEY, token],
      [REFRESH_KEY, refresh],
    ]);
  },
  async clear() {
    accessToken = null;
    refreshToken = null;
    await AsyncStorage.multiRemove([TOKEN_KEY, REFRESH_KEY]);
  },
};

export const api = axios.create({ baseURL: API_HOST, timeout: 20000 });

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// Refresh the access token once on 401, then retry the original request.
let refreshing: Promise<string | null> | null = null;

const refreshAccessToken = async (): Promise<string | null> => {
  if (!refreshToken) return null;
  try {
    const { data } = await axios.post(`${API_HOST}/api/v2/auth/token/refresh/`, { refresh: refreshToken });
    const next = data?.access as string | undefined;
    if (!next) return null;
    accessToken = next;
    await AsyncStorage.setItem(TOKEN_KEY, next);
    return next;
  } catch {
    return null;
  }
};

export let onSessionExpired: (() => void) | null = null;
export const setSessionExpiredHandler = (fn: (() => void) | null) => {
  onSessionExpired = fn;
};

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as (AxiosRequestConfig & { _retried?: boolean }) | undefined;
    if (error.response?.status === 401 && original && !original._retried && refreshToken) {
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

// Turns DRF-style error bodies into one readable sentence.
export const apiErrorMessage = (error: any, fallback = 'Something went wrong. Please try again.'): string => {
  const data = error?.response?.data;
  if (!data) {
    if (error?.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.';
    if (error?.message === 'Network Error') return 'No internet connection. Please check your network.';
    return fallback;
  }
  if (typeof data === 'string') return data.slice(0, 200);
  if (data.detail) return String(data.detail);
  if (data.error) return String(data.error);
  if (Array.isArray(data.non_field_errors)) return data.non_field_errors.join(' ');
  const parts = Object.entries(data).flatMap(([k, v]) => (Array.isArray(v) ? v : [v]).map((m) => `${k}: ${m}`));
  return parts.length ? parts.join(' | ') : fallback;
};
