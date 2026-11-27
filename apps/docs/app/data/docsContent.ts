export type LandingIconName =
  | "Clock"
  | "ShieldCheck"
  | "Search"
  | "Languages"
  | "Zap"
  | "MessageSquareText"
  | "Link2"
  | "MessageCircleQuestion"
  | "MousePointerClick"
  | "BookmarkCheck"
  | "FolderKanban"
  | "TvMinimalPlay"
  | "History";

export interface FeatureItem {
  icon: LandingIconName;
  title: string;
  desc: string;
}

export interface WorkspaceViewSpec {
  id: "dashboard" | "studio" | "explorer" | "threads";
  icon: LandingIconName;
  label: string;
  title: string;
  summary: string;
  highlights: string[];
  mockHeader: string;
}

export interface StepItem {
  n: string;
  title: string;
  body: string;
}

export interface ApiEndpointSpec {
  method: "GET" | "POST";
  path: string;
  auth: "Public" | "Bearer JWT";
  desc: string;
  params: { name: string; type: string; desc: string }[];
}

export interface FaqItem {
  question: string;
  answer: string;
}

export const LANDING_FEATURES: FeatureItem[] = [
  {
    icon: "Clock",
    title: "Jump 5 seconds before the explanation",
    desc: "Every citation includes a clickable timestamp with a 5-second lead-in so playback begins right before the speaker introduces the idea.",
  },
  {
    icon: "ShieldCheck",
    title: "Refuses when the video doesn’t cover it",
    desc: "Answers come strictly from the lecture transcript. If a question isn’t addressed in your playlist, YT-RAG says so instead of guessing.",
  },
  {
    icon: "Search",
    title: "Finds both concepts and exact phrases",
    desc: "Locate formulas, function names, or broad explanations across dozens of multi-hour lectures without scrubbing through timelines.",
  },
  {
    icon: "Languages",
    title: "Natural English and Hinglish queries",
    desc: "Ask questions the way you actually study. Hinglish and English phrasing map cleanly to original lecture captions.",
  },
  {
    icon: "Zap",
    title: "Start watching while the playlist finishes",
    desc: "Your target lecture is ready immediately while the rest of a long course playlist prepares quietly in the background.",
  },
  {
    icon: "MessageSquareText",
    title: "Saved courses and study threads",
    desc: "Imported playlists, past questions, and timestamped citations stay saved to your account whenever you return.",
  },
];

export const WORKSPACE_VIEWS: WorkspaceViewSpec[] = [
  {
    id: "dashboard",
    icon: "FolderKanban",
    label: "Playlist Library",
    title: "All your courses and preparation progress in one view",
    summary:
      "Track which lectures are ready, pause or resume background playlist preparation, and open any video directly in Study Studio.",
    highlights: [
      "Private per-account library of videos and full playlists",
      "Pause, resume, or retry individual failed videos",
      "Direct launch into any lecture or playlist scope",
    ],
    mockHeader: "YT-RAG / Library",
  },
  {
    id: "studio",
    icon: "TvMinimalPlay",
    label: "Study Studio",
    title: "Watch the lecture beside timestamp-cited Q&A",
    summary:
      "Ask about the active video or the entire playlist. Click any inline timestamp to seek the embedded YouTube player straight to that moment.",
    highlights: [
      "Toggle between single-video and full-playlist scope",
      "Follow-up questions preserve conversation context",
      "Every citation seeks the player with a 5-second lead-in",
    ],
    mockHeader: "YT-RAG / Study Studio",
  },
  {
    id: "explorer",
    icon: "Search",
    label: "Topic Search",
    title: "Scan exact transcript moments before opening the video",
    summary:
      "Search across your entire course library by keyword or concept, read the matching excerpt, and jump straight to the right timestamp.",
    highlights: [
      "Ranks exact phrases and conceptual matches together",
      "Adjust result count and relevance threshold",
      "One click jumps into Studio at that exact second",
    ],
    mockHeader: "YT-RAG / Topic Search",
  },
  {
    id: "threads",
    icon: "History",
    label: "Saved Threads",
    title: "Revisit past questions and citations before exams",
    summary:
      "Keep separate conversations for each topic or course so you can review grounded answers and jump back to tricky explanations anytime.",
    highlights: [
      "Conversations and citations persist across sessions",
      "Switch between past threads or start a fresh one",
      "Delete old threads cleanly at any time",
    ],
    mockHeader: "YT-RAG / Saved Threads",
  },
];

export const HOW_IT_WORKS_STEPS: StepItem[] = [
  {
    n: "01",
    title: "Paste a YouTube URL",
    body: "Add a single lecture or an entire course playlist. YT-RAG imports the video list in seconds.",
  },
  {
    n: "02",
    title: "Ask in your own words",
    body: "Scope questions to one lecture or the full playlist, in English or Hinglish.",
  },
  {
    n: "03",
    title: "Click any timestamp",
    body: "Every sentence cites its source. Click a timestamp to seek the player 5 seconds early.",
  },
  {
    n: "04",
    title: "Keep your study history",
    body: "Playlists, threads, and citations stay saved in your account for revision.",
  },
];

export const LANDING_FAQS: FaqItem[] = [
  {
    question: "What happens if my question isn’t covered in the video?",
    answer:
      "YT-RAG only answers using what was actually explained in your lectures. If the video doesn’t cover your question, it tells you clearly instead of guessing.",
  },
  {
    question: "Why do timestamp links start 5 seconds early?",
    answer:
      "Starting 5 seconds before the matched moment lets you hear the full lead-in sentence instead of dropping into the middle of an explanation.",
  },
  {
    question: "Can I ask questions in Hinglish?",
    answer:
      "Yes. You can type questions in English or Hinglish and YT-RAG will match them to the right moment in the lecture.",
  },
  {
    question: "How long does it take to add a full playlist?",
    answer:
      "Your playlist shows up in seconds and the lecture you want to watch is ready right away while the remaining videos finish preparing in the background.",
  },
  {
    question: "Are my playlists and chat notes saved?",
    answer:
      "Yes. Your saved courses, conversations, and timestamp citations stay in your personal account across sessions.",
  },
];

// ── Technical Documentation Content (/docs) ──────────────────────────────────

export const ARCHITECTURE_LAYERS = [
  {
    tag: "Frontend & Auth",
    title: "Next.js 16 + Better Auth",
    desc: "apps/web serves the Study Studio and Better Auth (/api/auth/[...all]). It issues HttpOnly session cookies for Next.js routes and 15-minute EdDSA JWTs for FastAPI.",
  },
  {
    tag: "Relational DB",
    title: "Neon Postgres + Drizzle (@repo/db)",
    desc: "Owns SQL migrations and relational tables: user, session, account, verification, jwks, user_sources, conversations, messages, and production ingestion_jobs.",
  },
  {
    tag: "RAG & Security",
    title: "FastAPI + PyJWT JWKS",
    desc: "apps/api verifies Bearer JWTs locally via cached /api/auth/jwks keys, checks user_sources ownership in Neon, and locks Qdrant collection names server-side.",
  },
  {
    tag: "Vector Store",
    title: "Qdrant v1.20 (Cloud / Docker)",
    desc: "Stores canonical, deduplicated transcript chunks (yt_transcripts), video titles (yt_videos), and profiles (yt_video_profiles) filtered per user scope.",
  },
];

export const CODE_SNIPPETS = {
  ingest: `POST /api/ingest
Authorization: Bearer <better_auth_jwt>
Content-Type: application/json

{
  "url": "https://www.youtube.com/playlist?list=PL...",
  "target_words": 180,
  "overlap_words": 35,
  "deep_ingest": false
}

// Response
{
  "success": true,
  "mode": "hierarchical",
  "videos_total": 18,
  "videos_indexed": 1,
  "queued_background_videos": 17,
  "ingestion_job_id": "8a41f3c0-..."
}`,
  search: `POST /api/search
Authorization: Bearer <better_auth_jwt>
Content-Type: application/json

{
  "query": "how does dependency injection work",
  "playlist_id": "PL...",
  "limit": 5,
  "score_threshold": 0.35
}

// Response
{
  "count": 3,
  "results": [
    {
      "score": 0.812,
      "timestamp": "18:42",
      "link_sec": 1117,
      "video_id": "7t2alSnE2-I",
      "text": "..."
    }
  ]
}`,
  chat: `POST /api/chat
Authorization: Bearer <better_auth_jwt>
Content-Type: application/json

{
  "question": "memoization vs tabulation?",
  "playlist_id": "PL...",
  "top_k": 5,
  "min_score": 0.50
}

// Response
{
  "answer": "Memoization caches top-down recursive calls [1], whereas tabulation fills a table bottom-up [2].",
  "grounded": true,
  "refused": false,
  "citations": [
    { "citation_index": 1, "timestamp": "06:45", "start_sec": 400 }
  ]
}`,
};

export const API_ENDPOINTS: ApiEndpointSpec[] = [
  {
    method: "GET",
    path: "/api/health",
    auth: "Public",
    desc: "Returns Qdrant target, loaded embedding model, collections, reranker state, Gemini configuration, and ingestion worker status.",
    params: [],
  },
  {
    method: "GET",
    path: "/api/ready",
    auth: "Public",
    desc: "Readiness probe that verifies live Qdrant connectivity (returns 503 if Qdrant is unavailable).",
    params: [],
  },
  {
    method: "GET",
    path: "/api/videos",
    auth: "Bearer JWT",
    desc: "Lists videos and playlists belonging to the authenticated user's Neon library (user_sources).",
    params: [{ name: "limit", type: "int", desc: "Max videos to return (1–1000, default 1000)" }],
  },
  {
    method: "POST",
    path: "/api/ingest",
    auth: "Bearer JWT",
    desc: "Registers a video or playlist, links it to the user in Neon, indexes the target video, and queues remaining videos durably.",
    params: [
      { name: "url", type: "string", desc: "HTTPS YouTube video or playlist URL" },
      { name: "target_words", type: "int", desc: "Target words per chunk (default 180)" },
      { name: "deep_ingest", type: "bool", desc: "Queue entire playlist for background indexing" },
    ],
  },
  {
    method: "GET",
    path: "/api/ingest/jobs",
    auth: "Bearer JWT",
    desc: "Lists durable background playlist ingestion jobs owned by the authenticated user (plus /retry, /stop, /resume controls).",
    params: [{ name: "limit", type: "int", desc: "Recent jobs limit (1–100, default 20)" }],
  },
  {
    method: "POST",
    path: "/api/search",
    auth: "Bearer JWT",
    desc: "Hybrid dense + BM25 + cross-encoder search scoped strictly to the user's owned video_id / playlist_id filters.",
    params: [
      { name: "query", type: "string", desc: "Natural language or keyword query" },
      { name: "video_id / playlist_id", type: "string?", desc: "Optional scope filter (must belong to user)" },
      { name: "score_threshold", type: "float?", desc: "Minimum relevance score filter" },
    ],
  },
  {
    method: "POST",
    path: "/api/chat",
    auth: "Bearer JWT",
    desc: "Full grounded RAG pipeline: retrieval → pre-LLM evidence cutoff → Gemini answer → citation validation & renumbering.",
    params: [
      { name: "question", type: "string", desc: "Question about your indexed lectures" },
      { name: "top_k", type: "int", desc: "Chunks to retrieve (default 5)" },
      { name: "min_score", type: "float", desc: "Transcript evidence threshold (default 0.50)" },
    ],
  },
];

export const CONFIG_ENV_FILES = {
  api: {
    filename: "apps/api/.env",
    content: `GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-2.5-flash

QDRANT_URL=https://<cluster>.cloud.qdrant.io:6333
QDRANT_API_KEY=your-qdrant-api-key
QDRANT_STRICT=true

DATABASE_URL=postgresql://user:pass@ep-pooler.neon.tech/neondb?sslmode=require
AUTH_REQUIRED=true
BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_JWKS_URL=http://localhost:3000/api/auth/jwks
BETTER_AUTH_ISSUER=http://localhost:3000
BETTER_AUTH_AUDIENCE=yt-rag-api

MIN_SIMILARITY_SCORE=0.50
RERANKER_MODEL=Xenova/ms-marco-MiniLM-L-6-v2
CORS_ORIGIN=http://localhost:3000`,
  },
  web: {
    filename: "apps/web/.env.local",
    content: `DATABASE_URL=postgresql://user:pass@ep-pooler.neon.tech/neondb?sslmode=require
DATABASE_URL_UNPOOLED=postgresql://user:pass@ep-direct.neon.tech/neondb?sslmode=require

BETTER_AUTH_SECRET=replace-with-32-plus-char-secret
BETTER_AUTH_URL=http://localhost:3000

NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_DOCS_URL=http://localhost:3001
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000`,
  },
  db: {
    filename: "packages/db/.env",
    content: `DATABASE_URL=postgresql://user:pass@ep-pooler.neon.tech/neondb?sslmode=require
DATABASE_URL_UNPOOLED=postgresql://user:pass@ep-direct.neon.tech/neondb?sslmode=require

# Apply migrations to Neon:
# npm run db:migrate --workspace=@repo/db`,
  },
};
