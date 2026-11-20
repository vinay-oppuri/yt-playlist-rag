# YouTube Playlist RAG API (`apps/api`)

FastAPI backend serving YouTube transcript ingestion, vector retrieval, and grounded Q&A with Google Gemini.

Routes and request models are grouped under `api/`; retrieval, transcription, chunking, profiles, evidence checks, generation, and durable job state live under `src/`. The full system walkthrough and design rationale are in the repository's [architecture and interview guide](../../ARCHITECTURE_AND_INTERVIEW_GUIDE.md).

`VectorStore` provides Qdrant and ingestion orchestration, while `RetrievalMixin` in `src/retrieval.py` contains hybrid search, fusion, reranking, diversity selection, and adjacent-chunk expansion. Shared collection names and environment loading live in `src/constants.py` and `src/config.py`.

The live service exposes its OpenAPI interactive docs at `http://127.0.0.1:8000/docs`.

---

## 1. Quick Start

### Step 1: Start Qdrant (Docker)

From this directory:

```powershell
docker compose up -d qdrant
```

Qdrant runs with persistent storage mounted to `./qdrant_data`.
- The Compose service uses Qdrant `v1.20.0`, required for BM25 scoring on transcript payload text indexes.
- **REST API**: `http://localhost:6333`
- **Dashboard**: `http://localhost:6333/dashboard`

### Step 2: Configure Environment

Copy the example configuration:

```powershell
Copy-Item .env.example .env
```

Edit `.env` and set your Google Gemini API key:
```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
```

*(Transcript retrieval and search work without an API key; Gemini is only required for generating synthesized answers).*

### Step 3: Install Dependencies & Run

Using [uv](https://docs.astral.sh/uv/):

```powershell
uv sync
uv run uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

---

## 2. API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | API status and directory of available endpoints |
| `GET` | `/api/health` | Diagnostic status (Qdrant, embedding model, reranker, and LLM) |
| `GET` | `/api/ready` | Readiness probe (returns HTTP 503 if Qdrant is unavailable) |
| `GET` | `/api/videos` | List all registered video lectures in the Tier 1 registry |
| `POST` | `/api/ingest` | Register and ingest a YouTube video or playlist URL into Qdrant |
| `GET` | `/api/ingest/status` | Current background queue progress and active worker state |
| `GET` | `/api/ingest/jobs` | List recent durable playlist ingestion jobs |
| `GET` | `/api/ingest/jobs/{id}` | Inspect a specific job and per-video status |
| `POST` | `/api/ingest/jobs/{id}/retry` | Retry failed videos from an ingestion job |
| `POST` | `/api/ingest/stop` | Pause active playlist queue worker |
| `POST` | `/api/ingest/resume` | Resume paused background playlist ingestion |
| `POST` | `/api/search` | Semantic vector search across transcript chunks with timestamps |
| `POST` | `/api/chat` (or `/api/ask`) | Grounded RAG Q&A with Gemini and sentence-level timestamp citations |

---

## 3. Retrieval & Grounding Architecture

1. **Two-Tier Indexing**:
   - `yt_videos`: Fast catalog registry containing video titles and metadata for playlist routing.
   - `yt_transcripts`: Dense vector chunks with exact timestamp windows (`start`, `duration`, `link_sec`).
   - `yt_video_profiles`: Extractive video summaries for discovery and initial routing.
2. **Hybrid Retrieval**:
   - Dense embeddings: `BAAI/bge-small-en-v1.5` (FastEmbed).
   - Qdrant BM25 text scoring over transcript bodies plus exact-token fallback and profile-based routing, fused with RRF.
   - Local cross-encoder reranking: `Xenova/ms-marco-MiniLM-L-6-v2`.
   - Hinglish and English support with conversational filler filtering.
   - Grounded chat adds at most one adjacent chunk on either side of its two strongest evidence chunks. Neighbor chunks remain separately timestamped and cited.
3. **Strict Grounding Guardrails**:
   - **Guard 1 (Cutoff Guard)**: Queries without qualifying transcript evidence refuse before calling Gemini, saving latency and cost.
   - **Guard 2 (Strict Refusal)**: The model is prompted to answer strictly from transcript excerpts and output an exact refusal string if context is insufficient.
   - **Guard 3 (Citation Validation)**: The response must cite valid transcript excerpts. Citations are filtered and sequentially renumbered.

---

## 4. Evaluation

Install the optional DeepEval dependency before running LLM-backed metrics:

```powershell
uv sync --extra eval
```

Run accuracy evaluation benchmarks from this directory:

```powershell
# Rebuild the reproducible datasets from reviewed labels and cached transcripts:
uv run python eval/generate_eval_datasets.py

# Retriever component evaluation (Qdrant and Gemini key; no JIT by default):
uv run python eval/eval_retrieval.py --group strivers_a2z --json-out eval/retriever_report.json

# Generator component evaluation (frozen evidence; answer + judge LLM calls):
uv run python eval/eval_generator.py --json-out eval/generator_report.json

# End-to-end retrieval + generation evaluation (Qdrant and answer + judge LLM calls):
uv run python eval/eval_pipeline.py --group campusx_fastapi --json-out eval/pipeline_report.json
```

Each answerable golden case includes a concise `reference_answer` grounded in the cached transcript, and generator fixtures carry the exact transcript excerpts used as evidence. DeepEval supplies contextual relevance/precision/recall for retrieval and faithfulness/answer relevance/reference alignment/citation faithfulness for generation, using the configured Gemini model. These are LLM-judge metrics; scores are heuristic, so review each report manually. Timestamp Hit@K/MRR and refusal cutoff remain deterministic project-specific checks because generic RAG metrics do not verify the exact video and timestamp. Use `--skip-deepeval` to run the deterministic retrieval checks or API generation path without metric calls. Generated refusal and adversarial examples are marked `review_status: "draft"` and skipped by default. Pass `--include-draft` to inspect them explicitly. Keep evaluation datasets free of secrets and user data.

---

## 5. Docker Deployment

To run both Qdrant and the API containerized:

```powershell
docker compose --profile full up -d
```
