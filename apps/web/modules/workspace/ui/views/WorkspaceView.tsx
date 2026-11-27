"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { authClient } from "@repo/auth/client";
import {
  Avatar,
  AvatarFallback,
  Badge,
  Button,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@repo/ui";
import { apiFetch, clearCachedApiToken } from "@/lib/api";
import { API_BASE_URL } from "@/lib/env";
import { useStudySettings } from "@/lib/settings";
import { ProfileDialog } from "@/modules/auth/ui/components/ProfileDialog";
import { DashboardView } from "@/modules/dashboard/ui/views/DashboardView";
import { IngestModal } from "@/modules/ingest/ui/components/IngestModal";
import { type IngestedVideo } from "@/modules/ingest/server/actions/types";
import { SearchExplorerView } from "@/modules/search/ui/views/SearchExplorerView";
import { SettingsView } from "@/modules/settings/ui/views/SettingsView";
import { StudioView } from "@/modules/studio/ui/views/StudioView";
import { type YouTubePlayerRef } from "@/modules/studio/ui/components/YouTubePlayer";
import { SystemHealthView } from "@/modules/system/ui/views/SystemHealthView";
import { AppSidebar, type AppTab } from "../components/AppSidebar";
import { ThemeToggle } from "../components/ThemeToggle";

interface BackendVideoRecord {
  video_id: string;
  title: string;
  chunks_count?: number;
  is_transcribed?: boolean;
  status?: IngestedVideo["status"];
  playlist_id?: string;
  playlist_title?: string;
  playlist_index?: number;
  summary?: string;
  topics?: string[];
}

const TAB_LABELS: Record<AppTab, { title: string; subtitle: string }> = {
  dashboard: { title: "Library Dashboard", subtitle: "Playlists, indexed videos & jobs" },
  studio: { title: "Study Studio", subtitle: "Player & timestamp-grounded Q&A" },
  explorer: { title: "Search Explorer", subtitle: "Hybrid transcript vector search" },
  settings: { title: "Workspace Settings", subtitle: "Theme, retrieval & linked library" },
  system: { title: "System Health", subtitle: "API, Qdrant & reranker diagnostics" },
};

function getInitials(name?: string | null, email?: string): string {
  const source = (name || email || "U").trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2 && parts[0] && parts[1]) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function WorkspaceView() {
  const router = useRouter();
  const { data: session, isPending: isSessionPending } = authClient.useSession();
  const playerRef = useRef<YouTubePlayerRef>(null);

  const [activeTab, setActiveTab] = useState<AppTab>("dashboard");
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

  const fetchScopedVideos = useCallback(async () => {
    try {
      const r = await apiFetch("/api/videos", {}, API_BASE_URL);
      if (!r.ok) return;
      const data = (await r.json()) as { videos?: BackendVideoRecord[] };
      if (!Array.isArray(data.videos)) return;

      const mapped: IngestedVideo[] = data.videos.map((v) => ({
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
      } else {
        setActiveVideoId("");
        setActiveVideoTitle("");
        setStudioChatScope("all");
      }
    } catch {
      // Non-fatal network fetch failure
    }
  }, []);

  useEffect(() => {
    if (!isSessionPending && !session?.user) {
      router.replace("/login");
    }
  }, [isSessionPending, session, router]);

  useEffect(() => {
    if (!session?.user) return;
    let cancelled = false;

    fetch(`${API_BASE_URL}/api/health`)
      .then((res) => {
        if (cancelled) return;
        if (res.ok) {
          setApiStatus("online");
          void fetchScopedVideos();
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
  }, [session?.user, fetchScopedVideos]);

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

  if (isSessionPending || !session?.user) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "var(--bg-deep)",
        }}
      >
        <p style={{ color: "var(--text-muted)", fontSize: "0.92rem" }}>
          {isSessionPending ? "Loading your workspace..." : "Redirecting to sign in..."}
        </p>
      </div>
    );
  }

  const activeMeta = TAB_LABELS[activeTab];

  return (
    <SidebarProvider>
      <AppSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenIngest={() => setIsIngestModalOpen(true)}
        onOpenProfile={() => setIsProfileOpen(true)}
        onSignOut={() => void handleSignOut()}
        userName={session.user.name}
        userEmail={session.user.email}
        videoCount={playlistVideos.length}
        isHealthy={apiStatus === "online"}
      />

      <SidebarInset>
        <header className="app-topbar">
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", minWidth: 0 }}>
            <SidebarTrigger />
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: "0.95rem",
                  fontWeight: 700,
                  color: "var(--text-main)",
                  lineHeight: 1.2,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {activeMeta.title}
              </div>
              <div
                style={{
                  fontSize: "0.72rem",
                  color: "var(--text-dim)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {activeMeta.subtitle}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexShrink: 0 }}>
            <Badge
              variant={
                apiStatus === "online"
                  ? "success"
                  : apiStatus === "offline"
                    ? "destructive"
                    : "warning"
              }
            >
              <span
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: "50%",
                  background: "currentColor",
                }}
              />
              {apiStatus === "online"
                ? "API Ready"
                : apiStatus === "offline"
                  ? "API Offline"
                  : "Checking API"}
            </Badge>

            <ThemeToggle />

            <Button size="sm" onClick={() => setIsIngestModalOpen(true)}>
              <Plus size={14} /> Ingest
            </Button>

            <button
              type="button"
              onClick={() => setIsProfileOpen(true)}
              aria-label="Open profile"
              title="Open profile"
              style={{ borderRadius: "9999px" }}
            >
              <Avatar style={{ width: 32, height: 32, fontSize: "0.74rem" }}>
                <AvatarFallback>{getInitials(session.user.name, session.user.email)}</AvatarFallback>
              </Avatar>
            </button>
          </div>
        </header>

        <main className="app-main-container">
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
              defaultTopK={studySettings.defaultTopK}
              defaultMinScore={studySettings.defaultMinScore}
              defaultEnableJit={studySettings.defaultEnableJit}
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

          {activeTab === "settings" && (
            <SettingsView
              settings={studySettings}
              onUpdateSettings={updateStudySettings}
              onLibraryChanged={() => void fetchScopedVideos()}
            />
          )}

          {activeTab === "system" && <SystemHealthView apiBaseUrl={API_BASE_URL} />}
        </main>
      </SidebarInset>

      <IngestModal
        isOpen={isIngestModalOpen}
        onClose={() => setIsIngestModalOpen(false)}
        apiBaseUrl={API_BASE_URL}
        onIngestSuccess={handleIngestionSuccess}
      />

      <ProfileDialog
        open={isProfileOpen}
        onOpenChange={setIsProfileOpen}
        userName={session.user.name}
        userEmail={session.user.email}
        videoCount={playlistVideos.length}
        playlistCount={playlistCount}
        totalChunks={totalChunks}
        onOpenSettings={() => setActiveTab("settings")}
        onSignOut={() => void handleSignOut()}
      />
    </SidebarProvider>
  );
}
