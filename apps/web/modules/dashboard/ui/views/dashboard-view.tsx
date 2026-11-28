"use client";

import React, { useState } from "react";
import { Play, Plus, Search } from "lucide-react";
import { Button, Input } from "@repo/ui";
import { API_BASE_URL } from "@/lib/env";
import type { IngestedVideo } from "@/modules/ingest/types";
import { DashboardJobsPanel } from "../components/dashboard-jobs-panel";
import { DashboardLibraryGrid } from "../components/dashboard-library-grid";
import { DashboardStatsGrid } from "../components/dashboard-stats-grid";

interface DashboardViewProps {
  videos: IngestedVideo[];
  onSelectVideoForStudio: (videoId: string, title: string, scope?: string) => void;
  onOpenExplorerWithQuery?: (query: string, videoId?: string) => void;
  onOpenIngestModal: () => void;
  apiBaseUrl?: string;
}

const SAMPLE_QUERIES = [
  { text: "What is the HackerRank product feature and how was it built?", videoId: "A9Q0DrxgLrk" },
  { text: "Explain the commitment rules in Never Gonna Give You Up", videoId: "dQw4w9WgXcQ" },
  { text: "Compare memoization vs tabulation in dynamic programming", videoId: undefined },
  { text: "How does Kubernetes handle pod scheduling?", videoId: undefined },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  videos,
  onSelectVideoForStudio,
  onOpenExplorerWithQuery,
  onOpenIngestModal,
  apiBaseUrl = API_BASE_URL,
}) => {
  const [filterQuery, setFilterQuery] = useState("");

  const totalChunks = videos.reduce((acc, v) => acc + (v.chunks || 0), 0);
  const filteredVideos = videos.filter(
    (v) =>
      v.title.toLowerCase().includes(filterQuery.toLowerCase()) ||
      v.video_id.toLowerCase().includes(filterQuery.toLowerCase()),
  );

  return (
    <div className="flex flex-col gap-7 pb-10">
      <DashboardStatsGrid videoCount={videos.length} totalChunks={totalChunks} />

      <div className="flex flex-wrap items-center justify-between gap-5 rounded-xl border border-border bg-[var(--surface-banner)] px-7 py-6 shadow-xs">
        <div className="flex max-w-[800px] items-center gap-4.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-red-500/30 bg-red-500/15">
            <Play size={18} fill="var(--accent-yt)" stroke="none" className="translate-x-[1px]" />
          </div>
          <div>
            <h2 className="mb-1 text-[1.15rem] font-bold text-foreground">
              Ready to index a new lecture or playlist?
            </h2>
            <p className="text-[0.82rem] leading-relaxed text-muted-foreground">
              Paste any public YouTube URL. Transcripts in Hindi, English, or mixed Hinglish will be extracted, chunked, and embedded into vectors in seconds.
            </p>
          </div>
        </div>
        <Button onClick={onOpenIngestModal} className="whitespace-nowrap">
          <Plus size={16} strokeWidth={2} />
          <span>Ingest New Video / Playlist</span>
        </Button>
      </div>

      <DashboardJobsPanel apiBaseUrl={apiBaseUrl} />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h3 className="text-xl font-bold text-foreground">Indexed Lecture Library</h3>
          <p className="text-[0.82rem] text-muted-foreground">
            Browse videos loaded in your Qdrant vector database. Click any card to launch into the synchronized study studio.
          </p>
        </div>
        <div className="flex items-center">
          <Input
            type="text"
            placeholder="Search videos by title or ID..."
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            className="w-[260px]"
          />
        </div>
      </div>

      <DashboardLibraryGrid
        videos={filteredVideos}
        filterQuery={filterQuery}
        onClearFilter={() => setFilterQuery("")}
        onOpenIngestModal={onOpenIngestModal}
        onSelectVideoForStudio={onSelectVideoForStudio}
        onOpenExplorerWithQuery={onOpenExplorerWithQuery}
      />

      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[0.72rem] font-bold tracking-wider text-dim">
            TEST QUESTIONS &amp; EXAMPLE PROMPTS
          </span>
          <span className="text-xs text-muted-foreground">
            Click any prompt to launch search explorer
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_QUERIES.map((q) => (
            <Button
              key={q.text}
              variant="outline"
              size="sm"
              className="h-auto px-3 py-2 text-left text-[0.78rem]"
              onClick={() =>
                onOpenExplorerWithQuery && onOpenExplorerWithQuery(q.text, q.videoId)
              }
            >
              <Search size={13} strokeWidth={2} />
              <span>{q.text}</span>
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
};
