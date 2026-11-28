"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronRight, Link2, ListVideo } from "lucide-react";
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Switch,
} from "@repo/ui";
import { apiFetch } from "@/lib/api";
import { API_BASE_URL } from "@/lib/env";
import { IngestedVideo } from "@/modules/ingest/server/actions/types";

interface IngestModalProps {
  isOpen: boolean;
  onClose: () => void;
  apiBaseUrl?: string;
  onIngestSuccess: (videos: IngestedVideo[]) => void;
}

const PRESETS = [
  {
    title: "HackerRank Product (Hinglish/Hindi)",
    url: "https://www.youtube.com/watch?v=A9Q0DrxgLrk",
    desc: "Tests multi-language caption priority (hi-orig)",
  },
  {
    title: "Rick Astley - Never Gonna Give You Up",
    url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    desc: "Verified English lyric transcripts",
  },
  {
    title: "Justin Bieber - Confident ft. Chance",
    url: "https://www.youtube.com/watch?v=47YClVMlthI",
    desc: "Music video subtitles test",
  },
];

export const IngestModal: React.FC<IngestModalProps> = ({
  isOpen,
  onClose,
  apiBaseUrl = API_BASE_URL,
  onIngestSuccess,
}) => {
  const [url, setUrl] = useState("");
  const [targetWords, setTargetWords] = useState(180);
  const [overlapWords, setOverlapWords] = useState(35);
  const [collectionName, setCollectionName] = useState("yt_transcripts");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [ingestMode, setIngestMode] = useState<"video" | "playlist" | null>(null);
  const [deepIngest, setDeepIngest] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const hasVideoParam = url.includes("v=");
  const hasPlaylistParam = url.includes("list=");
  const needsScopeChoice = hasVideoParam && hasPlaylistParam;
  const effectivePlaylistMode =
    hasPlaylistParam && (ingestMode === "playlist" || !hasVideoParam);

  const handleIngest = async (targetUrl?: string) => {
    const finalUrl = (targetUrl || url).trim();
    if (!finalUrl) return;

    let ingestUrl = finalUrl;
    if (!targetUrl && needsScopeChoice && !ingestMode) {
      setResult({
        type: "error",
        text: "Choose whether to ingest this video only or the entire playlist.",
      });
      return;
    }
    if (!targetUrl && ingestMode === "video" && finalUrl.includes("list=")) {
      try {
        const parsed = new URL(finalUrl);
        parsed.searchParams.delete("list");
        ingestUrl = parsed.toString();
      } catch {
        ingestUrl = finalUrl.replace(/([?&])list=[^&]+&?/, "$1").replace(/[?&]$/, "");
      }
    }

    setIsLoading(true);
    setResult(null);

    const isPlaylistMode =
      ingestUrl.includes("list=") &&
      (ingestMode === "playlist" || !ingestUrl.includes("v="));

    try {
      const response = await apiFetch(
        "/api/ingest",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            url: ingestUrl,
            collection_name: collectionName,
            target_words: targetWords,
            overlap_words: overlapWords,
            force_playlist: isPlaylistMode && ingestUrl.includes("list="),
            deep_ingest: isPlaylistMode ? deepIngest : false,
          }),
        },
        apiBaseUrl,
      );

      if (!response.ok) {
        const err = (await response.json().catch(() => ({
          detail: "Ingestion request failed",
        }))) as { detail?: string };
        throw new Error(err.detail || `Server error (${response.status})`);
      }

      const data = (await response.json()) as {
        background_ingestion?: boolean;
        message?: string;
        queued_background_videos?: number;
        ingestion_job_id?: string;
        videos_indexed?: number;
        videos_total?: number;
        total_chunks_stored?: number;
        details?: IngestedVideo[];
      };

      const isQueuedPlaylist = Boolean(data.background_ingestion);
      setResult({
        type: "success",
        text: isQueuedPlaylist
          ? `${data.message || `Queued ${data.queued_background_videos ?? 0} playlist videos for durable indexing.`} Job ${data.ingestion_job_id?.slice(0, 8) || "queued"} will resume automatically if the API restarts.`
          : `Successfully indexed ${data.videos_indexed ?? 0} of ${data.videos_total ?? 0} video(s) • ${data.total_chunks_stored ?? 0} vector chunks stored.`,
      });

      if (Array.isArray(data.details)) {
        onIngestSuccess(data.details);
      }
    } catch (err) {
      setResult({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Could not reach FastAPI backend. Ensure the API server is running.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent style={{ maxWidth: 560 }}>
        <DialogHeader>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: "rgba(239, 68, 68, 0.12)",
                border: "1px solid rgba(239, 68, 68, 0.25)",
                color: "var(--accent-yt)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"
                  fill="var(--accent-yt)"
                />
                <polygon points="10 15 15 12 10 9" fill="#ffffff" />
              </svg>
            </div>
            <div>
              <DialogTitle>Ingest YouTube Content</DialogTitle>
              <DialogDescription>
                Fetch transcripts, segment timestamps, and index into Qdrant.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginTop: "1rem" }}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleIngest();
            }}
            style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}
          >
            <Label htmlFor="ingest-url-input">YouTube Video or Playlist URL</Label>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <div style={{ position: "relative", flex: 1 }}>
                <Input
                  id="ingest-url-input"
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=... or playlist?list=..."
                  value={url}
                  onChange={(e) => {
                    setUrl(e.target.value);
                    setIngestMode(null);
                  }}
                  disabled={isLoading}
                  required
                />
              </div>
              <Button type="submit" disabled={isLoading || !url.trim()}>
                {isLoading ? "Indexing..." : "Index"}
              </Button>
            </div>
          </form>

          {needsScopeChoice && (
            <div
              style={{
                padding: "0.8rem",
                borderRadius: 10,
                background: "var(--accent-soft)",
                border: "1px solid var(--accent-border)",
                display: "flex",
                flexDirection: "column",
                gap: "0.55rem",
              }}
            >
              <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--accent-text)" }}>
                This URL includes both a video and a playlist:
              </span>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                <Button
                  type="button"
                  size="sm"
                  variant={ingestMode === "video" ? "default" : "outline"}
                  onClick={() => setIngestMode("video")}
                >
                  Single Video Only
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={ingestMode === "playlist" ? "default" : "outline"}
                  onClick={() => setIngestMode("playlist")}
                >
                  Entire Playlist
                </Button>
              </div>
            </div>
          )}

          {effectivePlaylistMode && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.75rem",
                padding: "0.75rem 0.9rem",
                borderRadius: 10,
                background: "var(--surface-subtle)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <div>
                <div style={{ fontSize: "0.83rem", fontWeight: 600, color: "var(--text-main)" }}>
                  Deep Background Indexing
                </div>
                <div style={{ fontSize: "0.74rem", color: "var(--text-dim)" }}>
                  Queue every lecture in the background instead of registering titles with JIT.
                </div>
              </div>
              <Switch
                checked={deepIngest}
                onCheckedChange={setDeepIngest}
                aria-label="Enable deep background playlist indexing"
              />
            </div>
          )}

          <div>
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
                fontSize: "0.78rem",
                fontWeight: 600,
                color: "var(--accent-text)",
              }}
            >
              {showAdvanced ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              Chunking &amp; Vector Parameters
            </button>

            {showAdvanced && (
              <div
                style={{
                  marginTop: "0.6rem",
                  display: "grid",
                  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                  gap: "0.65rem",
                  padding: "0.8rem",
                  borderRadius: 10,
                  background: "var(--surface-subtle)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                  <Label htmlFor="ingest-target-words" style={{ fontSize: "0.72rem" }}>
                    Target Words
                  </Label>
                  <Input
                    id="ingest-target-words"
                    type="number"
                    min={50}
                    max={1000}
                    value={targetWords}
                    onChange={(e) => setTargetWords(Number(e.target.value) || 180)}
                  />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                  <Label htmlFor="ingest-overlap-words" style={{ fontSize: "0.72rem" }}>
                    Overlap Words
                  </Label>
                  <Input
                    id="ingest-overlap-words"
                    type="number"
                    min={0}
                    max={200}
                    value={overlapWords}
                    onChange={(e) => setOverlapWords(Number(e.target.value) || 35)}
                  />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                  <Label htmlFor="ingest-collection" style={{ fontSize: "0.72rem" }}>
                    Collection
                  </Label>
                  <Input
                    id="ingest-collection"
                    type="text"
                    value={collectionName}
                    onChange={(e) => setCollectionName(e.target.value)}
                  />
                </div>
              </div>
            )}
          </div>

          {result && (
            <div
              role="status"
              style={{
                padding: "0.75rem 0.9rem",
                borderRadius: 10,
                fontSize: "0.82rem",
                lineHeight: 1.45,
                background: result.type === "success" ? "var(--success-bg)" : "var(--danger-bg)",
                border:
                  result.type === "success"
                    ? "1px solid var(--success-border)"
                    : "1px solid var(--danger-border)",
                color: result.type === "success" ? "var(--success-text)" : "var(--danger-text)",
              }}
            >
              {result.text}
            </div>
          )}

          <div
            style={{
              padding: "0.85rem",
              borderRadius: 10,
              background: "var(--surface-subtle)",
              border: "1px solid var(--border-subtle)",
              display: "flex",
              flexDirection: "column",
              gap: "0.55rem",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  color: "var(--text-muted)",
                }}
              >
                <ListVideo size={13} /> Verified Quick Presets
              </span>
              <Badge variant="secondary" style={{ fontSize: "0.66rem" }}>
                1-click test
              </Badge>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
              {PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setUrl(preset.url);
                    setIngestMode(null);
                    void handleIngest(preset.url);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "0.75rem",
                    padding: "0.6rem 0.75rem",
                    borderRadius: 8,
                    background: "var(--bg-card)",
                    border: "1px solid var(--border-subtle)",
                    textAlign: "left",
                    transition: "border-color 0.15s ease",
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--text-main)" }}>
                      {preset.title}
                    </div>
                    <div style={{ fontSize: "0.72rem", color: "var(--text-dim)" }}>
                      {preset.desc}
                    </div>
                  </div>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.25rem",
                      fontSize: "0.74rem",
                      fontWeight: 600,
                      color: "var(--accent-text)",
                      flexShrink: 0,
                    }}
                  >
                    <Link2 size={12} /> Load
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
