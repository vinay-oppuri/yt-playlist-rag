"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Check,
  Database,
  ExternalLink,
  ListVideo,
  Moon,
  RotateCcw,
  Sliders,
  Sun,
  Trash2,
  Video,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Separator,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@repo/ui";
import { DEFAULT_STUDY_SETTINGS, StudySettings } from "@/lib/settings";
import { useAppTheme } from "@/modules/workspace/ui/components/ThemeToggle";

interface SavedSource {
  id: string;
  sourceType: "video" | "playlist";
  youtubeId: string;
  playlistId: string | null;
  sourceUrl: string;
  title: string | null;
  createdAt: string;
}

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
  const { theme, setTheme } = useAppTheme();
  const [draft, setDraft] = useState<StudySettings>(settings);
  const [savedBanner, setSavedBanner] = useState(false);

  const [sources, setSources] = useState<SavedSource[]>([]);
  const [loadingSources, setLoadingSources] = useState(true);
  const [sourcesError, setSourcesError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadSources = useCallback(async () => {
    setLoadingSources(true);
    setSourcesError(null);
    try {
      const res = await fetch("/api/library");
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as { sources?: SavedSource[] };
      setSources(data.sources ?? []);
    } catch {
      setSourcesError("Unable to load your saved sources right now.");
    } finally {
      setLoadingSources(false);
    }
  }, []);

  useEffect(() => {
    void loadSources();
  }, [loadSources]);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSaveDefaults = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(draft);
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 2200);
  };

  const handleResetDefaults = () => {
    setDraft(DEFAULT_STUDY_SETTINGS);
    onUpdateSettings(DEFAULT_STUDY_SETTINGS);
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 2200);
  };

  const handleDeleteSource = async (source: SavedSource) => {
    setDeletingId(source.id);
    setSourcesError(null);
    try {
      const res = await fetch(`/api/library?id=${encodeURIComponent(source.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      setSources((prev) => prev.filter((item) => item.id !== source.id));
      onLibraryChanged?.();
    } catch {
      setSourcesError("Could not remove that source. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", maxWidth: 940 }}>
      <div>
        <h1 style={{ fontSize: "1.45rem", fontWeight: 700, letterSpacing: "-0.02em", color: "var(--text-main)" }}>
          Workspace Settings
        </h1>
        <p style={{ fontSize: "0.88rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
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
          <Card>
            <CardHeader>
              <CardTitle>Theme & Contrast</CardTitle>
              <CardDescription>
                Light mode matches the YT-RAG documentation palette. Switch anytime from the top bar or sidebar.
              </CardDescription>
            </CardHeader>
            <CardContent style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: "0.85rem",
                }}
              >
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  style={{
                    textAlign: "left",
                    padding: "1rem",
                    borderRadius: 12,
                    border:
                      theme === "light"
                        ? "2px solid var(--primary)"
                        : "1px solid var(--border-subtle)",
                    background: "#ffffff",
                    color: "#0f0f0f",
                    boxShadow: theme === "light" ? "0 0 0 3px var(--primary-glow)" : "none",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem", fontWeight: 700, fontSize: "0.9rem" }}>
                      <Sun size={16} color="#7c3aed" /> Light Paper
                    </span>
                    {theme === "light" && <Badge variant="default">Active</Badge>}
                  </div>
                  <p style={{ fontSize: "0.78rem", color: "#4b5563", marginTop: "0.45rem", lineHeight: 1.45 }}>
                    Crisp white surface, hairline borders, and lavender highlights matching the docs site.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  style={{
                    textAlign: "left",
                    padding: "1rem",
                    borderRadius: 12,
                    border:
                      theme === "dark"
                        ? "2px solid var(--primary)"
                        : "1px solid var(--border-subtle)",
                    background: "#111115",
                    color: "#f4f4f5",
                    boxShadow: theme === "dark" ? "0 0 0 3px var(--primary-glow)" : "none",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem", fontWeight: 700, fontSize: "0.9rem" }}>
                      <Moon size={16} color="#a78bfa" /> Obsidian Dark
                    </span>
                    {theme === "dark" && <Badge variant="default">Active</Badge>}
                  </div>
                  <p style={{ fontSize: "0.78rem", color: "#a1a1aa", marginTop: "0.45rem", lineHeight: 1.45 }}>
                    Low-glare charcoal surface designed for late-night lecture review and study sessions.
                  </p>
                </button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="retrieval">
          <Card>
            <CardHeader>
              <CardTitle>Study Studio Retrieval Defaults</CardTitle>
              <CardDescription>
                Control how strict citation grounding is when asking questions in Study Studio.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleSaveDefaults}
                style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
              >
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: "1rem",
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                    <Label htmlFor="settings-top-k">Retrieved Evidence Chunks (top_k)</Label>
                    <Input
                      id="settings-top-k"
                      type="number"
                      min={1}
                      max={12}
                      value={draft.defaultTopK}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          defaultTopK: Math.min(12, Math.max(1, Number(e.target.value) || 5)),
                        }))
                      }
                    />
                    <span style={{ fontSize: "0.74rem", color: "var(--text-dim)" }}>
                      Recommended: 4–6 transcript windows per question.
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                    <Label htmlFor="settings-min-score">
                      Minimum Evidence Score ({draft.defaultMinScore.toFixed(2)})
                    </Label>
                    <Input
                      id="settings-min-score"
                      type="number"
                      step={0.05}
                      min={0.1}
                      max={0.95}
                      value={draft.defaultMinScore}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          defaultMinScore: Math.min(
                            0.95,
                            Math.max(0.1, Number(e.target.value) || 0.5),
                          ),
                        }))
                      }
                    />
                    <span style={{ fontSize: "0.74rem", color: "var(--text-dim)" }}>
                      Higher values refuse weak matches sooner; default is 0.50.
                    </span>
                  </div>
                </div>

                <Separator />

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "1rem",
                    padding: "0.75rem 0.9rem",
                    borderRadius: 10,
                    background: "var(--surface-subtle)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.86rem", color: "var(--text-main)" }}>
                      Just-in-Time (JIT) Playlist Transcription
                    </div>
                    <div style={{ fontSize: "0.76rem", color: "var(--text-muted)", marginTop: "0.15rem" }}>
                      Automatically fetch captions for unindexed lectures inside large playlists during Q&A.
                    </div>
                  </div>
                  <Switch
                    checked={draft.defaultEnableJit}
                    onCheckedChange={(checked) =>
                      setDraft((prev) => ({ ...prev, defaultEnableJit: checked }))
                    }
                    aria-label="Enable Just-in-Time transcription"
                  />
                </div>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem", flexWrap: "wrap" }}>
                  <Button type="button" variant="outline" size="sm" onClick={handleResetDefaults}>
                    <RotateCcw size={14} /> Reset Defaults
                  </Button>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                    {savedBanner && (
                      <Badge variant="success">
                        <Check size={12} /> Saved
                      </Badge>
                    )}
                    <Button type="submit" variant="default" size="sm">
                      Save Retrieval Defaults
                    </Button>
                  </div>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="library">
          <Card>
            <CardHeader>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
                <div>
                  <CardTitle>Linked YouTube Sources</CardTitle>
                  <CardDescription>
                    Videos and playlists linked to your personal library in Postgres. Removing a link hides it from your workspace view.
                  </CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => void loadSources()} disabled={loadingSources}>
                  Refresh
                </Button>
              </div>
            </CardHeader>
            <CardContent style={{ display: "flex", flexDirection: "column", gap: "0.7rem" }}>
              {sourcesError && (
                <div
                  style={{
                    padding: "0.65rem 0.85rem",
                    borderRadius: 8,
                    background: "var(--danger-bg)",
                    border: "1px solid var(--danger-border)",
                    color: "var(--danger-text)",
                    fontSize: "0.82rem",
                  }}
                >
                  {sourcesError}
                </div>
              )}

              {loadingSources ? (
                <div style={{ padding: "1.25rem", textAlign: "center", color: "var(--text-dim)", fontSize: "0.85rem" }}>
                  Loading saved sources...
                </div>
              ) : sources.length === 0 ? (
                <div
                  style={{
                    padding: "1.5rem",
                    textAlign: "center",
                    borderRadius: 10,
                    border: "1px dashed var(--border-subtle)",
                    color: "var(--text-dim)",
                    fontSize: "0.85rem",
                  }}
                >
                  No saved videos or playlists yet. Click Ingest URL from the sidebar to add one.
                </div>
              ) : (
                sources.map((source) => (
                  <div
                    key={source.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "0.85rem",
                      padding: "0.75rem 0.9rem",
                      borderRadius: 10,
                      border: "1px solid var(--border-subtle)",
                      background: "var(--surface-subtle)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.7rem", minWidth: 0, flex: 1 }}>
                      <span
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 8,
                          background: "var(--accent-soft)",
                          color: "var(--accent-text)",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        {source.sourceType === "playlist" ? <ListVideo size={16} /> : <Video size={16} />}
                      </span>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div
                          style={{
                            fontWeight: 600,
                            fontSize: "0.86rem",
                            color: "var(--text-main)",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {source.title || source.youtubeId}
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginTop: "0.15rem", fontSize: "0.73rem", color: "var(--text-dim)" }}>
                          <Badge variant="secondary" style={{ fontSize: "0.66rem" }}>
                            {source.sourceType}
                          </Badge>
                          <span className="mono-text">{source.youtubeId}</span>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexShrink: 0 }}>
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
                        onClick={() => void handleDeleteSource(source)}
                        style={{ color: "var(--danger-text)" }}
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
        </TabsContent>
      </Tabs>
    </div>
  );
}
