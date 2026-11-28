"use client";

import { ExternalLink, ListVideo, Trash2, Video } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@repo/ui";
import type { SavedSource } from "../../types";

export type { SavedSource };

interface LibrarySourcesTabProps {
  sources: SavedSource[];
  loading: boolean;
  error: string | null;
  deletingId: string | null;
  onRefresh: () => void;
  onDelete: (source: SavedSource) => void;
}

export function LibrarySourcesTab({
  sources,
  loading,
  error,
  deletingId,
  onRefresh,
  onDelete,
}: LibrarySourcesTabProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <CardTitle>Linked YouTube Sources</CardTitle>
            <CardDescription>
              Videos and playlists linked to your personal library in Postgres. Removing a link hides it from your workspace view.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={onRefresh} disabled={loading}>
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {error && (
          <div className="rounded-lg border border-danger-border bg-danger-bg px-3.5 py-2.5 text-[0.82rem] text-danger">
            {error}
          </div>
        )}

        {loading ? (
          <div className="p-5 text-center text-[0.85rem] text-dim">Loading saved sources...</div>
        ) : sources.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-6 text-center text-[0.85rem] text-dim">
            No saved videos or playlists yet. Click Ingest URL from the sidebar to add one.
          </div>
        ) : (
          sources.map((source) => (
            <div
              key={source.id}
              className="flex items-center justify-between gap-3.5 rounded-xl border border-border bg-subtle px-3.5 py-3"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
                  {source.sourceType === "playlist" ? <ListVideo size={16} /> : <Video size={16} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[0.86rem] font-semibold text-foreground">
                    {source.title || source.youtubeId}
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-[0.73rem] text-dim">
                    <Badge variant="secondary" className="text-[0.66rem]">
                      {source.sourceType}
                    </Badge>
                    <span className="font-mono">{source.youtubeId}</span>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <a
                  href={source.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ui-btn ui-btn--ghost ui-btn--size-icon"
                  title="Open on YouTube"
                >
                  <ExternalLink size={14} />
                </a>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={deletingId === source.id}
                  onClick={() => onDelete(source)}
                  className="text-danger"
                >
                  <Trash2 size={13} />
                  {deletingId === source.id ? "Removing..." : "Remove"}
                </Button>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
