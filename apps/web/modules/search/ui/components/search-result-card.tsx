"use client";

import { ChevronRight, Play, Video } from "lucide-react";
import { Button } from "@repo/ui";
import type { SearchResultHit } from "../../types";

interface SearchResultCardProps {
  hit: SearchResultHit;
  rank: number;
  onJumpToStudio: (videoId: string, startSec: number, title: string) => void;
}

export function SearchResultCard({ hit, rank, onJumpToStudio }: SearchResultCardProps) {
  const scoreColorClass =
    hit.score >= 0.7
      ? "border-success-border text-success"
      : hit.score >= 0.5
        ? "border-accent-border text-accent-text"
        : "border-warning-border text-warning";

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card px-5 py-4.5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[0.85rem] font-extrabold text-dim">#{rank}</span>
          <span
            className={`rounded border bg-subtle px-2 py-0.5 font-mono text-[0.72rem] font-bold ${scoreColorClass}`}
          >
            Score {hit.score.toFixed(2)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded bg-accent-soft px-2 py-1 font-mono text-xs text-accent-text">
            <Play size={10} fill="currentColor" className="translate-x-[1px]" />
            {hit.timestamp}
          </span>
          <Button
            size="sm"
            className="h-auto px-3 py-1.5 text-xs"
            onClick={() => onJumpToStudio(hit.video_id, hit.start_sec, hit.video_title)}
          >
            <span>Jump in Studio</span>
            <ChevronRight size={13} strokeWidth={2} />
          </Button>
          <a
            href={hit.video_url}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-subtle hover:text-foreground"
            title="Open on YouTube at timestamp"
          >
            YouTube ↗
          </a>
        </div>
      </div>

      <div className="flex items-center gap-2 text-[0.82rem] font-semibold text-foreground">
        <Video size={14} strokeWidth={1.85} />
        <span>{hit.video_title}</span>
        <span className="font-mono text-[0.72rem] text-dim">({hit.video_id})</span>
      </div>

      <div className="rounded-lg border-l-[3px] border-l-primary bg-subtle px-3.5 py-3">
        <p className="text-[0.85rem] leading-relaxed text-muted-foreground">{hit.text}</p>
      </div>
    </div>
  );
}
