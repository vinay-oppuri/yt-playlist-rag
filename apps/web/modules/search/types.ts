export interface SearchResultHit {
  score: number;
  text: string;
  video_id: string;
  video_title: string;
  timestamp: string;
  start_sec: number;
  video_url: string;
}

export interface SearchTranscriptsPayload {
  query: string;
  collection_name?: string;
  limit: number;
  video_id?: string | null;
  score_threshold?: number | null;
}
