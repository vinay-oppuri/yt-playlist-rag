"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import {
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
import { API_BASE_URL } from "@/lib/env";
import { ingestYoutubeAction } from "../../server/actions";
import type { IngestedVideo } from "../../types";
import { IngestAdvancedFields } from "./ingest-advanced-fields";
import { IngestPresetsList } from "./ingest-presets-list";

interface IngestModalProps {
  isOpen: boolean;
  onClose: () => void;
  apiBaseUrl?: string;
  onIngestSuccess: (videos: IngestedVideo[]) => void;
}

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

    const response = await ingestYoutubeAction(
      {
        url: ingestUrl,
        collection_name: collectionName,
        target_words: targetWords,
        overlap_words: overlapWords,
        force_playlist: isPlaylistMode && ingestUrl.includes("list="),
        deep_ingest: isPlaylistMode ? deepIngest : false,
      },
      apiBaseUrl,
    );

    if (!response.ok) {
      setResult({ type: "error", text: response.error });
      setIsLoading(false);
      return;
    }

    const data = response.data;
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
    setIsLoading(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[560px]">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-red-500/25 bg-red-500/12 text-yt">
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

        <div className="mt-4 flex flex-col gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleIngest();
            }}
            className="flex flex-col gap-2.5"
          >
            <Label htmlFor="ingest-url-input">YouTube Video or Playlist URL</Label>
            <div className="flex gap-2">
              <div className="relative flex-1">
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
            <div className="flex flex-col gap-2 rounded-[10px] border border-accent-border bg-accent-soft p-3">
              <span className="text-[0.8rem] font-semibold text-accent-text">
                This URL includes both a video and a playlist:
              </span>
              <div className="flex flex-wrap gap-2">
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
            <div className="flex items-center justify-between gap-3 rounded-[10px] border border-border bg-subtle px-3.5 py-3">
              <div>
                <div className="text-[0.83rem] font-semibold text-foreground">
                  Deep Background Indexing
                </div>
                <div className="text-[0.74rem] text-dim">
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
              className="inline-flex items-center gap-1.5 text-[0.78rem] font-semibold text-accent-text"
            >
              {showAdvanced ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              Chunking &amp; Vector Parameters
            </button>

            {showAdvanced && (
              <IngestAdvancedFields
                targetWords={targetWords}
                overlapWords={overlapWords}
                collectionName={collectionName}
                onChangeTargetWords={setTargetWords}
                onChangeOverlapWords={setOverlapWords}
                onChangeCollectionName={setCollectionName}
              />
            )}
          </div>

          {result && (
            <div
              role="status"
              className={`rounded-[10px] border px-3.5 py-3 text-[0.82rem] leading-snug ${
                result.type === "success"
                  ? "border-success-border bg-success-bg text-success"
                  : "border-danger-border bg-danger-bg text-danger"
              }`}
            >
              {result.text}
            </div>
          )}

          <IngestPresetsList
            disabled={isLoading}
            onSelectPreset={(presetUrl) => {
              setUrl(presetUrl);
              setIngestMode(null);
              void handleIngest(presetUrl);
            }}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
};
