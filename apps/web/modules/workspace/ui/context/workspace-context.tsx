"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@repo/auth/client";
import { clearCachedApiToken } from "@/lib/api";
import { StudySettings, useStudySettings } from "@/lib/settings";
import type { IngestedVideo } from "@/modules/ingest/types";
import type { YouTubePlayerRef } from "@/modules/studio/ui/components/youtube-player";
import {
  getWorkspaceBootstrapAction,
  listWorkspaceVideosAction,
} from "../../server/actions";

export interface WorkspaceUser {
  id: string;
  name?: string | null;
  email: string;
}

interface WorkspaceContextValue {
  user: WorkspaceUser;
  apiStatus: "online" | "checking" | "offline";
  playlistVideos: IngestedVideo[];
  activeVideoId: string;
  activeVideoTitle: string;
  studioChatScope: string;
  explorerQuery: string;
  explorerVideoId: string;
  studySettings: StudySettings;
  updateStudySettings: (next: StudySettings) => void;
  isIngestModalOpen: boolean;
  setIsIngestModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isProfileOpen: boolean;
  setIsProfileOpen: React.Dispatch<React.SetStateAction<boolean>>;
  playerRef: React.RefObject<YouTubePlayerRef | null>;
  playlistCount: number;
  totalChunks: number;
  fetchScopedVideos: () => Promise<void>;
  handleSelectVideo: (videoId: string, title: string) => void;
  handleSelectVideoForStudio: (videoId: string, title: string, scope?: string) => void;
  handleJumpToStudioFromSearch: (videoId: string, startSec: number, title: string) => void;
  handleOpenExplorerWithQuery: (query: string, videoId?: string) => void;
  handleSeek: (videoId: string, startSec: number, videoTitle: string) => void;
  handleIngestionSuccess: (newVideos: IngestedVideo[]) => void;
  handleSignOut: () => Promise<void>;
  consumePendingSeek: () => { videoId: string; startSec: number } | null;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({
  user,
  children,
}: {
  user: WorkspaceUser;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const playerRef = useRef<YouTubePlayerRef>(null);
  const pendingSeekRef = useRef<{ videoId: string; startSec: number } | null>(null);

  const [isIngestModalOpen, setIsIngestModalOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [apiStatus, setApiStatus] = useState<"online" | "checking" | "offline">("checking");
  const [playlistVideos, setPlaylistVideos] = useState<IngestedVideo[]>([]);
  const [activeVideoId, setActiveVideoId] = useState("");
  const [activeVideoTitle, setActiveVideoTitle] = useState("");
  const [studioChatScope, setStudioChatScope] = useState<string>("all");
  const [explorerQuery, setExplorerQuery] = useState("");
  const [explorerVideoId, setExplorerVideoId] = useState("");
  const [studySettings, updateStudySettings] = useStudySettings();

  const applyVideos = useCallback((mapped: IngestedVideo[]) => {
    setPlaylistVideos(mapped);
    if (mapped.length > 0 && mapped[0]) {
      setActiveVideoId((prev) => prev || mapped[0]!.video_id);
      setActiveVideoTitle((prev) => prev || mapped[0]!.title);
      setStudioChatScope((prev) => (prev === "all" ? mapped[0]!.video_id : prev));
    } else {
      setActiveVideoId("");
      setActiveVideoTitle("");
      setStudioChatScope("all");
    }
  }, []);

  const fetchScopedVideos = useCallback(async () => {
    const mapped = await listWorkspaceVideosAction();
    applyVideos(mapped);
  }, [applyVideos]);

  useEffect(() => {
    let cancelled = false;
    void getWorkspaceBootstrapAction().then(({ apiStatus: nextStatus, videos }) => {
      if (cancelled) return;
      setApiStatus(nextStatus);
      if (nextStatus === "online") {
        applyVideos(videos);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [applyVideos]);

  const handleSignOut = useCallback(async () => {
    clearCachedApiToken();
    await authClient.signOut();
    router.replace("/login");
  }, [router]);

  const handleSeek = useCallback(
    (videoId: string, startSec: number, videoTitle: string) => {
      if (videoId !== activeVideoId) {
        setActiveVideoId(videoId);
        setActiveVideoTitle(videoTitle);
        playerRef.current?.loadVideo(videoId, startSec);
      } else {
        playerRef.current?.seekTo(startSec);
      }
    },
    [activeVideoId],
  );

  const handleSelectVideo = useCallback((videoId: string, title: string) => {
    setActiveVideoId(videoId);
    setActiveVideoTitle(title);
    setStudioChatScope(videoId);
    playerRef.current?.loadVideo(videoId, 0);
  }, []);

  const handleSelectVideoForStudio = useCallback(
    (videoId: string, title: string, scope?: string) => {
      setActiveVideoId(videoId);
      setActiveVideoTitle(title);
      setStudioChatScope(scope !== undefined ? scope : videoId);
      pendingSeekRef.current = { videoId, startSec: 0 };
      playerRef.current?.loadVideo(videoId, 0);
      router.push("/studio");
    },
    [router],
  );

  const handleJumpToStudioFromSearch = useCallback(
    (videoId: string, startSec: number, title: string) => {
      setActiveVideoId(videoId);
      setActiveVideoTitle(title);
      setStudioChatScope(videoId);
      pendingSeekRef.current = { videoId, startSec };
      playerRef.current?.loadVideo(videoId, startSec);
      router.push("/studio");
    },
    [router],
  );

  const handleOpenExplorerWithQuery = useCallback(
    (query: string, videoId?: string) => {
      setExplorerQuery(query);
      setExplorerVideoId(videoId || "");
      router.push("/explorer");
    },
    [router],
  );

  const handleIngestionSuccess = useCallback((newVideos: IngestedVideo[]) => {
    setPlaylistVideos((prev) => {
      const existingIds = new Set(prev.map((v) => v.video_id));
      const filteredNew = newVideos.filter((v) => !existingIds.has(v.video_id));
      return [...filteredNew, ...prev].sort((a, b) => {
        const groupA = a.playlist_id || a.video_id;
        const groupB = b.playlist_id || b.video_id;
        if (groupA !== groupB) return groupA.localeCompare(groupB);
        return (a.playlist_index || 0) - (b.playlist_index || 0);
      });
    });

    const valid = newVideos.find((v) => v.status === "success") || newVideos[0];
    if (valid) {
      setActiveVideoId(valid.video_id);
      setActiveVideoTitle(valid.title);
      playerRef.current?.loadVideo(valid.video_id, 0);
    }
  }, []);

  const consumePendingSeek = useCallback(() => {
    const next = pendingSeekRef.current;
    pendingSeekRef.current = null;
    return next;
  }, []);

  const playlistCount = useMemo(() => {
    const ids = new Set(
      playlistVideos
        .map((v) => v.playlist_id)
        .filter((id): id is string => Boolean(id && id !== "standalone")),
    );
    return ids.size;
  }, [playlistVideos]);

  const totalChunks = useMemo(
    () => playlistVideos.reduce((sum, v) => sum + (v.chunks || 0), 0),
    [playlistVideos],
  );

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      user,
      apiStatus,
      playlistVideos,
      activeVideoId,
      activeVideoTitle,
      studioChatScope,
      explorerQuery,
      explorerVideoId,
      studySettings,
      updateStudySettings,
      isIngestModalOpen,
      setIsIngestModalOpen,
      isProfileOpen,
      setIsProfileOpen,
      playerRef,
      playlistCount,
      totalChunks,
      fetchScopedVideos,
      handleSelectVideo,
      handleSelectVideoForStudio,
      handleJumpToStudioFromSearch,
      handleOpenExplorerWithQuery,
      handleSeek,
      handleIngestionSuccess,
      handleSignOut,
      consumePendingSeek,
    }),
    [
      user,
      apiStatus,
      playlistVideos,
      activeVideoId,
      activeVideoTitle,
      studioChatScope,
      explorerQuery,
      explorerVideoId,
      studySettings,
      updateStudySettings,
      isIngestModalOpen,
      isProfileOpen,
      playlistCount,
      totalChunks,
      fetchScopedVideos,
      handleSelectVideo,
      handleSelectVideoForStudio,
      handleJumpToStudioFromSearch,
      handleOpenExplorerWithQuery,
      handleSeek,
      handleIngestionSuccess,
      handleSignOut,
      consumePendingSeek,
    ],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used within WorkspaceProvider");
  }
  return ctx;
}
