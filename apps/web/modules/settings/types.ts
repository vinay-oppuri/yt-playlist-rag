export interface SavedSource {
  id: string;
  sourceType: "video" | "playlist";
  youtubeId: string;
  playlistId: string | null;
  sourceUrl: string;
  title: string | null;
  createdAt: string;
}
