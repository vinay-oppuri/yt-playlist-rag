"use client";

import { useEffect, useState } from "react";
import { Button } from "@repo/ui";
import {
  controlIngestJobAction,
  listIngestJobsAction,
  retryIngestVideoAction,
} from "@/modules/ingest/server/actions";
import type { IngestionJob } from "@/modules/ingest/types";

export type { IngestionJob };

export function DashboardJobsPanel({ apiBaseUrl }: { apiBaseUrl: string }) {
  const [ingestionJobs, setIngestionJobs] = useState<IngestionJob[]>([]);
  const [ingestionPaused, setIngestionPaused] = useState(false);
  const [ingestionActionError, setIngestionActionError] = useState("");

  useEffect(() => {
    let disposed = false;
    const refresh = async () => {
      const res = await listIngestJobsAction(5, apiBaseUrl);
      if (!disposed && res.ok) {
        setIngestionJobs(res.data.jobs);
        setIngestionPaused(res.data.isPaused);
      }
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 5000);
    return () => {
      disposed = true;
      window.clearInterval(timer);
    };
  }, [apiBaseUrl]);

  const controlIngestion = async (action: "stop" | "resume") => {
    setIngestionActionError("");
    const res = await controlIngestJobAction(action, apiBaseUrl);
    if (!res.ok) {
      setIngestionActionError(res.error);
      return;
    }
    setIngestionPaused(res.data.isPaused);
  };

  const retryVideo = async (jobId: string, videoId: string) => {
    setIngestionActionError("");
    const res = await retryIngestVideoAction(jobId, videoId, apiBaseUrl);
    if (!res.ok) {
      setIngestionActionError(res.error);
      return;
    }
    setIngestionJobs((previous) =>
      previous.map((job) => (job.job_id === jobId ? res.data : job)),
    );
  };

  if (ingestionJobs.length === 0) {
    return null;
  }

  return (
    <section className="rounded-2xl border border-border bg-card px-5.5 py-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[1.25rem] font-bold text-foreground">
            Playlist indexing jobs
          </h3>
          <p className="mt-1 text-[0.82rem] text-muted-foreground">
            Progress is saved locally and resumes after an API restart.
          </p>
        </div>
        {ingestionJobs.some((job) => ["queued", "running", "paused"].includes(job.status)) && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => void controlIngestion(ingestionPaused ? "resume" : "stop")}
          >
            {ingestionPaused ? "Resume indexing" : "Pause indexing"}
          </Button>
        )}
      </div>

      {ingestionActionError && (
        <p role="alert" className="mt-2 text-xs text-danger">
          {ingestionActionError}
        </p>
      )}

      <div className="mt-4 grid gap-3.5">
        {ingestionJobs.map((job) => {
          const progress = job.total ? Math.round((job.completed / job.total) * 100) : 0;
          const failedItems = job.failed_items || [];
          return (
            <div key={job.job_id} className="rounded-xl border border-border bg-subtle p-3.5">
              <div className="flex flex-wrap justify-between gap-3 text-[0.82rem]">
                <strong>{job.playlist_title || "Playlist ingestion"}</strong>
                <span className="text-muted-foreground">
                  {job.status.replaceAll("_", " ")} · {job.completed}/{job.total} videos ·{" "}
                  {progress}%
                </span>
              </div>
              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-border">
                <div
                  className="h-full bg-gradient-to-r from-primary to-violet-400 transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-3 text-[0.72rem] text-dim">
                <span>Queued {job.counts.queued || 0}</span>
                <span>Paused {job.counts.paused || 0}</span>
                <span>Indexed {job.counts.completed || 0}</span>
                <span>No captions {job.counts.no_captions || 0}</span>
                <span>Failed {job.counts.failed || 0}</span>
              </div>
              {failedItems.slice(0, 3).map((item) => (
                <div
                  key={item.video_id}
                  className="mt-2 flex items-center justify-between gap-3 text-[0.76rem]"
                >
                  <span title={item.error || undefined} className="truncate text-danger">
                    {item.title}: {item.error || "Indexing failed"}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void retryVideo(job.job_id, item.video_id)}
                  >
                    Retry
                  </Button>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}
