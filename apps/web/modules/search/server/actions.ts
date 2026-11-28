"use server";

import { extractApiError, serverApiFetch, type ServerActionResult } from "@/lib/server-api";
import type { SearchResultHit, SearchTranscriptsPayload } from "../types";

export async function searchTranscriptsAction(
  payload: SearchTranscriptsPayload,
  apiBaseUrl?: string,
): Promise<ServerActionResult<SearchResultHit[]>> {
  try {
    const response = await serverApiFetch(
      "/api/search",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collection_name: "yt_transcripts",
          ...payload,
        }),
      },
      apiBaseUrl,
    );

    if (!response.ok) {
      return {
        ok: false,
        error: await extractApiError(response, "Search request failed"),
      };
    }

    const data = (await response.json()) as { results?: SearchResultHit[] };
    return { ok: true, data: data.results || [] };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to search vector store.",
    };
  }
}
