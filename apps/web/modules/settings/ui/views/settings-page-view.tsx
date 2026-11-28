"use client";

import { useWorkspace } from "@/modules/workspace/ui/context/workspace-context";
import { SettingsView } from "./settings-view";

export function SettingsPageView() {
  const { studySettings, updateStudySettings, fetchScopedVideos } = useWorkspace();

  return (
    <SettingsView
      settings={studySettings}
      onUpdateSettings={updateStudySettings}
      onLibraryChanged={() => void fetchScopedVideos()}
    />
  );
}

export default SettingsPageView;
