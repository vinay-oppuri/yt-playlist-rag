"use client";

import { Cpu, Database, Film, ShieldCheck } from "lucide-react";

interface DashboardStatsGridProps {
  videoCount: number;
  totalChunks: number;
}

export function DashboardStatsGrid({ videoCount, totalChunks }: DashboardStatsGridProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-[0.72rem] font-bold tracking-wider text-dim">
            INDEXED VIDEOS
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
            <Film size={16} strokeWidth={1.85} />
          </div>
        </div>
        <div className="text-[2rem] font-extrabold tracking-tight text-foreground">
          {videoCount}
        </div>
        <div className="mt-1 flex items-center gap-2">
          <span className="inline-block h-2 w-2 shrink-0 animate-pulse rounded-full bg-emerald-500 shadow-[0_0_0_3px_var(--success-bg)]" />
          <span className="text-xs text-muted-foreground">Active in knowledge base</span>
        </div>
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-[0.72rem] font-bold tracking-wider text-dim">
            VECTOR CHUNKS
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
            <Database size={16} strokeWidth={1.85} />
          </div>
        </div>
        <div className="text-[2rem] font-extrabold tracking-tight text-foreground">
          {totalChunks}
        </div>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-xs text-muted-foreground">
            Stored in{" "}
            <code className="rounded border border-border bg-subtle px-1.5 py-0.5 font-mono text-[0.72rem]">
              yt_transcripts
            </code>
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-[0.72rem] font-bold tracking-wider text-dim">
            EMBEDDING MODEL
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
            <Cpu size={16} strokeWidth={1.85} />
          </div>
        </div>
        <div className="text-[1.45rem] font-extrabold tracking-tight text-foreground">
          FastEmbed 384d
        </div>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-xs text-muted-foreground">
            ONNX Runtime CPU · Hybrid + Rerank
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-[0.72rem] font-bold tracking-wider text-dim">GROUNDING</span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
            <ShieldCheck size={16} strokeWidth={1.85} />
          </div>
        </div>
        <div className="text-[1.45rem] font-extrabold tracking-tight text-foreground">
          3-Tier Guardrails
        </div>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-xs text-muted-foreground">
            Evidence cutoff · Citations · -5s lead-in
          </span>
        </div>
      </div>
    </div>
  );
}
