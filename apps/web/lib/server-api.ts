import { auth } from "@repo/auth/server";
import { headers } from "next/headers";
import { API_BASE_URL } from "./env";

export type ServerActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export function getServerApiBaseUrl(override?: string): string {
  return (override?.trim() || process.env.API_URL?.trim() || API_BASE_URL).replace(/\/$/, "");
}

export async function getServerAuthToken(): Promise<string | null> {
  try {
    const reqHeaders = await headers();
    const result = await auth.api.getToken({ headers: reqHeaders });
    return result?.token ?? null;
  } catch {
    return null;
  }
}

export async function serverApiFetch(
  path: string,
  init: RequestInit = {},
  apiBaseUrl?: string,
): Promise<Response> {
  const baseUrl = getServerApiBaseUrl(apiBaseUrl);
  const targetUrl = path.startsWith("http") ? path : `${baseUrl}${path}`;
  const reqHeaders = new Headers(init.headers);
  const token = await getServerAuthToken();
  if (token) {
    reqHeaders.set("Authorization", `Bearer ${token}`);
  }

  return fetch(targetUrl, {
    ...init,
    headers: reqHeaders,
    cache: "no-store",
  });
}

export async function extractApiError(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: string; error?: string };
    return body.detail || body.error || `${fallback} (${response.status})`;
  } catch {
    return `${fallback} (${response.status})`;
  }
}
