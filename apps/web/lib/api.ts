"use client";

import { authClient } from "@repo/auth/client";
import { API_BASE_URL } from "./env";

let cachedToken: string | null = null;
let cachedTokenExpMs = 0;
let inflightTokenPromise: Promise<string | null> | null = null;

function decodeJwtExpMs(token: string): number {
  try {
    const parts = token.split(".");
    if (parts.length < 2 || !parts[1]) return 0;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const payload = JSON.parse(atob(padded)) as { exp?: number };
    return typeof payload.exp === "number" ? payload.exp * 1000 : 0;
  } catch {
    return 0;
  }
}

export function clearCachedApiToken(): void {
  cachedToken = null;
  cachedTokenExpMs = 0;
}

export async function getApiToken(forceRefresh = false): Promise<string | null> {
  const now = Date.now();
  if (!forceRefresh && cachedToken && cachedTokenExpMs - now > 60_000) {
    return cachedToken;
  }
  if (!forceRefresh && inflightTokenPromise) {
    return inflightTokenPromise;
  }

  inflightTokenPromise = (async () => {
    try {
      const { data, error } = await authClient.token();
      if (error || !data?.token) {
        clearCachedApiToken();
        return null;
      }
      cachedToken = data.token;
      cachedTokenExpMs = decodeJwtExpMs(data.token) || Date.now() + 10 * 60_000;
      return cachedToken;
    } catch {
      clearCachedApiToken();
      return null;
    } finally {
      inflightTokenPromise = null;
    }
  })();

  return inflightTokenPromise;
}

/**
 * Call the Python FastAPI backend with a cached Better Auth JWT.
 * Automatically retries once with a refreshed token if FastAPI returns 401.
 */
export async function apiFetch(
  path: string,
  init: RequestInit = {},
  baseUrl: string = API_BASE_URL,
): Promise<Response> {
  const targetUrl = path.startsWith("http") ? path : `${baseUrl.replace(/\/$/, "")}${path}`;

  const runWithToken = async (token: string | null) => {
    const headers = new Headers(init.headers);
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    return fetch(targetUrl, {
      ...init,
      headers,
    });
  };

  let token = await getApiToken(false);
  let response = await runWithToken(token);
  if (response.status === 401) {
    clearCachedApiToken();
    token = await getApiToken(true);
    if (token) {
      response = await runWithToken(token);
    }
  }
  return response;
}
