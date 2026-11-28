"use client";

import { API_BASE_URL } from "@/lib/env";
import { useWorkspace } from "@/modules/workspace/ui/context/workspace-context";
import { SearchExplorerView } from "./search-explorer-view";

interface ExplorerPageViewProps {
  initialQuery?: string;
  initialVideoId?: string;
}

export function ExplorerPageView({
  initialQuery,
  initialVideoId,
}: ExplorerPageViewProps) {
  const {
    playlistVideos,
    explorerQuery,
    explorerVideoId,
    handleJumpToStudioFromSearch,
  } = useWorkspace();

  return (
    <SearchExplorerView
      videos={playlistVideos}
      initialQuery={initialQuery ?? explorerQuery}
      initialVideoId={initialVideoId ?? explorerVideoId}
      onJumpToStudio={handleJumpToStudioFromSearch}
      apiBaseUrl={API_BASE_URL}
    />
  );
}

export default ExplorerPageView;
