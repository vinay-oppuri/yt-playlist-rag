# YT-RAG Project Context and Accuracy Roadmap

This is the current working context for future development. It supplements the historical notes in `LEARNINGS_FROM_YTRAG.md`; if an older checklist there conflicts with the implementation described here, inspect the code and follow this document's current-state notes.

## Product goal

YT-RAG helps a learner ask questions about one video or an entire YouTube playlist and receive concise answers grounded in transcript excerpts with timestamps. A useful result must identify the right video and the moment where the explanation occurs. A refusal is better than a confident answer supported by unrelated text.

## Current architecture

- **Playlist registry:** `yt_videos` stores titles and metadata for fast routing across large playlists.
- **Transcript evidence:** `yt_transcripts` stores segment-aligned, timestamped chunks. These chunks are the only factual answer source.
- **Video profiles:** `yt_video_profiles` stores extractive summaries, topic tags and key moments for video discovery. Profiles may affect retrieval order, but must never be treated as answer evidence.
- **Retrieval:** query-aware FastEmbed vectors, Qdrant dense search, Qdrant BM25 text scoring on transcript bodies, exact-token candidates, video-profile ranks and reciprocal rank fusion form the candidate list. Common English and Hinglish filler words are removed before BM25/profile matching. A local FastEmbed cross-encoder reranks the shortlist. A lexical MMR pass reduces near-duplicate transcript windows. Grounded chat expands at most two qualifying seeds by one adjacent chunk on each side. Answer eligibility uses transcript-body lexical overlap plus dense similarity; title overlap may affect ordering but cannot pass the evidence cutoff. Exact transcript matches can rescue short concept queries only above a minimum dense-similarity floor.
- **API structure:** `main.py` creates the app and applies cross-cutting middleware; `api/schemas.py` owns request validation; routers are grouped under health, ingestion, and retrieval. Backend capabilities live under `src/`; `src/retrieval.py` owns fusion, reranking, diversity, and neighbor expansion behavior inherited by `VectorStore`.
- **Grounded chat:** recent chat history may resolve references but is not evidence. The answer prompt requires transcript support and citations. Answers without valid excerpt citations fail closed.
- **Playlist ingestion:** titles are registered quickly; remaining videos enter a SQLite-backed per-video job queue. Queued and interrupted work resumes when the API starts, failures retry up to three times, and jobs expose per-video state. SQLite leases elect one queue worker across API processes that share the same local database file. Multi-host database sharing and cross-process JIT locking are not supported.
- **Answer validation:** generated answers must cite every sentence or list item and every reference must point to a supplied transcript excerpt. Answers that fail citation coverage are refused.
- **Operations:** Qdrant BM25 text scoring requires Qdrant 1.20 or newer; the included Compose setup pins Qdrant 1.20.0. Existing body text is indexed in place, without re-embedding. `RERANKER_MODEL` controls the local reranker. Its model downloads on first use; set it to `none` to use rank fusion without the cross-encoder.
- **API boundary:** ingestion URLs are restricted to supported HTTPS YouTube hosts and URL forms; request identifiers, limits, and collection/video/playlist identifiers are validated. Failures return safe messages while detailed exceptions stay in server logs. `/api/ready` reports Qdrant readiness separately from diagnostic health.
- **Deployment security:** the API has no built-in user authentication or per-user isolation. Deploy behind an authenticated gateway before exposing it to untrusted users; CORS alone is not authentication.

## Accuracy rules

1. Keep playlist and video filters attached to every retrieval channel, including profile lookup.
2. Do not let profile rank, chat history, video titles or model knowledge satisfy the transcript evidence cutoff.
3. Cite every factual answer sentence. Refuse if an answer has no valid citations or references excerpts that were not provided.
4. Keep citation timestamps tied to the exact retrieved chunk. Preserve segment boundaries and the short player lead-in.
5. Rank fusion, cross-encoder and cosine scores order candidates; they are not calibrated probabilities. Do not display them as confidence percentages. The answer cutoff must use transcript relevance signals and should be tuned against labeled cases.
   Video titles and profiles may route retrieval, but only transcript body text may satisfy the answer evidence cutoff. Exact lexical overlap is a fallback for short queries and must also clear a dense-similarity floor.
6. Keep evaluation non-disruptive by default: no JIT transcription and no interruption of an active background ingestion job.
7. Keep interactive search and chat from cancelling background playlist ingestion. Shared embedding operations are serialized for thread safety.
8. Require a citation on every generated sentence/list item; citation coverage is a structural guardrail, not proof of semantic entailment.
9. Persist playlist work per video; retry failures independently and make upserts idempotent so a restart cannot create duplicate transcript chunks.
10. Neighbor expansion must remain in the same video and playlist scope. Expanded chunks keep their own timestamps and do not bypass the seed evidence cutoff.

## Quality evaluation

Evaluation has three layers. Run `apps/api/eval/generate_eval_datasets.py` to build the reproducible datasets from existing labels and cached transcript segments.

- **Retriever component:** `apps/api/eval/eval_retrieval.py` uses `apps/api/eval/retriever.json`; it measures timestamp/video Hit@K, MRR, the pre-LLM refusal cutoff, and DeepEval contextual relevance, precision, and recall. It requires indexed Qdrant data and does not JIT transcribe by default.
- **Generator component:** `apps/api/eval/eval_generator.py` uses frozen evidence and transcript-derived `reference_answer` fields in `apps/api/eval/generator.json`, bypassing retrieval. DeepEval measures faithfulness, answer relevance, reference alignment, and citation faithfulness; citation structure/location and refusal output are reported separately.
- **End-to-end pipeline:** `apps/api/eval/eval_pipeline.py` uses `apps/api/eval/pipeline.json`, including reference answers, and exercises retrieval plus answer generation against Qdrant. It also reports DeepEval generator metrics against the cited transcript excerpts.

Install the optional evaluation dependency with `uv sync --extra eval`. Evaluation metrics use `GEMINI_API_KEY` and `GEMINI_MODEL` and may make multiple provider calls per case. DeepEval metrics are heuristic and need human review. Keep deterministic timestamp Hit@K/MRR and refusal-cutoff checks: generic RAG metrics do not verify the exact correct video/time needed for YouTube citations.

The seed retrieval set has 20 timestamp labels sourced from cached FastAPI and Striver transcripts: 2 in `campusx_fastapi` and 18 in `strivers_a2z`. Five Striver cases are Hinglish queries against English lecture captions; `query_language` labels the query, not the caption. Treat this as a seed, not enough evidence to claim production accuracy; grow each group to at least 20 human-reviewed questions. Generated refusal/adversarial cases are marked `review_status: "draft"` and skipped by default until reviewed. The retrieval evaluator reports:

- Timestamp Hit@K: correct video and an overlapping expected timestamp window.
- Video Hit@K: correct video appears in the top K.
- Timestamp MRR@K: rewards placing the correct timestamp near the top.
- Retrieval cutoff accuracy for cases marked `expect_refusal: true`. This measures the pre-LLM transcript evidence guard, not the LLM refusal prompt.
- Optional per-case JSON output for comparing retrieval settings.
- Timestamp Hit@K, video Hit@K and MRR grouped by `query_language` (defaults to `en`).

Example case format:

```json
{
  "question": "Where does the lecture explain Pydantic validation?",
  "expected_video_id": "VIDEO_ID",
  "expected_around_sec": 767,
  "tolerance_sec": 90,
  "group": "campusx_fastapi",
  "playlist_id": "PLAYLIST_ID"
}
```

```json
{
  "question": "What is the capital of France?",
  "expect_refusal": true,
  "playlist_id": "PLAYLIST_ID"
}
```

Run from `apps/api` after building the datasets and indexing the selected videos:

```powershell
uv run python eval/eval_retrieval.py --group strivers_a2z --playlist-id PLAYLIST_ID --json-out eval/results.json
uv run python eval/eval_retrieval.py --include-draft --playlist-id PLAYLIST_ID --json-out eval/refusal_report.json
uv run python eval/eval_generator.py --json-out eval/generator_report.json
uv run python eval/eval_pipeline.py --group campusx_fastapi --playlist-id PLAYLIST_ID --json-out eval/pipeline_report.json
```

The cases are grounded in cached transcripts, but each target video must also be indexed in the selected Qdrant collection before its case can pass. Expand each group with manually verified paraphrases, follow-ups, details and refusal cases before claiming broad accuracy or tuning cutoffs and ranking weights.

Answerable examples carry a concise transcript-grounded reference answer alongside the question. Generator evaluation uses frozen cached transcript segments as factual evidence and DeepEval metrics to score faithfulness, relevance, and alignment. Pipeline evaluation also needs indexed Qdrant transcripts. The number of provider calls depends on the selected DeepEval metrics. Scores are heuristic; a person must review claim support and citation entailment. Run draft examples deliberately with `--include-draft`, and review their labels before using their scores as benchmark results.

## Recommended next phases

### 1. Build a trustworthy golden set

- Label at least 20 answerable questions per representative playlist with the correct video and timestamp range.
- Add off-topic and in-playlist-but-uncovered questions for refusal checks.
- Record alternate acceptable videos or time ranges when the lecture repeats a topic.
- Compare Hit@K, MRR and refusal accuracy before changing ranking weights.

### 2. Expand generated-answer review

- Add more answer cases from each playlist and review generated reports with a person.
- Check factual support, citation correctness, timestamp precision and correct refusal separately.
- Test prompt injection in transcripts and follow-up history.
- Do not use citation presence alone as proof that every sentence is supported.

### 3. Improve language coverage

- The seed set now contains five Hinglish queries with transcript-checked expected video/time labels. Add Hindi-script queries only after reviewing suitable Hindi-captioned source videos; the current cached examples have English captions and do not measure Hindi-caption retrieval.
- Use the per-query-language metrics to measure English and Hinglish separately; grow each language slice before drawing conclusions.
- Compare candidate multilingual embeddings and rerankers against the same golden set before changing defaults.
- The configured cross-encoder defaults to `Xenova/ms-marco-MiniLM-L-6-v2`, an English MS MARCO reranker. Treat Hinglish results as a model coverage risk and compare multilingual candidates before changing defaults.
- Keep licensing, model size, first-query latency and re-embedding requirements in the decision.

### 4. Scale durable ingestion

- SQLite now stores jobs and per-video states, attempts, errors, and chunk counts. Active work recovers after API restart; users can pause/resume jobs and retry individual failures.
- The worker intentionally processes one video at a time to bound pressure on YouTube and local CPU. Benchmark a configurable worker pool only after separating model/Qdrant capacity and adding provider rate limits.
- Interactive search/chat now registers priority before retrieval. The active video finishes, then queued background work waits while interactive JIT uses the shared transcript slot.
- SQLite leases now prevent multiple API processes sharing the same local database from processing the same queue item. Keep one API process for safe JIT transcript locking; multi-host deployment still needs a shared database/queue and distributed per-video locks.

### 5. Add GraphRAG only when evidence calls for it

The existing per-video summaries and topic tags are a simpler first routing layer. Add a graph only when users need relationship queries across videos that profiles and transcript retrieval cannot answer, and evaluate graph routing against the same golden questions.

## Working conventions

- Treat transcripts as the source of truth; profiles and titles are routing metadata.
- Keep expensive model loading lazy and expose its configured/loaded/fallback state in health diagnostics.
- Avoid silently changing embeddings or thresholds without checking the evaluation report.
- Keep large-playlist durability deferred until explicitly resumed; improve retrieval and answer grounding first.
