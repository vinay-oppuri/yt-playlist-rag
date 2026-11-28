"use server";

import { extractApiError, serverApiFetch, type ServerActionResult } from "@/lib/server-api";
import type {
  IngestionJob,
  IngestionJobItem,
  IngestRequestPayload,
  IngestResponseData,
} from "../types";

export async function ingestYoutubeAction(
  payload: IngestRequestPayload,
  apiBaseUrl?: string,
): Promise<ServerActionResult<IngestResponseData>> {
  try {
    const response = await serverApiFetch(
      "/api/ingest",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
      apiBaseUrl,
    );

    if (!response.ok) {
      return {
        ok: false,
        error: await extractApiError(response, "Ingestion request failed"),
      };
    }

    const data = (await response.json()) as IngestResponseData;
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Could not reach FastAPI backend. Ensure the API server is running.",
    };
  }
}

export async function listIngestJobsAction(
  limit = 5,
  apiBaseUrl?: string,
): Promise<ServerActionResult<{ jobs: IngestionJob[]; isPaused: boolean }>> {
  try {
    const [jobsResponse, statusResponse] = await Promise.all([
      serverApiFetch(`/api/ingest/jobs?limit=${limit}`, {}, apiBaseUrl),
      serverApiFetch("/api/ingest/status", {}, apiBaseUrl),
    ]);

    if (!jobsResponse.ok || !statusResponse.ok) {
      return { ok: false, error: "Could not load ingestion queue." };
    }

    const [jobsData, statusData] = (await Promise.all([
      jobsResponse.json(),
      statusResponse.json(),
    ])) as [{ jobs?: IngestionJob[] }, { is_paused?: boolean }];

    return {
      ok: true,
      data: {
        jobs: Array.isArray(jobsData.jobs) ? jobsData.jobs : [],
        isPaused: Boolean(statusData.is_paused),
      },
    };
  } catch {
    return { ok: false, error: "Backend API is unreachable." };
  }
}

export async function controlIngestJobAction(
  action: "stop" | "resume",
  apiBaseUrl?: string,
): Promise<ServerActionResult<{ isPaused: boolean }>> {
  try {
    const response = await serverApiFetch(`/api/ingest/${action}`, { method: "POST" }, apiBaseUrl);
    if (!response.ok) {
      return { ok: false, error: `Request failed (${response.status})` };
    }
    const data = (await response.json()) as { status?: { is_paused?: boolean } };
    return { ok: true, data: { isPaused: Boolean(data.status?.is_paused) } };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Could not update ingestion job.",
    };
  }
}

export async function retryIngestVideoAction(
  jobId: string,
  videoId: string,
  apiBaseUrl?: string,
): Promise<ServerActionResult<IngestionJob>> {
  try {
    const response = await serverApiFetch(
      `/api/ingest/jobs/${encodeURIComponent(jobId)}/retry?video_id=${encodeURIComponent(videoId)}`,
      { method: "POST" },
      apiBaseUrl,
    );
    if (!response.ok) {
      return { ok: false, error: `Retry request failed (${response.status})` };
    }

    const data = (await response.json()) as {
      job: IngestionJob & { items?: IngestionJobItem[] };
    };
    const updatedJob: IngestionJob = {
      ...data.job,
      failed_items: (data.job.items || [])
        .filter((item) => item.status === "failed")
        .slice(0, 10),
    };
    return { ok: true, data: updatedJob };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Could not retry this video.",
    };
  }
}
