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
