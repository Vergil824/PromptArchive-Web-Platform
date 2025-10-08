export type AuthTokens = {
  access: string;
  refresh?: string;
  username?: string; // Add username to AuthTokens type
};

const ACCESS_KEY = 'pa_access_token';
const REFRESH_KEY = 'pa_refresh_token';
const USERNAME_KEY = 'pa_username'; // Key for storing username

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_KEY);
}

export function getUsername(): string | null {
  return localStorage.getItem(USERNAME_KEY);
}

export function setTokens(tokens: AuthTokens): void {
  if (tokens.access) localStorage.setItem(ACCESS_KEY, tokens.access);
  if (tokens.refresh) localStorage.setItem(REFRESH_KEY, tokens.refresh);
  if (tokens.username) localStorage.setItem(USERNAME_KEY, tokens.username); // Store username
}

export function clearTokens(): void {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(USERNAME_KEY); // Clear username as well
}
