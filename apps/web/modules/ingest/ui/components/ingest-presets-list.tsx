"use client";

import { Link2, ListVideo } from "lucide-react";
import { Badge } from "@repo/ui";
import type { IngestPreset } from "../../types";

const VERIFIED_PRESETS: IngestPreset[] = [
  {
    title: "HackerRank Product (Hinglish/Hindi)",
    url: "https://www.youtube.com/watch?v=A9Q0DrxgLrk",
    desc: "Tests multi-language caption priority (hi-orig)",
  },
  {
    title: "Rick Astley - Never Gonna Give You Up",
    url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    desc: "Verified English lyric transcripts",
  },
  {
    title: "Justin Bieber - Confident ft. Chance",
    url: "https://www.youtube.com/watch?v=47YClVMlthI",
    desc: "Music video subtitles test",
  },
];

interface IngestPresetsListProps {
  disabled: boolean;
  onSelectPreset: (url: string) => void;
}

export function IngestPresetsList({ disabled, onSelectPreset }: IngestPresetsListProps) {
  return (
    <div className="flex flex-col gap-2 rounded-[10px] border border-border bg-subtle p-3.5">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
          <ListVideo size={13} /> Verified Quick Presets
        </span>
        <Badge variant="secondary" className="text-[0.66rem]">
          1-click test
        </Badge>
      </div>

      <div className="flex flex-col gap-1.5">
        {VERIFIED_PRESETS.map((preset) => (
          <button
            key={preset.url}
            type="button"
            disabled={disabled}
            onClick={() => onSelectPreset(preset.url)}
            className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2.5 text-left transition hover:border-border-hover"
          >
            <div className="min-w-0">
              <div className="text-[0.8rem] font-semibold text-foreground">{preset.title}</div>
              <div className="text-[0.72rem] text-dim">{preset.desc}</div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 text-[0.74rem] font-semibold text-accent-text">
              <Link2 size={12} /> Load
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
