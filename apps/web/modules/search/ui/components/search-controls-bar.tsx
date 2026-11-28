"use client";

import { Search } from "lucide-react";
import { Button, Input } from "@repo/ui";
import type { IngestedVideo } from "@/modules/ingest/types";

interface SearchControlsBarProps {
  query: string;
  selectedVideoId: string;
  scoreThreshold: number;
  limit: number;
  videos: IngestedVideo[];
  isLoading: boolean;
  onChangeQuery: (value: string) => void;
  onChangeVideoId: (value: string) => void;
  onChangeScoreThreshold: (value: number) => void;
  onChangeLimit: (value: number) => void;
  onSearch: () => void;
}

export function SearchControlsBar({
  query,
  selectedVideoId,
  scoreThreshold,
  limit,
  videos,
  isLoading,
  onChangeQuery,
  onChangeVideoId,
  onChangeScoreThreshold,
  onChangeLimit,
  onSearch,
}: SearchControlsBarProps) {
  return (
    <div className="flex flex-col gap-4.5 rounded-xl border border-border bg-card p-6 shadow-xs">
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search
            size={17}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-dim"
          />
          <Input
            type="text"
            placeholder="Ask or search topic (e.g. 'how does quicksort work', 'binary search complexity')..."
            value={query}
            onChange={(e) => onChangeQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onSearch()}
            className="pl-10 text-[0.95rem]"
          />
        </div>
        <Button onClick={onSearch} disabled={isLoading || !query.trim()} className="px-6">
          {isLoading ? "Searching..." : "Vector Search"}
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-6 border-t border-border pt-2">
        <div className="flex min-w-[180px] flex-col gap-1.5">
          <label className="text-[0.72rem] font-semibold text-muted-foreground">
            Filter to Video:
          </label>
          <select
            value={selectedVideoId}
            onChange={(e) => onChangeVideoId(e.target.value)}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-[0.82rem] text-foreground outline-none"
          >
            <option value="">All Videos ({videos.length})</option>
            {videos.map((v) => (
              <option key={v.video_id} value={v.video_id}>
                {v.title.slice(0, 45)}... ({v.video_id})
              </option>
            ))}
          </select>
        </div>

        <div className="flex min-w-[180px] flex-col gap-1.5">
          <div className="flex justify-between">
            <span className="text-[0.72rem] font-semibold text-muted-foreground">
              Min Score Cutoff:
            </span>
            <span className="font-mono text-[0.72rem] font-bold text-accent-text">
              {scoreThreshold.toFixed(2)}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={0.9}
            step={0.05}
            value={scoreThreshold}
            onChange={(e) => onChangeScoreThreshold(parseFloat(e.target.value))}
            className="cursor-pointer accent-primary"
          />
        </div>

        <div className="flex min-w-[180px] flex-col gap-1.5">
          <div className="flex justify-between">
            <span className="text-[0.72rem] font-semibold text-muted-foreground">
              Max Chunks:
            </span>
            <span className="font-mono text-[0.72rem] font-bold text-accent-text">{limit}</span>
          </div>
          <input
            type="range"
            min={1}
            max={20}
            step={1}
            value={limit}
            onChange={(e) => onChangeLimit(parseInt(e.target.value, 10))}
            className="cursor-pointer accent-primary"
          />
        </div>
      </div>
    </div>
  );
}
