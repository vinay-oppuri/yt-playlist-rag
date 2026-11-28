"use client";

import { Play, Search } from "lucide-react";
import { Badge, Button } from "@repo/ui";
import { getYoutubeThumbnailUrl } from "@/lib/format";
import type { IngestedVideo } from "@/modules/ingest/types";

interface DashboardVideoCardProps {
  video: IngestedVideo;
  onSelectVideoForStudio: (videoId: string, title: string, scope?: string) => void;
  onOpenExplorerWithQuery?: (query: string, videoId?: string) => void;
}

export function DashboardVideoCard({
  video,
  onSelectVideoForStudio,
  onOpenExplorerWithQuery,
}: DashboardVideoCardProps) {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs">
      <div className="relative aspect-video overflow-hidden bg-subtle">
        <img
          src={getYoutubeThumbnailUrl(video.video_id)}
          alt={video.title}
          className="h-full w-full object-cover"
          onError={(e) => {
            (e.target as HTMLElement).style.display = "none";
          }}
        />
        <div className="absolute right-2.5 bottom-2.5 left-2.5 flex items-center justify-between">
          <Badge variant="default">{video.chunks || 0} Chunks</Badge>
          <Badge variant="success">Indexed</Badge>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <h4
          className="line-clamp-2 min-h-[2.6em] text-[0.92rem] font-bold leading-snug text-foreground"
          title={video.title}
        >
          {video.title}
        </h4>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="font-mono">
            <span className="text-dim">ID:</span> {video.video_id}
          </span>
          <span className="text-dim">•</span>
          <span className="font-mono">Single Video</span>
        </div>

        <div className="mt-auto flex items-center gap-2 pt-1.5">
          <Button
            size="sm"
            className="flex-1 text-[0.8rem]"
            onClick={() => onSelectVideoForStudio(video.video_id, video.title, video.video_id)}
          >
            <Play size={12} fill="currentColor" />
            <span>Study Video</span>
          </Button>
          {onOpenExplorerWithQuery && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onOpenExplorerWithQuery("", video.video_id)}
              title="Search vector chunks for this video"
            >
              <Search size={13} strokeWidth={2} />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
