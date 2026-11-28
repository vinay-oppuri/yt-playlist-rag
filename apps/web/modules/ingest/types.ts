export interface IngestedVideo {
  video_id: string;
  title: string;
  chunks: number;
  status: string;
  playlist_id?: string;
  playlist_title?: string;
  playlist_index?: number;
  summary?: string;
  topics?: string[];
}

export interface IngestPreset {
  title: string;
  url: string;
  desc: string;
}

export interface IngestRequestPayload {
  url: string;
  collection_name: string;
  target_words: number;
  overlap_words: number;
  force_playlist: boolean;
  deep_ingest: boolean;
}

export interface IngestResponseData {
  background_ingestion?: boolean;
  message?: string;
  queued_background_videos?: number;
  ingestion_job_id?: string;
  videos_indexed?: number;
  videos_total?: number;
  total_chunks_stored?: number;
  details?: IngestedVideo[];
}

export interface IngestionJobItem {
  video_id: string;
  title: string;
  status: string;
  attempts: number;
  error?: string | null;
}

export interface IngestionJob {
  job_id: string;
  playlist_title?: string | null;
  status: string;
  total: number;
  completed: number;
  counts: Record<string, number>;
  failed_items: IngestionJobItem[];
}
