"use client";

import { ListVideo, MessageSquareText, Play, Search } from "lucide-react";
import { Badge, Button } from "@repo/ui";
import { getYoutubeThumbnailUrl } from "@/lib/format";
import type { IngestedVideo } from "@/modules/ingest/types";

interface DashboardPlaylistCardProps {
  title: string;
  videos: IngestedVideo[];
  onSelectVideoForStudio: (videoId: string, title: string, scope?: string) => void;
  onOpenExplorerWithQuery?: (query: string, videoId?: string) => void;
}

export function DashboardPlaylistCard({
  title,
  videos,
  onSelectVideoForStudio,
  onOpenExplorerWithQuery,
}: DashboardPlaylistCardProps) {
  const firstVid = videos[0];
  if (!firstVid) return null;

  const totalPlaylistChunks = videos.reduce((sum, v) => sum + (v.chunks || 0), 0);
  const playlistThumb = getYoutubeThumbnailUrl(firstVid.video_id);

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-6 border-b border-border bg-[var(--surface-banner)] p-6">
        <div className="flex min-w-[280px] flex-1 items-center gap-5">
          <div className="relative h-[90px] w-[160px] shrink-0 overflow-hidden rounded-lg bg-slate-900 shadow-lg">
            <img
              src={playlistThumb}
              alt={title}
              className="h-full w-full object-cover"
              onError={(e) => {
                (e.target as HTMLElement).style.display = "none";
              }}
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-gradient-to-t from-black/85 to-black/30 text-white">
              <ListVideo size={18} strokeWidth={2} />
              <span className="text-[0.7rem] font-extrabold tracking-wider">
                {videos.length} VIDEOS
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <Badge variant="default">YouTube Playlist</Badge>
              <Badge variant="success">{totalPlaylistChunks} Total Chunks</Badge>
            </div>
            <h3 className="text-xl font-extrabold leading-snug text-foreground">{title}</h3>
            <p className="max-w-[580px] text-[0.82rem] leading-relaxed text-muted-foreground">
              Ask questions about this entire playlist at once, or select any specific lecture below to focus queries on that single video.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            onClick={() => onSelectVideoForStudio(firstVid.video_id, firstVid.title, "all")}
            className="px-5 py-3 text-[0.88rem] font-bold shadow-md"
            title="Open studio with Chat scope set to entire playlist"
          >
            <MessageSquareText size={15} strokeWidth={2} />
            <span>Chat About Entire Playlist</span>
          </Button>

          {onOpenExplorerWithQuery && (
            <Button
              variant="outline"
              onClick={() => onOpenExplorerWithQuery("", "")}
              className="px-4 py-3 text-[0.88rem] font-semibold"
              title="Search chunks across all lectures in playlist"
            >
              <Search size={14} strokeWidth={2} />
              <span>Search Transcripts</span>
            </Button>
          )}
        </div>
      </div>

      <details className="flex flex-col gap-3.5 px-6 py-5">
        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2">
          <span className="text-[0.82rem] font-bold uppercase tracking-wider text-foreground">
            Lectures in this Playlist ({videos.length})
          </span>
          <span className="text-xs text-dim">
            Select any lecture to study individually &amp; ask video-specific questions
          </span>
        </summary>

        <div className="mt-3.5 grid max-h-[440px] grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3.5 overflow-y-auto pr-1.5">
          {videos.map((vid, idx) => (
            <div
              key={vid.video_id}
              className="flex cursor-pointer flex-col overflow-hidden rounded-xl border border-border bg-surface transition-colors hover:border-border-hover"
              onClick={() => onSelectVideoForStudio(vid.video_id, vid.title, vid.video_id)}
            >
              <div className="relative aspect-video overflow-hidden bg-subtle">
                <img
                  src={getYoutubeThumbnailUrl(vid.video_id)}
                  alt={vid.title}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = "none";
                  }}
                />
                <div className="absolute top-2 left-2 rounded bg-black/75 px-1.5 py-0.5 text-[0.7rem] font-bold text-white">
                  #{idx + 1}
                </div>
                <div className="absolute right-2 bottom-2 rounded bg-emerald-500/85 px-1.5 py-0.5 text-[0.68rem] font-semibold text-white">
                  {vid.chunks || 0} Chunks
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-2 p-3">
                <h5
                  className="line-clamp-2 min-h-[2.4em] text-[0.84rem] font-semibold leading-snug text-foreground"
                  title={vid.title}
                >
                  {vid.title}
                </h5>
                <div className="mt-auto flex items-center justify-between pt-1.5">
                  <span className="font-mono text-[0.7rem] text-dim">ID: {vid.video_id}</span>
                  <Button
                    size="sm"
                    className="h-auto px-2 py-1 text-[0.72rem]"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectVideoForStudio(vid.video_id, vid.title, vid.video_id);
                    }}
                    title="Study this video & ask targeted questions"
                  >
                    <Play size={11} fill="currentColor" />
                    <span>Study Video</span>
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
