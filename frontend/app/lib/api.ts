import {
  AuthUser,
  clearAuthSession,
  getAccessToken,
  getStoredUser,
  isJwtExpiredOrExpiring,
  setAuthSession,
} from "./auth";
import { getCurrentFirebaseIdToken, signOutFirebase } from "./firebase";

const DEFAULT_API_URL = "http://localhost:8000";

export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  return DEFAULT_API_URL;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

let activeRenewalPromise: Promise<string | null> | null = null;

async function forceSignOutAndRedirect(): Promise<never> {
  await signOutFirebase();
  clearAuthSession();
  const currentPath =
    typeof window !== "undefined"
      ? window.location.pathname.replace(/\/+$/, "") || "/"
      : "/";
  if (typeof window !== "undefined" && currentPath !== "/login") {
    window.location.replace("/login");
  }
  throw new ApiError("Session expired. Please sign in again.", 401);
}

/**
 * Renews the ResiLens application JWT using the active Firebase Google session.
 * Concurrent callers share a single renewal request.
 */
export async function renewGoogleJwtSession(): Promise<string | null> {
  const storedUser = getStoredUser();
  if (!storedUser || storedUser.loginType !== "Google") {
    return null;
  }

  if (activeRenewalPromise) {
    return activeRenewalPromise;
  }

  activeRenewalPromise = (async () => {
    try {
      const idToken = await getCurrentFirebaseIdToken(true);
      if (!idToken) {
        return null;
      }

      const response = await fetch(`${getApiBaseUrl()}/google-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });

      if (!response.ok) {
        return null;
      }

      const data = (await response.json()) as {
        access_token?: string;
        user?: AuthUser;
      };
      if (!data.access_token || !data.user) {
        return null;
      }

      setAuthSession(data.access_token, data.user);
      return data.access_token;
    } catch {
      return null;
    } finally {
      activeRenewalPromise = null;
    }
  })();

  return activeRenewalPromise;
}

async function resolveAuthToken(): Promise<string> {
  const token = getAccessToken();
  if (!token) {
    return forceSignOutAndRedirect();
  }

  // Proactively renew Google-authenticated JWTs before sending requests (including mutations)
  if (
    isJwtExpiredOrExpiring(token) &&
    getStoredUser()?.loginType === "Google"
  ) {
    const renewed = await renewGoogleJwtSession();
    if (renewed) {
      return renewed;
    }
    return forceSignOutAndRedirect();
  }

  return token;
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit & { auth?: boolean } = {}
): Promise<T> {
  const { auth = true, headers: customHeaders, ...rest } = options;
  const method = (rest.method || "GET").toUpperCase();
  const isSafeRetryable = method === "GET" || method === "HEAD";

  const executeRequest = async (bearerToken: string | null) => {
    const headers = new Headers(customHeaders);
    if (auth && bearerToken) {
      headers.set("Authorization", `Bearer ${bearerToken}`);
    }
    if (
      rest.body &&
      !(rest.body instanceof FormData) &&
      !headers.has("Content-Type")
    ) {
      headers.set("Content-Type", "application/json");
    }

    return fetch(`${getApiBaseUrl()}${path}`, {
      ...rest,
      headers,
    });
  };

  let token = auth ? await resolveAuthToken() : null;
  let response = await executeRequest(token);

  if (response.status === 401 && auth) {
    if (getStoredUser()?.loginType === "Google") {
      const renewed = await renewGoogleJwtSession();
      if (renewed && isSafeRetryable) {
        token = renewed;
        response = await executeRequest(token);
      } else if (renewed && !isSafeRetryable) {
        throw new ApiError(
          "Your session was refreshed. Please try your action again.",
          401
        );
      }
    }

    if (response.status === 401) {
      return forceSignOutAndRedirect();
    }
  }

  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const data = isJson ? await response.json() : null;

  if (!response.ok) {
    const detail =
      (data && (data.detail || data.error || data.message)) ||
      `Request failed (${response.status})`;
    throw new ApiError(String(detail), response.status);
  }

  return data as T;
}

export async function fetchProtectedBlob(path: string): Promise<Blob> {
  let token = await resolveAuthToken();

  let response = await fetch(`${getApiBaseUrl()}${path}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (response.status === 401 && getStoredUser()?.loginType === "Google") {
    const renewed = await renewGoogleJwtSession();
    if (renewed) {
      token = renewed;
      response = await fetch(`${getApiBaseUrl()}${path}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    }
  }

  if (response.status === 401) {
    return forceSignOutAndRedirect();
  }

  if (!response.ok) {
    let message = `Failed to load file (${response.status})`;
    try {
      const data = await response.json();
      if (data?.detail) message = String(data.detail);
    } catch {
      // ignore non-json error body
    }
    throw new ApiError(message, response.status);
  }

  return response.blob();
}

export async function downloadProtectedPdf(
  path: string,
  fallbackFilename: string
): Promise<void> {
  let token = await resolveAuthToken();

  let response = await fetch(`${getApiBaseUrl()}${path}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (response.status === 401 && getStoredUser()?.loginType === "Google") {
    const renewed = await renewGoogleJwtSession();
    if (renewed) {
      token = renewed;
      response = await fetch(`${getApiBaseUrl()}${path}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    }
  }

  if (response.status === 401) {
    return forceSignOutAndRedirect();
  }

  if (!response.ok) {
    let message = `Failed to download PDF report (${response.status})`;
    try {
      const data = await response.json();
      if (data?.detail) message = String(data.detail);
    } catch {
      // ignore non-json error body
    }
    throw new ApiError(message, response.status);
  }

  const disposition = response.headers.get("Content-Disposition") || "";
  const match = disposition.match(/filename="?([^";]+)"?/i);
  const filename = match?.[1] || fallbackFilename;

  const blob = await response.blob();
  const blobUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);
  }
}
