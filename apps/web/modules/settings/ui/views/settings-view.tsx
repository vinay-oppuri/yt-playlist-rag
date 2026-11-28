"use client";

import { useCallback, useEffect, useState } from "react";
import { Database, Sliders, Sun } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@repo/ui";
import type { StudySettings } from "@/lib/settings";
import { deleteSourceAction, listSourcesAction } from "../../server/actions";
import type { SavedSource } from "../../types";
import { AppearanceSettingsTab } from "../components/appearance-settings-tab";
import { LibrarySourcesTab } from "../components/library-sources-tab";
import { RetrievalSettingsTab } from "../components/retrieval-settings-tab";

interface SettingsViewProps {
  settings: StudySettings;
  onUpdateSettings: (next: StudySettings) => void;
  onLibraryChanged?: () => void;
}

export function SettingsView({
  settings,
  onUpdateSettings,
  onLibraryChanged,
}: SettingsViewProps) {
  const [sources, setSources] = useState<SavedSource[]>([]);
  const [loadingSources, setLoadingSources] = useState(true);
  const [sourcesError, setSourcesError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadSources = useCallback(async () => {
    setLoadingSources(true);
    setSourcesError(null);
    const res = await listSourcesAction();
    if (!res.ok) {
      setSourcesError(res.error);
    } else {
      setSources(res.data);
    }
    setLoadingSources(false);
  }, []);

  useEffect(() => {
    void loadSources();
  }, [loadSources]);

  const handleDeleteSource = async (source: SavedSource) => {
    setDeletingId(source.id);
    setSourcesError(null);
    const res = await deleteSourceAction(source.id);
    if (!res.ok) {
      setSourcesError(res.error);
    } else {
      setSources((prev) => prev.filter((item) => item.id !== source.id));
      onLibraryChanged?.();
    }
    setDeletingId(null);
  };

  return (
    <div className="flex max-w-[940px] flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Workspace Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Customize your theme, default grounding thresholds for Study Studio, and saved YouTube sources.
        </p>
      </div>

      <Tabs defaultValue="appearance">
        <TabsList>
          <TabsTrigger value="appearance">
            <Sun size={14} /> Appearance
          </TabsTrigger>
          <TabsTrigger value="retrieval">
            <Sliders size={14} /> Study Defaults
          </TabsTrigger>
          <TabsTrigger value="library">
            <Database size={14} /> Saved Library ({sources.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="appearance">
          <AppearanceSettingsTab />
        </TabsContent>

        <TabsContent value="retrieval">
          <RetrievalSettingsTab settings={settings} onUpdateSettings={onUpdateSettings} />
        </TabsContent>

        <TabsContent value="library">
          <LibrarySourcesTab
            sources={sources}
            loading={loadingSources}
            error={sourcesError}
            deletingId={deletingId}
            onRefresh={() => void loadSources()}
            onDelete={(source) => void handleDeleteSource(source)}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
