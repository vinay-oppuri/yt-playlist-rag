"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

export interface YouTubePlayerRef {
  seekTo: (seconds: number) => void;
  loadVideo: (videoId: string, startSeconds?: number) => void;
}

interface YouTubePlayerProps {
  initialVideoId?: string;
  videoTitle?: string;
  onTimeUpdate?: (seconds: number) => void;
}

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

export const YouTubePlayer = forwardRef<YouTubePlayerRef, YouTubePlayerProps>(
  ({ initialVideoId = "dQw4w9WgXcQ", videoTitle = "Active Video" }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const playerRef = useRef<any>(null);
    const [currentVideoId, setCurrentVideoId] = useState(initialVideoId);
    const [jumpNotice, setJumpNotice] = useState<string | null>(null);
    const pendingJumpRef = useRef<{ videoId: string; startSeconds: number } | null>(null);

    useImperativeHandle(ref, () => ({
      seekTo: (seconds: number) => {
        if (playerRef.current && typeof playerRef.current.seekTo === "function") {
          playerRef.current.seekTo(seconds, true);
          playerRef.current.playVideo();
          const mins = Math.floor(seconds / 60);
          const secs = Math.floor(seconds % 60);
          setJumpNotice(`Jumped to ${mins}:${secs < 10 ? "0" : ""}${secs} (-5s lead-in applied)`);
          setTimeout(() => setJumpNotice(null), 4000);
        }
      },
      loadVideo: (videoId: string, startSeconds = 0) => {
        setCurrentVideoId(videoId);
        if (playerRef.current && typeof playerRef.current.loadVideoById === "function") {
          playerRef.current.loadVideoById({ videoId, startSeconds });
          playerRef.current.playVideo();
          const mins = Math.floor(startSeconds / 60);
          const secs = Math.floor(startSeconds % 60);
          setJumpNotice(`Switched video & jumped to ${mins}:${secs < 10 ? "0" : ""}${secs}`);
          setTimeout(() => setJumpNotice(null), 4000);
        } else {
          pendingJumpRef.current = { videoId, startSeconds };
        }
      },
    }));

    useEffect(() => {
      if (initialVideoId && initialVideoId !== currentVideoId) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setCurrentVideoId(initialVideoId);
        if (playerRef.current && typeof playerRef.current.loadVideoById === "function") {
          try {
            playerRef.current.loadVideoById({ videoId: initialVideoId, startSeconds: 0 });
          } catch (e) {
            console.warn("loadVideoById error:", e);
          }
        } else {
          pendingJumpRef.current = { videoId: initialVideoId, startSeconds: 0 };
        }
      }
    }, [initialVideoId, currentVideoId]);

    useEffect(() => {
      if (!window.YT) {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        const firstScriptTag = document.getElementsByTagName("script")[0];
        firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag);
      }

      const initPlayer = () => {
        if (!containerRef.current || playerRef.current) return;
        playerRef.current = new window.YT.Player(containerRef.current, {
          height: "100%",
          width: "100%",
          videoId: currentVideoId,
          playerVars: {
            autoplay: 0,
            modestbranding: 1,
            rel: 0,
            enablejsapi: 1,
            origin: typeof window !== "undefined" ? window.location.origin : undefined,
          },
          events: {
            onReady: () => {
              if (pendingJumpRef.current && playerRef.current) {
                const { videoId, startSeconds } = pendingJumpRef.current;
                pendingJumpRef.current = null;
                try {
                  playerRef.current.loadVideoById({ videoId, startSeconds });
                } catch {
                  // Ignore YT iframe race
                }
              }
            },
          },
        });
      };

      if (window.YT && window.YT.Player) {
        initPlayer();
      } else {
        window.onYouTubeIframeAPIReady = initPlayer;
      }

      return () => {
        if (playerRef.current && typeof playerRef.current.destroy === "function") {
          playerRef.current.destroy();
          playerRef.current = null;
        }
      };
    }, [currentVideoId]);

    return (
      <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="inline-block h-2 w-2 shrink-0 animate-pulse rounded-full bg-emerald-500 shadow-[0_0_0_3px_var(--success-bg)]" />
            <h2
              className="truncate text-[0.95rem] font-semibold text-foreground"
              title={videoTitle}
            >
              {videoTitle}
            </h2>
          </div>
          {jumpNotice && (
            <div className="flex animate-pulse items-center gap-1.5 rounded-full border border-danger-border bg-danger-bg px-2.5 py-1 text-xs font-semibold text-danger">
              <span className="text-yt">▸</span> {jumpNotice}
            </div>
          )}
        </div>

        <div className="relative aspect-video w-full bg-black">
          <div ref={containerRef} className="absolute inset-0 h-full w-full" />
        </div>

        <div className="border-t border-border bg-subtle px-5 py-3">
          <span className="text-[0.78rem] leading-snug text-muted-foreground">
            ⚡ <strong>The In-Page Jump:</strong> Clicking any citation timestamp in the chat jumps the video player right here without opening a new tab.
          </span>
        </div>
      </div>
    );
  },
);

YouTubePlayer.displayName = "YouTubePlayer";
