"use client";

import { ListVideo } from "lucide-react";
import { getYoutubeThumbnailUrl } from "@/lib/format";
import type { IngestedVideo } from "@/modules/ingest/types";

interface StudioPlaylistQueueProps {
  videos: IngestedVideo[];
  activeVideoId: string;
  onSelectVideo: (videoId: string, title: string) => void;
}

export function StudioPlaylistQueue({
  videos,
  activeVideoId,
  onSelectVideo,
}: StudioPlaylistQueueProps) {
  if (videos.length === 0) return null;

  return (
    <details className="rounded-2xl border border-border bg-card p-4 shadow-xs">
      <summary className="mb-3 flex cursor-pointer list-none items-center justify-between border-b border-border pb-2">
        <div className="flex items-center gap-2 text-foreground">
          <ListVideo size={16} strokeWidth={1.85} />
          <span className="text-[0.85rem] font-bold">Playlist queue ({videos.length})</span>
        </div>
        <span className="text-[0.72rem] text-dim">Click to switch active player video</span>
      </summary>

      <div className="flex max-h-[300px] flex-col gap-1.5 overflow-y-auto">
        {videos.map((vid) => {
          const isSelected = vid.video_id === activeVideoId;
          return (
            <button
              key={vid.video_id}
              type="button"
              className={`flex items-center gap-3 rounded-lg border px-3 py-2 text-left transition ${
                isSelected
                  ? "border-accent-border bg-accent-soft"
                  : "border-transparent bg-subtle hover:border-border"
              }`}
              onClick={() => onSelectVideo(vid.video_id, vid.title)}
            >
              <img
                src={getYoutubeThumbnailUrl(vid.video_id, "mqdefault")}
                alt=""
                className="aspect-video w-28 shrink-0 rounded-md bg-subtle object-cover"
              />
              <div className="flex flex-col gap-0.5 overflow-hidden">
                <span className="truncate text-[0.8rem] font-semibold text-foreground">
                  {vid.title}
                </span>
                <span className="font-mono text-[0.7rem] text-dim">
                  {isSelected ? "Now playing" : "Play next"} · {vid.chunks || 0} chunks
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </details>
  );
}
