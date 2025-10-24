export type AuthTokens = {
  access: string;
  username?: string;
  display_name?: string;
};

// Store access token in memory (not localStorage for security)
let accessToken: string | null = null;

// Store username and display name in localStorage (not sensitive data)
const USERNAME_KEY = 'pa_username';
const DISPLAY_NAME_KEY = 'pa_display_name';

export function getAccessToken(): string | null {
  return accessToken;
}

export function getUsername(): string | null {
  return localStorage.getItem(USERNAME_KEY);
}

export function getDisplayName(): string | null {
  return localStorage.getItem(DISPLAY_NAME_KEY);
}

export function setDisplayName(name: string): void {
  localStorage.setItem(DISPLAY_NAME_KEY, name);
}

export function getDisplayNameOrUsername(): string | null {
  const displayName = getDisplayName();
  const username = getUsername();
  return displayName || username;
}

export function setTokens(tokens: AuthTokens): void {
  // Store access token in memory
  if (tokens.access) {
    accessToken = tokens.access;
  }
  // Store username and display name in localStorage
  if (tokens.username) {
    localStorage.setItem(USERNAME_KEY, tokens.username);
  } else {
    localStorage.removeItem(USERNAME_KEY);
  }
  if (tokens.display_name) {
    localStorage.setItem(DISPLAY_NAME_KEY, tokens.display_name);
  } else {
    localStorage.removeItem(DISPLAY_NAME_KEY);
  }
  // Note: refresh token is now stored in httpOnly cookie by backend
}

export function clearTokens(): void {
  // Clear access token from memory
  accessToken = null;
  // Clear username and display name from localStorage
  localStorage.removeItem(USERNAME_KEY);
  localStorage.removeItem(DISPLAY_NAME_KEY);
  // Note: refresh token cookie will be cleared by backend on logout
}
