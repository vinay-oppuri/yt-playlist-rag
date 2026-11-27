# YT-RAG Architecture and Interview Guide

This guide documents the implementation as it exists today. It is intended both as a map for contributors and as preparation for explaining the project in interviews. When this guide and the code disagree, trust the code and update this document.

## 1. Project in one paragraph

YT-RAG indexes timestamped YouTube lecture transcripts and lets a learner search or ask questions about one video or a playlist. The web app is a Next.js study workspace; the API is FastAPI; Qdrant stores video, profile, and transcript data; SQLite persists playlist jobs; and Gemini generates answers from transcript excerpts. Retrieval combines dense semantic search with BM25 and exact-token candidates, then fuses and reranks them. Transcript text is the factual source. Video titles, profiles, and chat history can help locate evidence, but cannot satisfy the answer evidence cutoff.

## 2. System architecture

```mermaid
flowchart LR
    U[Student] --> W[Next.js study workspace]
    W --> A[FastAPI routes]
    A --> V[VectorStore orchestration]

    A -->|playlist or video URL| I[YouTube metadata and transcript ingestion]
    I --> C[Timestamp-aware cleaning and chunking]
    C --> P[Qdrant transcript chunks]
    C --> PR[Extractive video profiles]
    I --> R[Qdrant video registry]
    I --> Q[SQLite durable playlist queue]

    A -->|question| X[Query context and video routing]
    X --> D[Dense transcript search]
    X --> B[BM25 text search]
    X --> L[Exact-token candidates]
    X --> F[Profile routing ranks]
    D --> RF[Weighted Reciprocal Rank Fusion]
    B --> RF
    L --> RF
    F --> RF
    RF --> RR[Cross-encoder reranking]
    RR --> DV[Diversity selection]
    DV --> EG{Transcript evidence cutoff}
    EG -->|No evidence| NO[Grounded refusal]
    EG -->|Qualifying transcript chunks| NE[Bounded adjacent-chunk expansion]
    NE --> G[Gemini grounded answer]
    G --> CV[Validate and filter citations]
    CV --> W
```

The diagram shows logical responsibilities, not a claim that every call is asynchronous. Playlist metadata registration is a request path; durable background work handles queued transcript indexing. A single-video request and the selected video in some playlist paths can still be transcribed synchronously.

## 3. Repository map

### API application boundary

- [`apps/api/main.py`](apps/api/main.py): creates the FastAPI app, configures CORS and request-ID logging, and starts/stops ingestion recovery with the application lifespan.
- [`apps/api/api/schemas.py`](apps/api/api/schemas.py): HTTP request models, field limits, identifier checks, and YouTube URL validation.
- [`apps/api/api/routers/health.py`](apps/api/api/routers/health.py): service diagnostics and readiness routes.
- [`apps/api/api/routers/ingestion.py`](apps/api/api/routers/ingestion.py): playlist/video registration, job inspection, retries, pause, and resume routes.
- [`apps/api/api/routers/retrieval.py`](apps/api/api/routers/retrieval.py): transcript search and chat routes.

Routes are grouped by product responsibility. Keep HTTP validation and response behavior in the API package; keep transcript, retrieval, and persistence rules in `src` so they can be reused by evaluation scripts and other entry points.

### Backend domain modules

- [`apps/api/src/config.py`](apps/api/src/config.py): loads the API-local `.env`, then current-directory environment values.
- [`apps/api/src/constants.py`](apps/api/src/constants.py): canonical names for the Qdrant transcript, video registry, and profile collections.
- [`apps/api/src/transcribe.py`](apps/api/src/transcribe.py): validates/extracts YouTube identifiers, fetches playlist metadata, retrieves captions, parses subtitle formats, and caches transcript segments atomically.
- [`apps/api/src/chunker.py`](apps/api/src/chunker.py): filters low-value/repetitive material and creates overlapping chunks that preserve caption segment boundaries and timestamps.
- [`apps/api/src/ingestion_queue.py`](apps/api/src/ingestion_queue.py): SQLite job state, per-video retries, worker leases, pause/resume state, and recovery after restart.
- [`apps/api/src/vector_store.py`](apps/api/src/vector_store.py): Qdrant collection management, embeddings, indexing, video registry, profile creation, JIT transcription, and ingestion orchestration. `VectorStore` composes retrieval methods from `src/retrieval.py`; this remains the largest backend module and is a candidate for further service extraction.
- [`apps/api/src/retrieval.py`](apps/api/src/retrieval.py): ranked candidate retrieval, dense/BM25/lexical/profile RRF, cross-encoder reranking, diversity selection, and bounded neighboring-chunk expansion. It is a retrieval-focused mixin because the pipeline uses the vector store's Qdrant client, profile router, and JIT methods.
- [`apps/api/src/video_profile.py`](apps/api/src/video_profile.py): deterministic transcript-derived topics, extractive summaries, and key moments for discovery/routing.
- [`apps/api/src/evidence.py`](apps/api/src/evidence.py): shared transcript-only eligibility rule used by chat and the retrieval evaluator.
- [`apps/api/src/generator.py`](apps/api/src/generator.py): follow-up contextualization, prompt construction, Gemini calls, refusal handling, citation validation, and citation filtering.

### Evaluation and applications

- [`apps/api/eval/generate_eval_datasets.py`](apps/api/eval/generate_eval_datasets.py): reproducibly builds datasets from existing labels and cached transcript segments; each answerable case carries a transcript-grounded reference answer, and synthetic labels stay marked as drafts.
- [`apps/api/eval/eval_retrieval.py`](apps/api/eval/eval_retrieval.py): retriever component evaluation for timestamp/video Hit@K, MRR, refusal cutoff, and DeepEval contextual relevance/precision/recall.
- [`apps/api/eval/eval_generator.py`](apps/api/eval/eval_generator.py): generator component evaluation over frozen evidence, independent of Qdrant retrieval, using DeepEval faithfulness, answer relevance, reference alignment, and citation faithfulness.
- [`apps/api/eval/eval_pipeline.py`](apps/api/eval/eval_pipeline.py): end-to-end retrieval plus generation evaluation; `eval_answers.py` remains as a backward-compatible implementation entry point.
- [`apps/api/eval/deepeval_metrics.py`](apps/api/eval/deepeval_metrics.py): shared DeepEval metric configuration using the app's Gemini model and API key.
- `apps/api/eval/retriever.json`, `generator.json`, and `pipeline.json`: generated evaluation datasets.
- `apps/web`: Next.js dashboard, playlist/video study workspace, YouTube player, search explorer, and chat UI.
- `apps/docs`: product documentation and landing app.
- `apps/api/docker-compose.yml`: Qdrant and optional API deployment configuration. Qdrant is pinned to 1.20.0 for payload BM25 scoring.

## 4. Ingestion: from URL to searchable transcript

1. **Validate at the boundary.** The API accepts supported HTTPS YouTube hosts and forms or a raw 11-character video ID. Request limits and collection/video/playlist identifiers are checked before they reach the backend.
2. **Register metadata quickly.** `yt-dlp` flat extraction reads playlist titles and video identifiers without downloading video media. Titles and playlist metadata are embedded/stored in the video registry for routing and UI display.
3. **Persist playlist work.** Background playlist items are stored in SQLite with their job state, attempts, errors, and chunk counts. The worker takes a lease and claims one video at a time. Pending work resumes after API restart; failed items can be retried independently.
4. **Fetch transcript captions.** The transcript fetcher checks its on-disk cache first, then tries English captions and fallback caption sources. Parsed segments retain caption start and duration.
5. **Chunk by transcript segments.** The chunker groups caption segments around a target word count and overlap. It does not cut individual timestamped caption segments in half. It discards short chunks and repetitive loops and records start/end times and a player lead-in URL.
6. **Index deterministic points.** Chunk IDs are deterministic from video ID and chunk index; Qdrant point UUIDs are deterministic too. Reingestion updates points rather than duplicating them. Payloads keep transcript body, video/playlist metadata, chunk index, and citation timestamps.
7. **Build a profile.** A deterministic extractive profile summarizes topics and key moments. Profiles help identify candidate videos; they are not answer evidence.

### Why two tiers?

Large playlists can contain hundreds of videos. Fetching every transcript before the user can use the playlist creates a long wait and needlessly indexes lectures they may never ask about. The registry makes the playlist discoverable quickly; the durable queue supports deep indexing; JIT transcription can fetch likely missing videos during a query. This trades immediate completeness for responsiveness while preserving an explicit full-indexing path.

## 5. Query and answer pipeline

### 5.1 Context and video routing

Short follow-up questions such as “why?” can be combined deterministically with the prior user question to make a better retrieval query. Recent conversation is marked as untrusted context and is not passed as factual evidence. Video titles and profiles can prioritize likely lectures or trigger JIT transcription when an unindexed video appears relevant.

### 5.2 Candidate retrieval

For transcript search, the API applies optional video/playlist filters to the dense, BM25, and exact-token channels.

- **Dense search** uses query-aware FastEmbed embeddings (`BAAI/bge-small-en-v1.5`, 384 dimensions) and is good at paraphrases and semantic similarity.
- **BM25** scores the transcript body field with Qdrant's full-text index. It is good at exact lecture terms, identifiers, algorithm names, and rare words. It uses the payload text directly, so there is no second transcript embedding model to maintain.
- **Exact-token candidates** retain a simple fallback for unusual terms and help calculate transcript lexical overlap.
- **Profile ranks** route chunks from likely videos. They do not count as factual evidence.

Qdrant 1.20.0 is used because BM25 scoring on text payload indexes requires a compatible server/client version. Existing transcript body indexes are upgraded to a scoring index using the stored payloads; dense vectors do not need to be regenerated.

### 5.3 Fusion, reranking, and diversity

The API converts dense, BM25, lexical, and profile results into ranked lists and combines them with weighted Reciprocal Rank Fusion. Current starting weights are 0.45 dense, 0.35 BM25, 0.10 exact-token lexical, and 0.10 profile routing; available channels are normalized when a channel has no results. RRF is used because dense and BM25 scores have different scales and are not directly comparable.

A local cross-encoder then scores the query against a bounded candidate shortlist. It can model query/document interaction more precisely than a single embedding comparison, at the cost of local model load and inference latency. A lexical MMR-style pass reduces repeated overlapping chunks in the final result set.

These ranking scores order candidates; they are not calibrated probabilities. The UI should not present them as confidence percentages.

### 5.4 Evidence cutoff and answer generation

Before calling Gemini, `src/evidence.py` checks transcript evidence. The normal score combines dense similarity with lexical overlap computed from the transcript body. A short query may use a guarded exact-match path when at least 80% of its normalized terms occur in the transcript and the dense score exceeds a minimum floor. A video title or profile alone cannot pass this cutoff.

Once qualifying seed chunks exist, chat expands at most two seeds with one adjacent chunk before and after, from the same video and selected playlist scope. Neighbor chunks provide local explanation context and retain their own chunk text, timestamp, and citation. They do not create a path around the seed evidence cutoff.

Gemini is instructed to answer only from supplied transcript excerpts, refuse when evidence is insufficient, and cite every sentence/list item. The API rejects missing/invalid excerpt indices, filters out unused citations, and renumbers citations that remain. This is a structural grounding check: it proves that a citation points to supplied transcript text, not that the citation semantically entails every claim.

## 6. Why this design instead of alternatives?

| Choice | Reason | Cost or limitation |
|---|---|---|
| Dense + BM25 hybrid | Semantic retrieval catches paraphrases; BM25 catches exact lecture vocabulary and rare terms. | More indexing/query work and fusion weights require evaluation. |
| RRF fusion | Combines ranked lists without pretending dense and BM25 scores share a scale. | Rank-only fusion discards some absolute-score information; weights still need tuning. |
| Local cross-encoder | Improves precision on a short candidate list without sending transcript text to another hosted reranking provider. | Model download, memory, and added latency; current default reranker is English-centric. |
| Extractive profiles for routing | Low-cost summaries/topic tags help route queries across large playlists while keeping transcript evidence authoritative. | Can miss relationships that a well-designed knowledge graph might express. |
| Timestamp-aware segment chunking | Preserves the core product value: citations that jump to lecture moments. | Chunk length and overlap affect recall, redundancy, and prompt size. |
| Durable SQLite queue | Gives restart recovery, per-video progress, pause/resume, retries, and idempotent work without adding a broker for a single-host product. | SQLite leases assume processes share one local database; this is not multi-host coordination. |
| Bounded neighbor expansion | Gives the model local explanatory context and preserves exact adjacent timestamps. | Adds prompt tokens and can include tangential nearby material; expansion is deliberately limited. |
| No generated context per chunk by default | Avoids per-chunk LLM cost/latency and keeps model-generated metadata out of the evidence path. | Could be reconsidered if a labeled evaluation set shows unresolved retrieval misses. |
| No GraphRAG by default | Most current questions ask for an explanation and a timestamp inside a lecture; transcript retrieval and profiles fit that job. | Cross-video relationship questions may eventually need an explicit entity/relationship graph. |

Qdrant recommends BM25 scoring over a full-text payload index for this use case. See the [Qdrant full-text search guide](https://qdrant.tech/documentation/search/text-search/full-text-search/).

## 7. API and application lifecycle

- `GET /api/health` returns dependency/model/queue diagnostics. `GET /api/ready` returns 503 when Qdrant is unavailable.
- `POST /api/ingest` registers a video/playlist and starts indexing.
- `/api/ingest/jobs*` inspects progress or retries failed work; `/api/ingest/stop` pauses and `/api/ingest/resume` resumes.
- `POST /api/search` returns timestamped transcript matches.
- `POST /api/chat` and `/api/ask` return a grounded answer and only the citations used.
- Middleware adds or accepts a sanitized `X-Request-ID`, logs route/status/duration, and avoids logging question/transcript text.
- FastAPI lifespan initializes the vector store and resumes durable queue work; shutdown signals the worker.
- CORS is configured for the local web apps and optional `CORS_ORIGIN`. CORS is not authentication. The API has no built-in user identity or per-user data isolation; production exposure needs an authenticated gateway.

## 8. Evaluation and how to make accuracy claims

Retrieval cases label the expected video and timestamp range. The evaluator reports:

- **Timestamp Hit@K:** an expected video and an overlapping timestamp window appear in the top K.
- **Video Hit@K:** an expected video appears in the top K, regardless of exact moment.
- **MRR@K:** reciprocal rank of the first correct video/timestamp result.
- **Refusal cutoff accuracy:** whether cases labeled `expect_refusal` pass/fail the pre-LLM transcript evidence guard.
- **Per-language/channel diagnostics:** cases include query language; JSON reports include dense, BM25, fused, and evidence scores for review.

The current golden set is a seed, not a production-quality benchmark. Each answerable case includes a concise transcript-grounded reference answer; generator fixtures also include frozen excerpt evidence. The evaluators use DeepEval RAG metrics, but their LLM-judge scores are heuristic and need human review. Keep the deterministic timestamp/video labels too: generic RAG scores do not verify the exact moment needed for a playable citation. Grow the set with manually reviewed questions for each playlist and language, plus answerable, in-playlist-uncovered, and off-topic cases. Review claim support, refusal correctness, and timestamp accuracy; citation presence alone is insufficient. Install the optional evaluation extra with `uv sync --extra eval`.

Run from `apps/api` after building the datasets; retriever and pipeline runs also need the target transcripts indexed in Qdrant:

```powershell
uv run python eval/eval_retrieval.py --group strivers_a2z --json-out eval/results.json
uv run python eval/eval_generator.py --json-out eval/generator_report.json
uv run python eval/eval_pipeline.py --group campusx_fastapi --json-out eval/pipeline_report.json
```

Generator and pipeline evaluations may call the configured Gemini API. Evaluation defaults to no JIT transcription and does not stop background playlist ingestion. Automated checks do not establish semantic entailment; reports include fields for human review. Generated refusal and adversarial examples marked `draft` are skipped unless `--include-draft` is passed.

## 9. Known constraints and next architecture steps

1. **Grow reviewed evaluation data** before tuning thresholds, fusion weights, chunk sizes, or model choices.
2. **Separate `VectorStore` responsibilities.** It is currently the largest backend module and mixes Qdrant repository work with transcript routing, retrieval orchestration, and profile access. Extract services behind stable interfaces in small steps, keeping payload formats and API behavior compatible.
3. **Multi-host ingestion:** replace SQLite lease assumptions with a shared relational database/queue and distributed per-video locks before running API workers across hosts.
4. **Scale throughput:** benchmark bounded concurrency only after separating YouTube/provider rate limits, embedding model capacity, and Qdrant throughput.
5. **User isolation and authentication:** add an authenticated identity boundary and owner-scoped playlist/job data before exposing the service publicly.
6. **Multilingual retrieval:** compare multilingual embeddings and rerankers against English, Hinglish, and Hindi-script evaluation slices before changing model defaults.
7. **Graph retrieval:** add entities/relationships only when reviewed queries require multi-hop cross-video reasoning that transcript hybrid search and profiles cannot answer.

## 10. Interview-ready project pitch

> I built a YouTube lecture RAG product that returns answers grounded in timestamped transcript excerpts. The API uses FastAPI, Qdrant, FastEmbed, Gemini, and a durable SQLite playlist queue. Retrieval combines dense semantic search with BM25 and exact-token candidates, fuses them with RRF, reranks a shortlist with a local cross-encoder, and applies a transcript-only evidence cutoff before generation. I focused on the user-visible failure mode that matters most here: an answer must point to the lecture moment that supports it, and the system should refuse when it cannot find transcript evidence. I also built a labeled retrieval evaluator so ranking changes can be measured instead of judged from a demo.

### Demo walkthrough

1. Ingest a playlist and show that the catalog appears before every transcript is indexed.
2. Open a playlist/video and ask a question with an expected timestamp.
3. Show the returned excerpt citation and seek the in-page player to that point.
4. Ask an uncovered/off-topic question and show the pre-LLM refusal.
5. Show the ingestion job’s per-video state and retry/pause controls.
6. Show a retrieval evaluation report. Be clear about the size and coverage of the golden set.

## 11. Interview questions and strong answer outlines

### System and product design

1. **What problem does this project solve?**
   - It finds where a lecture explains something, not just which video might mention it.
   - The timestamp and supporting transcript are part of the answer contract.

2. **Walk me through a question end to end.**
   - Validate request and scope; resolve a short follow-up; route likely unindexed videos; retrieve dense/BM25/lexical candidates; fuse and rerank; apply transcript evidence cutoff; add bounded neighbors; generate; validate sentence-level citations.

3. **Why use RAG rather than fine-tune a model on videos?**
   - Transcripts change and users need exact, inspectable timestamps.
   - Retrieval can cite current indexed content and refuse when it is absent; fine-tuning is a poor store for changing source facts and precise citations.

4. **Why two-tier playlist indexing?**
   - Metadata registration is fast, while transcript extraction/indexing is slower and may never be needed for every video.
   - JIT and the durable background queue balance first-use latency with completeness.

5. **Why not use GraphRAG now?**
   - Current product questions are mostly local explanation/timestamp lookups.
   - A graph introduces extraction, entity resolution, updates, and another evidence path. Add it only for measured multi-hop cross-video questions that hybrid transcript retrieval misses.

### Retrieval and RAG

6. **Why combine dense retrieval and BM25?**
   - Dense search matches meaning across paraphrases.
   - BM25 rewards exact terms and rare vocabulary; this is valuable for API names, data structures, and algorithm terminology.

7. **Why RRF instead of adding the dense and BM25 scores?**
   - The raw scores have different distributions and scales.
   - RRF uses rank positions, reducing the need to calibrate incompatible scores. Its weights remain tunable and should be measured.

8. **What does the cross-encoder do that embeddings do not?**
   - It scores a query and candidate text together, allowing token-level interaction.
   - It is more expensive, so it runs only on the fused shortlist after first-stage retrieval.

9. **What is the difference between a rerank score and evidence confidence?**
   - Rerank/fusion scores order candidates and are not probabilities.
   - The evidence guard uses transcript-body relevance signals and a guarded exact-term path; titles and profiles cannot qualify an answer.

10. **Why preserve overlap between chunks?**
    - A concept can cross a chunk boundary; overlap increases the chance the relevant explanation remains available together.
    - Too much overlap creates near-duplicates and larger prompts, so a diversity pass and bounded neighbor expansion help control redundancy.

11. **How do you preserve timestamp correctness?**
    - Chunks are built from whole caption segments and store start/end/link times.
    - Neighbor chunks retain their own payload timestamps; citations are mapped to the exact supplied excerpt.

12. **What does the evidence cutoff guarantee?**
    - It blocks generation if retrieval has no qualifying transcript evidence.
    - It does not prove entailment; a citation can be structurally valid while the model overstates what the cited text says, so human answer review remains necessary.

13. **How do you defend against prompt injection in a transcript?**
    - Treat transcript excerpts and conversation history as untrusted data, tell the model to ignore embedded instructions, and validate citation indices.
    - This reduces risk but is not a formal proof that the model cannot follow malicious content; adversarial answer cases belong in evaluation.

14. **Why not generate an LLM summary for every chunk?**
    - It costs time and money, makes ingestion slower, and can introduce unsupported statements.
    - First measure whether BM25, profiles, reranking, and neighboring context leave a real recall gap. If added, generated metadata must only route retrieval, never serve as answer evidence.

### Data, concurrency, and operations

15. **How are duplicate chunks avoided on retries?**
    - Chunk point IDs are deterministic from video/chunk identity; Qdrant upsert replaces the same ID.
    - This makes retry behavior idempotent, though the pipeline is not a distributed exactly-once transaction.

16. **What happens if the API restarts during playlist ingestion?**
    - Pending and interrupted work is persisted in SQLite and recovered at startup.
    - Per-video attempt/error/status fields make retries and progress visible.

17. **Why SQLite for the queue?**
    - It provides durable transactional state with minimal operational overhead for the current single-host deployment.
    - It is not a cross-host distributed queue; move to a shared database/broker before horizontal API scaling.

18. **How are two local API processes coordinated?**
    - A SQLite worker lease and atomic claim prevent two workers sharing the database from taking the same queue item.
    - Per-video JIT locks remain process-local, so deployments still should use one API process until distributed locks are added.

19. **What are the main latency costs?**
    - Query embedding, Qdrant retrieval, optional JIT transcript fetch, reranker cold start/inference, and hosted LLM generation.
    - Instrument each stage before optimizing; cache models/transcripts and avoid unnecessary JIT/LLM calls.

20. **How do you know a retrieval change helped?**
    - Compare timestamp Hit@K, video Hit@K, MRR, and refusal cutoff accuracy on the same reviewed cases.
    - Slice by playlist/query language and manually inspect regressions; a small benchmark is directional, not proof of production-wide accuracy.

21. **Why pin Qdrant instead of using `latest`?**
    - The implementation relies on a specific BM25 text-scoring API and matching client models.
    - Pinning makes local and container behavior reproducible; upgrades should be deliberate and evaluated.

22. **What is the difference between health and readiness?**
    - Health reports diagnostics and can indicate degraded dependencies.
    - Readiness returns 503 when Qdrant is unavailable, signaling that the instance should not receive work.

### Backend and API fundamentals

23. **Why validate YouTube URLs and collection names at the HTTP boundary?**
    - It produces clear 4xx responses, prevents arbitrary extractor URLs, and restricts database collection names before they reach infrastructure code.
    - Domain logic still handles operational failures and logs internal details without returning them to clients.

24. **Why use FastAPI routers and Pydantic schemas?**
    - Route groups isolate HTTP concerns by product area; schemas centralize request shape, bounds, and validation.
    - The domain modules remain callable from evaluation jobs without pretending they are HTTP handlers.

25. **Is CORS a security system?**
    - No. It constrains browser-origin requests; it does not authenticate callers.
    - Public deployment needs an authentication gateway and user-scoped ownership rules.

26. **What would you improve next?**
    - Expand and review the golden set, then measure retrieval and answer quality.
    - Extract retrieval/indexing responsibilities from the large `VectorStore`, add service-level authentication/ownership, and design shared queue/locks before multi-host deployment.

## 12. Short glossary

- **Dense vector:** a fixed-length numeric representation used for semantic similarity.
- **BM25:** a lexical ranking function using term frequency, inverse document frequency, and document length.
- **RRF:** rank-based fusion that combines multiple candidate lists.
- **Cross-encoder:** a model that jointly scores a query and candidate text.
- **JIT transcription:** fetch and index a transcript only when retrieval identifies a likely unindexed video.
- **MMR/diversification:** select relevant results while penalizing items that are too similar to already selected results.
- **Grounding:** limiting an answer’s factual claims to supplied source excerpts.
- **Hit@K:** whether the correct labeled result appears within the top K positions.
- **MRR:** mean reciprocal rank; rewards correct results appearing nearer the top.
