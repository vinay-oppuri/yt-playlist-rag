export type { ServerActionResult } from "@/lib/server-api";

export interface Citation {
  citation_index: number;
  video_title: string;
  timestamp: string;
  start_sec: number;
  video_id: string;
  video_url: string;
  score: number;
  preview: string;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
  citations?: Citation[];
  grounded?: boolean;
  refused?: boolean;
  provider?: string;
  model?: string;
}

export interface SavedConversation {
  id: string;
  title: string;
  scopeType: "video" | "playlist" | "library";
  videoId?: string | null;
  playlistId?: string | null;
  updatedAt: string;
}

export interface CreateConversationInput {
  title?: string;
  scopeType?: "video" | "playlist" | "library";
  videoId?: string | null;
  playlistId?: string | null;
}

export interface AppendMessageInput {
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
  grounded?: boolean;
  refused?: boolean;
  provider?: string;
  model?: string;
}

export interface ChatRequestPayload {
  question: string;
  chat_history: { role: "user" | "assistant"; content: string }[];
  collection_name: string;
  top_k: number;
  min_score: number;
  enable_jit: boolean;
  video_id?: string;
  playlist_id?: string;
}

export interface ChatResponsePayload {
  answer: string;
  citations: Citation[];
  grounded: boolean;
  refused: boolean;
  provider?: string;
  model?: string;
}
