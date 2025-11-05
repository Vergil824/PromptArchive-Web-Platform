import { QueryClient } from '@tanstack/react-query';
import type { AxiosInstance } from 'axios';
import axios, { AxiosError } from 'axios';
import { clearTokens, getAccessToken, getDisplayName, getUsername, setTokens } from './auth';
import { appConfig } from './config';

// Global query client instance for cache invalidation
let globalQueryClient: QueryClient | null = null;

export function setGlobalQueryClient(queryClient: QueryClient) {
  globalQueryClient = queryClient;
}

function createApiClient(): AxiosInstance {
  const instance = axios.create({
    baseURL: appConfig.apiBaseUrl,
    withCredentials: true, // Enable credentials to send httpOnly cookies
  });

  // This is a request interceptor that adds the access token to the request headers
  // Replace with the following everytime we make a request:
  // axios.get('/api/user', {
  //    headers: { Authorization: `Bearer ${Access token}` }
  // });
  instance.interceptors.request.use((config) => {
    const token = getAccessToken(); 
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  // This part is for refreshing the access token when it expires
  let isRefreshing = false; // This is a flag to prevent multiple refresh requests

  // A queue that stores the resolve and reject functions for all original requests that received a 401 Unauthorized error during access token refresh. 
  // These functions are called to process all requests in the queue when a new access token is obtained successfully or unsuccessfully.
  let pendingQueue: Array<{
    resolve: (value: string | null) => void;
    reject: (reason?: unknown) => void;
  }> = [];

  // This is an asynchronous function that sends a POST request to the backend to refresh the access token.
  // The refresh token is automatically sent via httpOnly cookie
  async function refreshAccessToken(): Promise<string | null> {
    if (isRefreshing) {
      return new Promise((resolve, reject) => pendingQueue.push({ resolve, reject })) as Promise<string | null>;
    }

    isRefreshing = true;
    try {
      // Send refresh request - refresh token will be sent automatically via httpOnly cookie
      const res = await axios.post(
        `${appConfig.apiBaseUrl}/auth/session/refresh`,
        {}, // Empty body - refresh token is in cookie
        { withCredentials: true } // Include cookies in request
      );
      const newAccess = res.data?.access;
      if (newAccess) {
        setTokens({ access: newAccess, username: getUsername() ?? undefined, display_name: getDisplayName() ?? undefined });
      }
      // Resolve all requests in the queue with the new access token
      pendingQueue.forEach((p) => p.resolve(newAccess ?? null));
      pendingQueue = [];
      return newAccess ?? null;
    } catch (err) {
      pendingQueue.forEach((p) => p.reject(err));
      pendingQueue = [];
      clearTokens();
      // Clear React Query cache when refresh token fails to prevent stale user data
      if (globalQueryClient) {
        globalQueryClient.clear();
      }
      return null;
    } finally {
      isRefreshing = false;
    }
  }

  // This is a response interceptor that handles the 401 Unauthorized error.
  instance.interceptors.response.use(
    (resp) => resp, // If the response is successful, return the response
    async (error: AxiosError) => { // Handle the 401 Unauthorized error
      if (error.response?.status === 401) {
        const original = error.config as any; // Get the orignial request config that causes the 401

        // Prevent infinite retry loops by checking if we've already tried to refresh
        if (original._retry) {
          // Already retried once, don't retry again to prevent infinite loop
          throw error;
        }

        // Mark this request as retried
        original._retry = true;

        const newAccess = await refreshAccessToken(); // Try to refresh the access token
        if (newAccess && original) {
          original.headers = original.headers || {};
          (original.headers as Record<string, string>).Authorization = `Bearer ${newAccess}`;
          return instance.request(original); // Use the new access token to make the original request again
        }
      }
      throw error;
    }
  );

  // Attach refresh method to instance for external direct use (e.g., RequireAuth)
  (instance as AxiosInstance & { refreshAccessToken?: () => Promise<string | null> }).refreshAccessToken = refreshAccessToken;
  return instance;
}

export const api = createApiClient() as AxiosInstance & { refreshAccessToken?: () => Promise<string | null> };

// Provide a named export for direct refresh usage when needed
export async function refreshAccessToken(): Promise<string | null> {
  if (typeof api.refreshAccessToken === 'function') {
    return api.refreshAccessToken();
  }
  return null;
}


