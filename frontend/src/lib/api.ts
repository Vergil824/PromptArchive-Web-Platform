import axios, { AxiosError } from 'axios';
import type { AxiosInstance } from 'axios';
import { appConfig } from './config';
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from './auth';

function createApiClient(): AxiosInstance {
  const instance = axios.create({
    baseURL: appConfig.apiBaseUrl,
    withCredentials: false,
  });

  instance.interceptors.request.use((config) => {
    const token = getAccessToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  let isRefreshing = false;
  let pendingQueue: Array<{
    resolve: (value: string | null) => void;
    reject: (reason?: unknown) => void;
  }> = [];

  async function refreshAccessToken(): Promise<string | null> {
    if (isRefreshing) {
      return new Promise((resolve, reject) => pendingQueue.push({ resolve, reject })) as Promise<string | null>;
    }

    isRefreshing = true;
    try {
      const refresh = getRefreshToken();
      if (!refresh) return null;
      const res = await axios.post(
        `${appConfig.apiBaseUrl}/auth/refresh`,
        { refresh },
        { withCredentials: false }
      );
      const newAccess = res.data?.access;
      if (newAccess) setTokens({ access: newAccess, refresh });
      pendingQueue.forEach((p) => p.resolve(newAccess ?? null));
      pendingQueue = [];
      return newAccess ?? null;
    } catch (err) {
      pendingQueue.forEach((p) => p.reject(err));
      pendingQueue = [];
      clearTokens();
      return null;
    } finally {
      isRefreshing = false;
    }
  }

  instance.interceptors.response.use(
    (resp) => resp,
    async (error: AxiosError) => {
      if (error.response?.status === 401) {
        const original = error.config!;
        const newAccess = await refreshAccessToken();
        if (newAccess && original) {
          original.headers = original.headers || {};
          (original.headers as Record<string, string>).Authorization = `Bearer ${newAccess}`;
          return instance.request(original);
        }
      }
      throw error;
    }
  );

  return instance;
}

export const api = createApiClient();


