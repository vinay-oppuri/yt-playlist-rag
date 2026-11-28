"use client";

import { MessageSquareText } from "lucide-react";

interface ScopeVideoOption {
  video_id: string;
  title: string;
}

interface ChatHeaderProps {
  effectiveScope: string;
  hasActualPlaylist: boolean;
  scopeVideos: ScopeVideoOption[];
  onChangeScope: (nextScope: string) => void;
}

export function ChatHeader({
  effectiveScope,
  hasActualPlaylist,
  scopeVideos,
  onChangeScope,
}: ChatHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-subtle px-4.5 py-3.5">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-[10px] border border-accent-border bg-accent-soft text-primary">
          <MessageSquareText size={16} strokeWidth={1.85} />
        </div>
        <div>
          <h2 className="text-[0.95rem] font-bold text-foreground">Grounded Lecture Q&amp;A</h2>
          <p className="text-xs text-muted-foreground">
            Transcript-grounded answers · Timestamp citations
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <label className="text-[0.72rem] font-semibold text-dim">Search Scope:</label>
        <select
          value={effectiveScope}
          onChange={(e) => onChangeScope(e.target.value)}
          className="max-w-[240px] cursor-pointer rounded-lg border border-border bg-surface px-2.5 py-1.5 text-[0.78rem] text-foreground outline-none"
        >
          {hasActualPlaylist && <option value="all">Entire Playlist (All Lectures)</option>}
          {scopeVideos.map((v) => (
            <option key={v.video_id} value={v.video_id}>
              {v.title
                ? v.title.length > 40
                  ? `${v.title.slice(0, 38)}...`
                  : v.title
                : v.video_id}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
