"use client";

import { useEffect } from "react";
import { API_BASE_URL } from "@/lib/env";
import { useWorkspace } from "@/modules/workspace/ui/context/workspace-context";
import { StudioView } from "./studio-view";

interface StudioPageViewProps {
  initialVideoId?: string;
  initialTime?: string;
  initialScope?: string;
}

export function StudioPageView({
  initialVideoId,
  initialTime,
  initialScope,
}: StudioPageViewProps) {
  const {
    playerRef,
    activeVideoId,
    activeVideoTitle,
    playlistVideos,
    studioChatScope,
    studySettings,
    handleSelectVideo,
    handleSeek,
    consumePendingSeek,
  } = useWorkspace();

  const resolvedVideoId = initialVideoId || activeVideoId;
  const matchedVideo = playlistVideos.find((video) => video.video_id === resolvedVideoId);
  const resolvedTitle = matchedVideo?.title || activeVideoTitle;
  const resolvedScope = initialScope || (initialVideoId ? initialVideoId : studioChatScope);
  const parsedTime = initialTime !== undefined ? Number(initialTime) : undefined;
  const initialStartSec = parsedTime !== undefined && Number.isFinite(parsedTime) ? parsedTime : undefined;

  useEffect(() => {
    const pending = consumePendingSeek();
    const targetVideoId = initialVideoId || pending?.videoId;
    const targetStartSec = initialStartSec ?? pending?.startSec;
    if (!targetVideoId || targetStartSec === undefined || Number.isNaN(targetStartSec)) {
      return;
    }
    const timer = window.setTimeout(() => {
      playerRef.current?.loadVideo(targetVideoId, targetStartSec);
    }, 100);
    return () => window.clearTimeout(timer);
  }, [consumePendingSeek, initialStartSec, initialVideoId, playerRef]);

  return (
    <StudioView
      playerRef={playerRef}
      activeVideoId={resolvedVideoId}
      activeVideoTitle={resolvedTitle}
      playlistVideos={playlistVideos}
      initialChatScope={resolvedScope}
      onSelectVideo={handleSelectVideo}
      onSeek={handleSeek}
      apiBaseUrl={API_BASE_URL}
      defaultTopK={studySettings.defaultTopK}
      defaultMinScore={studySettings.defaultMinScore}
      defaultEnableJit={studySettings.defaultEnableJit}
    />
  );
}

export default StudioPageView;
