"use client";

import React, { useEffect, useState } from "react";
import { Check, RotateCcw } from "lucide-react";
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
} from "@repo/ui";
import { DEFAULT_STUDY_SETTINGS, StudySettings } from "@/lib/settings";

interface RetrievalSettingsTabProps {
  settings: StudySettings;
  onUpdateSettings: (next: StudySettings) => void;
}

export function RetrievalSettingsTab({
  settings,
  onUpdateSettings,
}: RetrievalSettingsTabProps) {
  const [draft, setDraft] = useState<StudySettings>(settings);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const showSaved = () => {
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 2200);
  };

  const handleSaveDefaults = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(draft);
    showSaved();
  };

  const handleResetDefaults = () => {
    setDraft(DEFAULT_STUDY_SETTINGS);
    onUpdateSettings(DEFAULT_STUDY_SETTINGS);
    showSaved();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Study Studio Retrieval Defaults</CardTitle>
        <CardDescription>
          Control how strict citation grounding is when asking questions in Study Studio.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSaveDefaults} className="flex flex-col gap-4">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
            <div className="flex flex-col gap-1.5">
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
              <span className="text-[0.74rem] text-dim">
                Recommended: 4–6 transcript windows per question.
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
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
              <span className="text-[0.74rem] text-dim">
                Higher values refuse weak matches sooner; default is 0.50.
              </span>
            </div>
          </div>

          <Separator />

          <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-subtle px-3.5 py-3">
            <div>
              <div className="text-[0.86rem] font-semibold text-foreground">
                Just-in-Time (JIT) Playlist Transcription
              </div>
              <div className="mt-0.5 text-[0.76rem] text-muted-foreground">
                Automatically fetch captions for unindexed lectures inside large playlists during Q&amp;A.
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

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button type="button" variant="outline" size="sm" onClick={handleResetDefaults}>
              <RotateCcw size={14} /> Reset Defaults
            </Button>
            <div className="flex items-center gap-2.5">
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
  );
}
