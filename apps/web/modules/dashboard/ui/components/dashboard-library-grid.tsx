"use client";

import { Plus } from "lucide-react";
import { Button } from "@repo/ui";
import type { IngestedVideo } from "@/modules/ingest/types";
import { EmptyLibraryStage } from "@/modules/stageshow/EmptyLibraryStage";
import { DashboardPlaylistCard } from "./dashboard-playlist-card";
import { DashboardVideoCard } from "./dashboard-video-card";

interface DashboardLibraryGridProps {
  videos: IngestedVideo[];
  filterQuery: string;
  onClearFilter: () => void;
  onOpenIngestModal: () => void;
  onSelectVideoForStudio: (videoId: string, title: string, scope?: string) => void;
  onOpenExplorerWithQuery?: (query: string, videoId?: string) => void;
}

export function DashboardLibraryGrid({
  videos,
  filterQuery,
  onClearFilter,
  onOpenIngestModal,
  onSelectVideoForStudio,
  onOpenExplorerWithQuery,
}: DashboardLibraryGridProps) {
  if (videos.length === 0) {
    if (filterQuery) {
      return (
        <div className="rounded-xl border border-border bg-card p-10 text-center shadow-xs">
          <p className="text-muted-foreground">
            No indexed videos found matching &ldquo;{filterQuery}&rdquo;.
          </p>
          <Button variant="outline" size="sm" onClick={onClearFilter} className="mt-3">
            Clear filter
          </Button>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center gap-4.5 rounded-xl border border-border bg-card p-10 text-center shadow-xs">
        <div className="w-full max-w-[680px]">
          <EmptyLibraryStage />
        </div>
        <div>
          <p className="text-[0.95rem] font-semibold text-foreground">
            Your lecture library is empty
          </p>
          <p className="mt-1 text-[0.84rem] text-muted-foreground">
            Ingest a YouTube video or course playlist to start asking timestamp-grounded questions.
          </p>
        </div>
        <Button onClick={onOpenIngestModal}>
          <Plus size={15} />
          <span>Ingest First Playlist</span>
        </Button>
      </div>
    );
  }

  const playlists: Record<string, { id: string; title: string; videos: IngestedVideo[] }> = {};
  const standaloneVideos: IngestedVideo[] = [];

  for (const video of videos) {
    if (video.playlist_id && video.playlist_id !== "standalone") {
      const playlistId = video.playlist_id;
      const playlistTitle = video.playlist_title || `Playlist ${video.playlist_id}`;
      if (!playlists[playlistId]) {
        playlists[playlistId] = { id: playlistId, title: playlistTitle, videos: [] };
      }
      playlists[playlistId].videos.push(video);
    } else {
      standaloneVideos.push(video);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      {Object.values(playlists).map((group) => (
        <DashboardPlaylistCard
          key={group.id}
          title={group.title}
          videos={group.videos}
          onSelectVideoForStudio={onSelectVideoForStudio}
          onOpenExplorerWithQuery={onOpenExplorerWithQuery}
        />
      ))}

      {standaloneVideos.length > 0 && (
        <div className="mt-2 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[0.82rem] font-bold uppercase tracking-wider text-foreground">
              Individual Videos ({standaloneVideos.length})
            </span>
            <span className="text-xs text-dim">
              Standalone videos not part of any playlist
            </span>
          </div>

          <div className="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-5">
            {standaloneVideos.map((video) => (
              <DashboardVideoCard
                key={video.video_id}
                video={video}
                onSelectVideoForStudio={onSelectVideoForStudio}
                onOpenExplorerWithQuery={onOpenExplorerWithQuery}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
