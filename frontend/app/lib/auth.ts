export type AuthUser = {
  id: string;
  name: string;
  email: string;
  loginType: string;
  joinedAt: string;
  picture?: string;
};

const TOKEN_KEY = "token";
const USER_KEY = "user";
const LATEST_RESULT_KEY = "latestResult";
const RESUME_HISTORY_KEY = "resumeHistory";
const CHAT_OPEN_KEY = "recruiterAssistantOpen";
const CHAT_MESSAGES_KEY = "recruiterAssistantMessages";

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function setAuthSession(token: string, user: AuthUser): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuthSession(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(LATEST_RESULT_KEY);
  localStorage.removeItem(RESUME_HISTORY_KEY);
  sessionStorage.removeItem(CHAT_OPEN_KEY);
  sessionStorage.removeItem(CHAT_MESSAGES_KEY);
}

export function isAuthenticated(): boolean {
  return Boolean(getAccessToken() && getStoredUser());
}
