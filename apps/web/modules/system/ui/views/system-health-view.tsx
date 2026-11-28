"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Cpu, Database, Globe, RefreshCw, ShieldCheck } from "lucide-react";
import { Badge, Button } from "@repo/ui";
import { API_BASE_URL } from "@/lib/env";
import { getSystemHealthAction } from "../../server/actions";
import type { HealthData } from "../../types";
import { HealthMetricCard } from "../components/health-metric-card";

interface SystemHealthViewProps {
  apiBaseUrl?: string;
}

export const SystemHealthView: React.FC<SystemHealthViewProps> = ({
  apiBaseUrl = API_BASE_URL,
}) => {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [lastChecked, setLastChecked] = useState<string>("");

  const fetchHealth = useCallback(async () => {
    setIsLoading(true);
    const data = await getSystemHealthAction(apiBaseUrl);
    setHealth(data);
    setLastChecked(new Date().toLocaleTimeString());
    setIsLoading(false);
  }, [apiBaseUrl]);

  useEffect(() => {
    void fetchHealth();
  }, [fetchHealth]);

  const isHealthy = health?.status === "healthy";
  const rerankerLabel =
    health?.reranker?.status === "disabled"
      ? "Disabled"
      : health?.reranker?.status === "loaded"
        ? `${health.reranker.model} (loaded)`
        : health?.reranker?.status === "unavailable"
          ? "Unavailable; using rank fusion"
          : `${health?.reranker?.model || "Configured model"} (loads on first query)`;

  return (
    <div className="flex flex-col gap-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-6 shadow-xs">
        <div className="flex items-center gap-4">
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-xl border ${
              isHealthy
                ? "border-success-border bg-success-bg"
                : "border-danger-border bg-danger-bg"
            }`}
          >
            <span
              className={`inline-block h-3 w-3 animate-pulse rounded-full ${
                isHealthy ? "bg-emerald-500" : "bg-red-500"
              }`}
            />
          </div>
          <div>
            <div className="mb-1 flex items-center gap-3">
              <h2 className="text-[1.15rem] font-bold text-foreground">
                {isHealthy
                  ? "All RAG Services Operational"
                  : "Backend Service Degraded / Offline"}
              </h2>
              <Badge variant={isHealthy ? "success" : "destructive"}>
                {health?.status?.toUpperCase() || "UNKNOWN"}
              </Badge>
            </div>
            <p className="text-[0.8rem] text-muted-foreground">
              Backend running at <code>{apiBaseUrl}</code> • Last pinged at{" "}
              {lastChecked || "just now"}
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void fetchHealth()}
          disabled={isLoading}
          className="whitespace-nowrap"
        >
          <RefreshCw size={14} strokeWidth={1.85} />
          <span>{isLoading ? "Pinging..." : "Refresh Status"}</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <HealthMetricCard
          icon={<Database size={18} strokeWidth={1.85} />}
          title="Qdrant Vector Database"
          subtitle="HNSW High-Dimensional Vector Storage"
          rows={[
            { label: "Connection Target", value: health?.qdrant_target || "http://localhost:6333" },
            { label: "Distance Metric", value: "Cosine Similarity" },
            { label: "Vector Dimension", value: `${health?.vector_dimension || 384} dims` },
            {
              label: "Active Collections",
              value:
                health?.collections && health.collections.length > 0
                  ? health.collections.join(", ")
                  : "yt_transcripts",
            },
          ]}
        />

        <HealthMetricCard
          icon={<Cpu size={18} strokeWidth={1.85} />}
          title="FastEmbed ONNX Engine"
          subtitle="Local CPU Embedding Pipeline"
          rows={[
            {
              label: "Model Architecture",
              value: health?.embedding_model || "BAAI/bge-small-en-v1.5",
            },
            { label: "Hardware Requirement", value: "Zero GPU (Optimized CPU ONNX)" },
            { label: "Latency", value: "~12ms per 180-word chunk" },
            { label: "Deduplication", value: "Deterministic UUID from video+timestamp" },
            { label: "Cross-Encoder Reranker", value: rerankerLabel },
          ]}
        />

        <HealthMetricCard
          icon={<ShieldCheck size={18} strokeWidth={1.85} />}
          title="LLM & Anti-Hallucination Guardrails"
          subtitle="Prompt Grounding & Refusal Engine"
          rows={[
            { label: "Configured Provider", value: health?.llm?.provider || "gemini" },
            { label: "Generation Model", value: health?.llm?.model || "gemini-2.5-flash" },
            {
              label: "API Key Status",
              value: health?.llm?.configured ? "Configured" : "Missing in .env",
              valueClassName: health?.llm?.configured ? "text-success" : "text-danger",
            },
            {
              label: "Pre-LLM Evidence Cutoff",
              value: "Transcript-based confidence threshold before invoking the LLM",
            },
          ]}
        />

        <HealthMetricCard
          icon={<Globe size={18} strokeWidth={1.85} />}
          title="Multi-Language & Disk Cache"
          subtitle="yt-dlp Caption Priority & Persistence"
          rows={[
            {
              label: "Language Priority",
              value: "hi-orig → en-orig → hi → en → Indian regional → ASR",
            },
            { label: "Hinglish Support", value: "Automatic manual Hindi track selection" },
            { label: "Atomic Disk Cache", value: <code>data/transcripts/*.json</code> },
            {
              label: "Timestamp Lead-in Offset",
              value: "-5 seconds lead-in on all generated links",
            },
          ]}
        />
      </div>
    </div>
  );
};
