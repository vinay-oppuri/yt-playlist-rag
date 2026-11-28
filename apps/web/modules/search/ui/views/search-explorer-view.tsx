"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Search } from "lucide-react";
import { Button } from "@repo/ui";
import { API_BASE_URL } from "@/lib/env";
import type { IngestedVideo } from "@/modules/ingest/types";
import { searchTranscriptsAction } from "../../server/actions";
import type { SearchResultHit } from "../../types";
import { SearchControlsBar } from "../components/search-controls-bar";
import { SearchResultCard } from "../components/search-result-card";

const SAMPLE_SEARCHES = [
  "space optimization",
  "binary search on answers",
  "dependency injection",
];

interface SearchExplorerViewProps {
  videos: IngestedVideo[];
  initialQuery?: string;
  initialVideoId?: string;
  onJumpToStudio: (videoId: string, startSec: number, title: string) => void;
  apiBaseUrl?: string;
}

export const SearchExplorerView: React.FC<SearchExplorerViewProps> = ({
  videos,
  initialQuery = "",
  initialVideoId = "",
  onJumpToStudio,
  apiBaseUrl = API_BASE_URL,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [selectedVideoId, setSelectedVideoId] = useState(initialVideoId);
  const [scoreThreshold, setScoreThreshold] = useState<number>(0.3);
  const [limit, setLimit] = useState<number>(8);
  const [results, setResults] = useState<SearchResultHit[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const executeSearch = useCallback(
    async (q = query) => {
      if (!q.trim()) return;
      setIsLoading(true);
      setErrorMsg(null);
      setSearched(true);

      const response = await searchTranscriptsAction(
        {
          query: q.trim(),
          limit,
          video_id: selectedVideoId ? selectedVideoId : null,
          score_threshold: scoreThreshold > 0 ? scoreThreshold : null,
        },
        apiBaseUrl,
      );

      if (!response.ok) {
        setErrorMsg(response.error);
      } else {
        setResults(response.data);
      }
      setIsLoading(false);
    },
    [apiBaseUrl, limit, query, scoreThreshold, selectedVideoId],
  );

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      void executeSearch(initialQuery);
    }
  }, [initialQuery, executeSearch]);

  return (
    <div className="flex flex-col gap-6 pb-10">
      <SearchControlsBar
        query={query}
        selectedVideoId={selectedVideoId}
        scoreThreshold={scoreThreshold}
        limit={limit}
        videos={videos}
        isLoading={isLoading}
        onChangeQuery={setQuery}
        onChangeVideoId={setSelectedVideoId}
        onChangeScoreThreshold={setScoreThreshold}
        onChangeLimit={setLimit}
        onSearch={() => void executeSearch()}
      />

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-danger-border bg-danger-bg px-5 py-4 text-danger">
          <AlertTriangle size={16} strokeWidth={2} />
          <span>{errorMsg}</span>
        </div>
      )}

      {!searched && !isLoading && !errorMsg && (
        <div className="rounded-xl border border-border bg-card px-6 py-12 text-center shadow-xs">
          <p className="text-[0.95rem] font-semibold text-foreground">
            Search exact phrases or concepts across your indexed lectures
          </p>
          <p className="mt-1.5 text-[0.82rem] text-muted-foreground">
            Hybrid retrieval combines FastEmbed dense vectors, Qdrant BM25, and cross-encoder reranking.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {SAMPLE_SEARCHES.map((sample) => (
              <Button
                key={sample}
                type="button"
                variant="outline"
                size="sm"
                className="text-[0.78rem]"
                onClick={() => {
                  setQuery(sample);
                  void executeSearch(sample);
                }}
              >
                <Search size={12} />
                <span>{sample}</span>
              </Button>
            ))}
          </div>
        </div>
      )}

      {searched && !isLoading && results.length === 0 && !errorMsg && (
        <div className="rounded-xl border border-border bg-card px-6 py-12 text-center shadow-xs">
          <p className="text-muted-foreground">
            No transcript chunks matched &ldquo;{query}&rdquo; above score cutoff{" "}
            {scoreThreshold.toFixed(2)}.
          </p>
          <p className="mt-1.5 text-[0.8rem] text-dim">
            Try lowering the minimum score cutoff or ingesting the video containing this topic.
          </p>
        </div>
      )}

      {results.length > 0 && (
        <div className="flex flex-col gap-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[0.85rem] text-muted-foreground">
              Found <strong>{results.length}</strong> ranked transcript windows (hybrid search + rerank)
            </span>
          </div>

          <div className="flex flex-col gap-3.5">
            {results.map((hit, idx) => (
              <SearchResultCard
                key={`${hit.video_id}-${hit.start_sec}-${idx}`}
                hit={hit}
                rank={idx + 1}
                onJumpToStudio={onJumpToStudio}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
