"use server";

import { getServerApiBaseUrl } from "@/lib/server-api";
import type { HealthData } from "../types";

export async function getSystemHealthAction(apiBaseUrl?: string): Promise<HealthData> {
  const baseUrl = getServerApiBaseUrl(apiBaseUrl);
  try {
    const response = await fetch(`${baseUrl}/api/health`, { cache: "no-store" });
    return (await response.json()) as HealthData;
  } catch {
    return {
      status: "offline",
      error: `Failed to connect to ${baseUrl}/api/health`,
    };
  }
}
