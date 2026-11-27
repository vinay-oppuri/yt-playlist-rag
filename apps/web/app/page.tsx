"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@repo/auth/client";
import { apiFetch, clearCachedApiToken } from "../lib/api";
import { API_BASE_URL } from "../lib/env";
import { HeaderNav, type NavTab } from "./components/HeaderNav";
import { DashboardView } from "./components/DashboardView";
import { StudioView } from "./components/StudioView";
import { SearchExplorerView } from "./components/SearchExplorerView";
import { SystemHealthView } from "./components/SystemHealthView";
import { IngestModal } from "./components/IngestModal";
import { type YouTubePlayerRef } from "./components/YouTubePlayer";
import { type IngestedVideo } from "./components/IngestionBar";

export default function Home() {
  const router = useRouter();
  const { data: session, isPending: isSessionPending } = authClient.useSession();
  const playerRef = useRef<YouTubePlayerRef>(null);

  // Active top navigation tab
  const [activeTab, setActiveTab] = useState<NavTab>("dashboard");

  // Ingestion modal state
  const [isIngestModalOpen, setIsIngestModalOpen] = useState(false);

  // Backend API status
  const [apiStatus, setApiStatus] = useState<"online" | "checking" | "offline">("checking");

  // Authenticated user's video knowledge base
  const [playlistVideos, setPlaylistVideos] = useState<IngestedVideo[]>([]);

  // Active player video in Studio
  const [activeVideoId, setActiveVideoId] = useState("");
  const [activeVideoTitle, setActiveVideoTitle] = useState("");
  // Initial Chat scope in Studio ("all" or specific video_id)
  const [studioChatScope, setStudioChatScope] = useState<string>("all");

  // Query handoff to Explorer tab
  const [explorerQuery, setExplorerQuery] = useState("");
  const [explorerVideoId, setExplorerVideoId] = useState("");

  useEffect(() => {
    if (!isSessionPending && !session?.user) {
      router.replace("/login");
    }
  }, [isSessionPending, session, router]);

  // Check backend health & fetch user-scoped videos once signed in
  useEffect(() => {
    if (!session?.user) return;
    let cancelled = false;

    fetch(`${API_BASE_URL}/api/health`)
      .then((res) => {
        if (cancelled) return;
        if (res.ok) {
          setApiStatus("online");
          apiFetch("/api/videos", {}, API_BASE_URL)
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
              if (cancelled || !data || !Array.isArray(data.videos)) return;
              const mapped: IngestedVideo[] = data.videos.map((v: any) => ({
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
              setPlaylistVideos(mapped);
              if (mapped.length > 0 && mapped[0]) {
                setActiveVideoId((prev) => prev || mapped[0]!.video_id);
                setActiveVideoTitle((prev) => prev || mapped[0]!.title);
                setStudioChatScope((prev) => (prev === "all" ? mapped[0]!.video_id : prev));
              }
            })
            .catch(() => {});
        } else {
          setApiStatus("offline");
        }
      })
      .catch(() => {
        if (!cancelled) setApiStatus("offline");
      });

    return () => {
      cancelled = true;
    };
  }, [session?.user]);

  const handleSignOut = async () => {
    clearCachedApiToken();
    await authClient.signOut();
    router.replace("/login");
  };

  const handleSeek = (videoId: string, startSec: number, videoTitle: string) => {
    if (videoId !== activeVideoId) {
      setActiveVideoId(videoId);
      setActiveVideoTitle(videoTitle);
      playerRef.current?.loadVideo(videoId, startSec);
    } else {
      playerRef.current?.seekTo(startSec);
    }
  };

  const handleSelectVideoForStudio = (videoId: string, title: string, scope?: string) => {
    setActiveVideoId(videoId);
    setActiveVideoTitle(title);
    setStudioChatScope(scope !== undefined ? scope : videoId);
    playerRef.current?.loadVideo(videoId, 0);
    setActiveTab("studio");
  };

  const handleJumpToStudioFromSearch = (videoId: string, startSec: number, title: string) => {
    setActiveVideoId(videoId);
    setActiveVideoTitle(title);
    setActiveTab("studio");
    setTimeout(() => {
      playerRef.current?.loadVideo(videoId, startSec);
    }, 100);
  };

  const handleOpenExplorerWithQuery = (query: string, videoId?: string) => {
    setExplorerQuery(query);
    setExplorerVideoId(videoId || "");
    setActiveTab("explorer");
  };

  const handleIngestionSuccess = (newVideos: IngestedVideo[]) => {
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
  };

  if (isSessionPending || !session?.user) {
    return (
      <div style={styles.authLoading}>
        <p style={styles.authLoadingText}>
          {isSessionPending ? "Loading your workspace..." : "Redirecting to sign in..."}
        </p>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <HeaderNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenIngestModal={() => setIsIngestModalOpen(true)}
        apiStatus={apiStatus}
        indexedCount={playlistVideos.length}
        user={session.user}
        onSignOut={() => void handleSignOut()}
      />

      <main style={styles.main}>
        {activeTab === "dashboard" && (
          <DashboardView
            videos={playlistVideos}
            onSelectVideoForStudio={handleSelectVideoForStudio}
            onOpenExplorerWithQuery={handleOpenExplorerWithQuery}
            onOpenIngestModal={() => setIsIngestModalOpen(true)}
            apiBaseUrl={API_BASE_URL}
          />
        )}

        {activeTab === "studio" && (
          <StudioView
            playerRef={playerRef}
            activeVideoId={activeVideoId}
            activeVideoTitle={activeVideoTitle}
            playlistVideos={playlistVideos}
            initialChatScope={studioChatScope}
            onSelectVideo={(id, title) => {
              setActiveVideoId(id);
              setActiveVideoTitle(title);
              setStudioChatScope(id);
              playerRef.current?.loadVideo(id, 0);
            }}
            onSeek={handleSeek}
            apiBaseUrl={API_BASE_URL}
          />
        )}

        {activeTab === "explorer" && (
          <SearchExplorerView
            videos={playlistVideos}
            initialQuery={explorerQuery}
            initialVideoId={explorerVideoId}
            onJumpToStudio={handleJumpToStudioFromSearch}
            apiBaseUrl={API_BASE_URL}
          />
        )}

        {activeTab === "system" && (
          <SystemHealthView apiBaseUrl={API_BASE_URL} />
        )}
      </main>

      <IngestModal
        isOpen={isIngestModalOpen}
        onClose={() => setIsIngestModalOpen(false)}
        apiBaseUrl={API_BASE_URL}
        onIngestSuccess={handleIngestionSuccess}
      />
    </div>
  );
}

const styles: { [key: string]: React.CSSProperties } = {
  page: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    backgroundColor: "var(--bg-deep)",
  },
  main: {
    flex: 1,
    padding: "24px 28px",
    maxWidth: "1600px",
    width: "100%",
    margin: "0 auto",
  },
  authLoading: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "var(--bg-deep)",
  },
  authLoadingText: {
    color: "var(--text-muted)",
    fontSize: "0.92rem",
  },
};
