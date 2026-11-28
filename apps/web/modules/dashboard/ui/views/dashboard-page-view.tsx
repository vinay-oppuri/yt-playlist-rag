"use client";

import { API_BASE_URL } from "@/lib/env";
import { useWorkspace } from "@/modules/workspace/ui/context/workspace-context";
import { DashboardView } from "./dashboard-view";

export function DashboardPageView() {
  const {
    playlistVideos,
    handleSelectVideoForStudio,
    handleOpenExplorerWithQuery,
    setIsIngestModalOpen,
  } = useWorkspace();

  return (
    <DashboardView
      videos={playlistVideos}
      onSelectVideoForStudio={handleSelectVideoForStudio}
      onOpenExplorerWithQuery={handleOpenExplorerWithQuery}
      onOpenIngestModal={() => setIsIngestModalOpen(true)}
      apiBaseUrl={API_BASE_URL}
    />
  );
}

export default DashboardPageView;
