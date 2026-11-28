"use client";

import React from "react";
import { API_BASE_URL } from "@/lib/env";
import { ChatPanel } from "@/modules/chat/ui/components/chat-panel";
import type { IngestedVideo } from "@/modules/ingest/types";
import { EmptyStudioStage } from "@/modules/stageshow/EmptyStudioStage";
import { StudioPlaylistQueue } from "../components/studio-playlist-queue";
import { YouTubePlayer, type YouTubePlayerRef } from "../components/youtube-player";

interface StudioViewProps {
  playerRef: React.RefObject<YouTubePlayerRef | null>;
  activeVideoId: string;
  activeVideoTitle: string;
  playlistVideos: IngestedVideo[];
  onSelectVideo: (videoId: string, title: string) => void;
  onSeek: (videoId: string, startSec: number, videoTitle: string) => void;
  apiBaseUrl?: string;
  initialChatScope?: string;
  defaultTopK?: number;
  defaultMinScore?: number;
  defaultEnableJit?: boolean;
}

export const StudioView: React.FC<StudioViewProps> = ({
  playerRef,
  activeVideoId,
  activeVideoTitle,
  playlistVideos,
  onSelectVideo,
  onSeek,
  apiBaseUrl = API_BASE_URL,
  initialChatScope,
  defaultTopK,
  defaultMinScore,
  defaultEnableJit,
}) => {
  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
      <div className="flex flex-col gap-5">
        <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
          {activeVideoId ? (
            <YouTubePlayer
              ref={playerRef}
              initialVideoId={activeVideoId}
              videoTitle={activeVideoTitle}
            />
          ) : (
            <div className="flex flex-col gap-3">
              <EmptyStudioStage />
              <div className="flex flex-col gap-1 px-1">
                <p className="text-[0.95rem] font-bold text-foreground">No video selected yet</p>
                <p className="text-[0.82rem] text-muted-foreground">
                  Use &ldquo;Ingest&rdquo; in the top bar to add a YouTube video or playlist to your library.
                </p>
              </div>
            </div>
          )}
        </div>

        <StudioPlaylistQueue
          videos={playlistVideos}
          activeVideoId={activeVideoId}
          onSelectVideo={onSelectVideo}
        />
      </div>

      <div className="h-[640px] min-h-[520px] lg:sticky lg:top-[74px] lg:h-[calc(100vh-110px)] lg:min-h-[600px]">
        <ChatPanel
          apiBaseUrl={apiBaseUrl}
          onSeek={onSeek}
          onSelectVideo={onSelectVideo}
          activeVideoId={activeVideoId}
          playlistVideos={playlistVideos}
          initialScope={initialChatScope}
          defaultTopK={defaultTopK}
          defaultMinScore={defaultMinScore}
          defaultEnableJit={defaultEnableJit}
        />
      </div>
    </div>
  );
};
