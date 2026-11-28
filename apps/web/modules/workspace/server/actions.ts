"use server";

import { getServerApiBaseUrl, serverApiFetch } from "@/lib/server-api";
import type { IngestedVideo } from "@/modules/ingest/types";

interface BackendVideoRecord {
  video_id: string;
  title: string;
  chunks_count?: number;
  is_transcribed?: boolean;
  status?: IngestedVideo["status"];
  playlist_id?: string;
  playlist_title?: string;
  playlist_index?: number;
  summary?: string;
  topics?: string[];
}

export async function listWorkspaceVideosAction(apiBaseUrl?: string): Promise<IngestedVideo[]> {
  try {
    const response = await serverApiFetch("/api/videos", {}, apiBaseUrl);
    if (!response.ok) return [];

    const data = (await response.json()) as { videos?: BackendVideoRecord[] };
    if (!Array.isArray(data.videos)) return [];

    return data.videos.map((v) => ({
      video_id: v.video_id,
      title: v.title,
      chunks: v.chunks_count || 0,
      status: v.is_transcribed ? "success" : v.status || "registered",
      playlist_id: v.playlist_id,
      playlist_title: v.playlist_title,
      playlist_index: v.playlist_index,
      summary: v.summary,
      topics: v.topics || [],
    }));
  } catch {
    return [];
  }
}

export async function getWorkspaceBootstrapAction(apiBaseUrl?: string): Promise<{
  apiStatus: "online" | "offline";
  videos: IngestedVideo[];
}> {
  const baseUrl = getServerApiBaseUrl(apiBaseUrl);
  try {
    const healthRes = await fetch(`${baseUrl}/api/health`, { cache: "no-store" });
    if (!healthRes.ok) {
      return { apiStatus: "offline", videos: [] };
    }
    const videos = await listWorkspaceVideosAction(baseUrl);
    return { apiStatus: "online", videos };
  } catch {
    return { apiStatus: "offline", videos: [] };
  }
}
