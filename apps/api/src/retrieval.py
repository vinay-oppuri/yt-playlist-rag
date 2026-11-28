"""Hybrid transcript retrieval, reranking, and contextual expansion."""

import os
import re
import time
import uuid
from typing import Any, Dict, List, Optional

from qdrant_client import models

from src.constants import (
    DEFAULT_PROFILES_COLLECTION,
    DEFAULT_TRANSCRIPTS_COLLECTION,
    DEFAULT_VIDEOS_COLLECTION,
)

RRF_RANK_CONSTANT = 60
_QUERY_STOPWORDS = {
    "a", "about", "an", "and", "are", "as", "at", "be", "by", "can", "do",
    "does", "explain", "for", "from", "how", "i", "in", "is", "it", "me",
    "of", "on", "or", "please", "tell", "that", "the", "this", "to", "was",
    "what", "when", "where", "which", "who", "why", "with", "you",
    # Remove common Hinglish/Hindi filler while preserving technical terms.
    "aap", "ab", "acha", "aur", "batao", "bhi", "but", "hai", "hain", "hoga",
    "hogi", "hote", "hoti", "hum", "iska", "iske", "isko", "ka", "kab",
    "kaha", "kaise", "kar", "kare", "karen", "karna", "karo", "ke", "ki", "kya",
    "kyu", "kyun", "mein", "me", "mera", "meri", "mere", "mujhe", "nahi", "nahin",
    "par", "samjhao", "se", "toh", "tum", "uska", "uske", "usko", "wala",
    "wali", "wale", "ya", "ye", "yaha", "wo", "woh",
}


def _query_terms(text: str) -> List[str]:
    """Normalize a query into useful exact-match terms for hybrid retrieval."""
    return [
        term for term in re.findall(r"[\w'-]+", text.lower())
        if len(term) > 1 and term not in _QUERY_STOPWORDS
    ]


def _normalized_rrf(rank: Optional[int]) -> float:
    """Return a reciprocal-rank score normalized so rank one equals one."""
    if rank is None or rank < 1:
        return 0.0
    return (RRF_RANK_CONSTANT + 1) / (RRF_RANK_CONSTANT + rank)


def _diversify_results(
    candidates: List[Dict[str, Any]],
    limit: int,
    relevance_weight: float = 0.82,
) -> List[Dict[str, Any]]:
    """Use lexical MMR to avoid returning several nearly identical windows."""
    remaining = list(candidates)
    selected: List[Dict[str, Any]] = []
    token_cache = {
        id(item): set(_query_terms(str(item.get("body") or item.get("text") or "")))
        for item in remaining
    }

    while remaining and len(selected) < limit:
        best_item = None
        best_score = float("-inf")
        for item in remaining:
            terms = token_cache[id(item)]
            redundancy = 0.0
            for chosen in selected:
                chosen_terms = token_cache[id(chosen)]
                union = terms | chosen_terms
                if union:
                    redundancy = max(redundancy, len(terms & chosen_terms) / len(union))
            relevance = float(item.get("rerank_score", item.get("confidence_score", 0.0)))
            mmr_score = relevance_weight * relevance - (1.0 - relevance_weight) * redundancy
            if mmr_score > best_score:
                best_item = item
                best_score = mmr_score
        if best_item is None:
            break
        best_item["diversity_score"] = round(best_score, 4)
        selected.append(best_item)
        remaining = [item for item in remaining if item is not best_item]
    return selected


def _build_scope_filter(
    allowed_video_ids: Optional[List[str]] = None,
    allowed_playlist_ids: Optional[List[str]] = None,
) -> tuple[bool, Optional[models.Filter]]:
    """Build a Qdrant filter restricting queries to a user's owned videos/playlists.

    Returns (is_empty_scope, optional_filter). When both allow-lists are None,
    retrieval runs unscoped (used by offline evaluation). When at least one is
    provided, an empty union short-circuits retrieval to no results.
    """
    if allowed_video_ids is None and allowed_playlist_ids is None:
        return False, None

    should_conditions: List[Any] = []
    video_list = [vid for vid in (allowed_video_ids or []) if vid]
    playlist_list = [pid for pid in (allowed_playlist_ids or []) if pid]
    if video_list:
        should_conditions.append(
            models.FieldCondition(
                key="video_id",
                match=models.MatchAny(any=video_list),
            )
        )
    if playlist_list:
        should_conditions.append(
            models.FieldCondition(
                key="playlist_id",
                match=models.MatchAny(any=playlist_list),
            )
        )
    if not should_conditions:
        return True, None
    return False, models.Filter(should=should_conditions)


def _resolve_profiles_collection(
    collection_name: str, profiles_collection: Optional[str] = None
) -> str:
    """Choose the profile collection matching the target transcript collection."""
    if profiles_collection:
        return profiles_collection
    if collection_name == DEFAULT_TRANSCRIPTS_COLLECTION:
        return DEFAULT_PROFILES_COLLECTION
    return f"{collection_name}_profiles"


class RetrievalMixin:
    """Retrieval pipeline methods shared with the Qdrant-backed VectorStore."""

    def get_overview_chunks(
        self,
        collection_name: str = DEFAULT_TRANSCRIPTS_COLLECTION,
        videos_collection: str = DEFAULT_VIDEOS_COLLECTION,
        limit: int = 5,
        filter_video_id: Optional[str] = None,
        filter_playlist_id: Optional[str] = None,
        enable_jit: bool = True,
        interrupt_background_ingest: bool = True,
        allowed_video_ids: Optional[List[str]] = None,
        allowed_playlist_ids: Optional[List[str]] = None,
    ) -> List[Dict[str, Any]]:
        """Fetch representative transcript chunks for whole-video or playlist overview questions."""
        t_overview = time.perf_counter()
        empty_scope, scope_filter = _build_scope_filter(
            allowed_video_ids=allowed_video_ids,
            allowed_playlist_ids=allowed_playlist_ids,
        )
        if empty_scope:
            return []

        if interrupt_background_ingest:
            self.stop_background_ingest(reason="overview_query")

        self.ensure_collection(collection_name)

        t_jit = time.perf_counter()
        if enable_jit:
            if filter_playlist_id and filter_playlist_id != "standalone":
                self.reconcile_playlist_chunks(
                    playlist_id=filter_playlist_id,
                    transcripts_collection=collection_name,
                    videos_collection=videos_collection,
                )
            if filter_video_id:
                self.ensure_video_transcribed(
                    video_id=filter_video_id,
                    transcripts_collection=collection_name,
                    videos_collection=videos_collection,
                    playlist_id=filter_playlist_id,
                )
        print(
            f"[Overview Step] 1/2 JIT & scope check (video={filter_video_id or 'all'}, "
            f"jit={'on' if enable_jit else 'off'}) -> {(time.perf_counter() - t_jit) * 1000:.0f}ms",
            flush=True,
        )

        t_scroll = time.perf_counter()

        must_conditions: List[Any] = []
        if scope_filter is not None:
            must_conditions.append(scope_filter)
        if filter_video_id:
            must_conditions.append(
                models.FieldCondition(
                    key="video_id",
                    match=models.MatchValue(value=filter_video_id),
                )
            )
        if filter_playlist_id and filter_playlist_id != "standalone":
            must_conditions.append(
                models.FieldCondition(
                    key="playlist_id",
                    match=models.MatchValue(value=filter_playlist_id),
                )
            )
        base_filter = models.Filter(must=must_conditions) if must_conditions else None

        chosen_payloads: List[Dict[str, Any]] = []
        target_count = max(1, limit)
        if filter_video_id:
            video_chunks: List[Dict[str, Any]] = []
            offset = None
            while len(video_chunks) < 512:
                page, offset = self.client.scroll(
                    collection_name=collection_name,
                    scroll_filter=base_filter,
                    limit=256,
                    offset=offset,
                    with_payload=True,
                    with_vectors=False,
                )
                video_chunks.extend(point.payload for point in page if point.payload)
                if offset is None or not page:
                    break
            video_chunks.sort(
                key=lambda payload: (
                    int(payload.get("chunk_index", 0)),
                    float(payload.get("start", 0.0)),
                )
            )
            if len(video_chunks) <= target_count:
                chosen_payloads = video_chunks
            else:
                # Always include the opening chunk(s) plus evenly spaced chunks across the lecture.
                indices = [0]
                if target_count >= 2:
                    indices.append(1)
                remaining = target_count - len(indices)
                if remaining > 0 and len(video_chunks) > 2:
                    span_start = 2
                    span_end = len(video_chunks) - 1
                    for step in range(remaining):
                        if remaining == 1:
                            idx = (span_start + span_end) // 2
                        else:
                            idx = span_start + round(step * (span_end - span_start) / (remaining - 1))
                        if idx not in indices:
                            indices.append(idx)
                chosen_payloads = [video_chunks[idx] for idx in sorted(set(indices))[:target_count]]
        else:
            opening_conditions = [
                *must_conditions,
                models.FieldCondition(
                    key="chunk_index",
                    range=models.Range(gte=0, lte=1),
                ),
            ]
            points, _ = self.client.scroll(
                collection_name=collection_name,
                scroll_filter=models.Filter(must=opening_conditions),
                limit=max(target_count * 4, 24),
                with_payload=True,
                with_vectors=False,
            )
            if not points:
                points, _ = self.client.scroll(
                    collection_name=collection_name,
                    scroll_filter=base_filter,
                    limit=max(target_count * 3, 15),
                    with_payload=True,
                    with_vectors=False,
                )
            by_video: Dict[str, List[Dict[str, Any]]] = {}
            for point in points:
                if not point.payload:
                    continue
                vid = str(point.payload.get("video_id") or "")
                by_video.setdefault(vid, []).append(point.payload)
            for payloads in by_video.values():
                payloads.sort(
                    key=lambda payload: (
                        int(payload.get("chunk_index", 0)),
                        float(payload.get("start", 0.0)),
                    )
                )
            round_idx = 0
            while len(chosen_payloads) < target_count:
                added = False
                for payloads in by_video.values():
                    if round_idx < len(payloads):
                        chosen_payloads.append(payloads[round_idx])
                        added = True
                        if len(chosen_payloads) >= target_count:
                            break
                if not added:
                    break
                round_idx += 1

        results: List[Dict[str, Any]] = []
        for payload in chosen_payloads:
            start_val = float(payload.get("start", 0.0))
            end_val = float(payload.get("end", start_val))
            link_sec_val = int(payload.get("link_sec", max(0, int(start_val) - 5)))
            text = str(payload.get("text", ""))
            body = str(payload.get("body", text))
            results.append(
                {
                    "score": 1.0,
                    "rerank_score": 1.0,
                    "confidence_score": 1.0,
                    "transcript_lexical_score": 0.0,
                    "title_lexical_score": 0.0,
                    "fusion_score": 1.0,
                    "bm25_score": 0.0,
                    "bm25_rank": None,
                    "profile_rank": None,
                    "chunk_id": payload.get("chunk_id"),
                    "text": text,
                    "body": body,
                    "start": start_val,
                    "end": end_val,
                    "link_sec": link_sec_val,
                    "timestamp": payload.get("timestamp") or f"{int(start_val // 60):02d}:{int(start_val % 60):02d}",
                    "duration": payload.get("duration", round(max(0.0, end_val - start_val), 2)),
                    "video_id": payload.get("video_id"),
                    "playlist_id": payload.get("playlist_id"),
                    "video_title": str(payload.get("video_title", "")),
                    "video_url": payload.get("video_url"),
                    "chunk_index": payload.get("chunk_index"),
                    "is_overview_chunk": True,
                }
            )
        print(
            f"[Overview Step] 2/2 Qdrant overview scroll -> {len(results)} chunks "
            f"in {(time.perf_counter() - t_scroll) * 1000:.0f}ms "
            f"(total {(time.perf_counter() - t_overview) * 1000:.0f}ms)",
            flush=True,
        )
        return results

    def _rerank_with_cross_encoder(
        self,
        query: str,
        candidates: List[Dict[str, Any]],
    ) -> List[Dict[str, Any]]:
        """Apply a local cross-encoder to the fused shortlist, with safe fallback."""
        if not candidates or not self._reranker_model_name or self._reranker_model_name.lower() == "none":
            return candidates

        with self._reranker_lock:
            if not self._reranker_attempted:
                self._reranker_attempted = True
                try:
                    from fastembed.rerank.cross_encoder import TextCrossEncoder

                    self._reranker = TextCrossEncoder(model_name=self._reranker_model_name)
                    print(f"[Reranker] Loaded local cross-encoder: {self._reranker_model_name}")
                except Exception as exc:
                    print(f"[Reranker] Could not load {self._reranker_model_name}; using rank fusion: {exc}")
                    self._reranker = None
            if self._reranker is None:
                return candidates

            documents = [
                f"Title: {item.get('video_title', '')}\nTranscript: {item.get('body', '')[:3000]}"
                for item in candidates
            ]
            try:
                scores = list(self._reranker.rerank(query, documents, batch_size=16))
            except Exception as exc:
                print(f"[Reranker] Inference failed; using rank fusion: {exc}")
                return candidates

        if len(scores) != len(candidates):
            return candidates
        ranked = sorted(
            zip(candidates, scores),
            key=lambda pair: float(pair[1]),
            reverse=True,
        )
        for rank, (item, raw_score) in enumerate(ranked, start=1):
            item["cross_encoder_score"] = round(float(raw_score), 4)
            item["rerank_score"] = round(
                0.70 * _normalized_rrf(rank) + 0.30 * item["confidence_score"],
                4,
            )
        ranked.sort(key=lambda item: (item[0]["rerank_score"], item[0]["confidence_score"]), reverse=True)
        return [item for item, _ in ranked]

    def search(
        self,
        query: str,
        collection_name: str = DEFAULT_TRANSCRIPTS_COLLECTION,
        videos_collection: str = DEFAULT_VIDEOS_COLLECTION,
        limit: int = 5,
        score_threshold: Optional[float] = None,
        filter_video_id: Optional[str] = None,
        filter_playlist_id: Optional[str] = None,
        enable_jit: bool = True,
        interrupt_background_ingest: bool = True,
        allowed_video_ids: Optional[List[str]] = None,
        allowed_playlist_ids: Optional[List[str]] = None,
    ) -> List[Dict[str, Any]]:
        """
        Search Qdrant for transcript chunks relevant to the query using hybrid retrieval.
        Incorporates Hierarchical Two-Tier RAG:
        1. Interactive queries can pause background ingestion when requested.
        2. If filter_video_id is provided, ensures that video's transcript is loaded and chunked JIT.
        3. If no filter_video_id is provided, routes query against video titles in Tier 1
           and JIT-transcribes top matching unindexed videos before searching chunks.
        4. Returns matching chunks with relevance score, text, and timestamp links.
        """
        t_search_start = time.perf_counter()
        empty_scope, scope_filter = _build_scope_filter(
            allowed_video_ids=allowed_video_ids,
            allowed_playlist_ids=allowed_playlist_ids,
        )
        if empty_scope:
            return []

        # Interactive requests take priority over ingestion. Offline evaluation
        # can disable this so it never interrupts a user's active ingest job.
        if interrupt_background_ingest:
            self.stop_background_ingest(reason=f"query_search: {query[:30]}")

        self.ensure_collection(collection_name)

        t_jit = time.perf_counter()
        if enable_jit:
            if filter_playlist_id and filter_playlist_id != "standalone":
                self.reconcile_playlist_chunks(
                    playlist_id=filter_playlist_id,
                    transcripts_collection=collection_name,
                    videos_collection=videos_collection,
                )
            if filter_video_id:
                # Video-specific filter: JIT ingest this video if not already indexed
                self.ensure_video_transcribed(
                    video_id=filter_video_id,
                    transcripts_collection=collection_name,
                    videos_collection=videos_collection,
                    playlist_id=filter_playlist_id,
                )
            else:
                # Two-tier semantic routing across video titles
                try:
                    top_candidates = self.search_videos(
                        query=query,
                        collection_name=videos_collection,
                        limit=8 if filter_playlist_id else 4,
                        filter_playlist_id=filter_playlist_id,
                        allowed_video_ids=allowed_video_ids,
                        allowed_playlist_ids=allowed_playlist_ids,
                    )
                    # Filter candidates by playlist_id if scope is constrained to a specific playlist
                    if filter_playlist_id and filter_playlist_id != "standalone":
                        top_candidates = [c for c in top_candidates if c.get("playlist_id") == filter_playlist_id]

                    for idx, cand in enumerate(top_candidates[:4]):
                        score = cand.get("rerank_score", cand.get("score", 0.0))
                        is_transcribed = cand.get("is_transcribed", False)
                        # Route exact title matches as well as semantic title matches.
                        threshold = 0.20 if idx == 0 else 0.28
                        if score >= threshold and not is_transcribed:
                            print(
                                f"[Query JIT] Query '{query}' matched unindexed lecture '{cand.get('title')}' "
                                f"(relevance={score:.3f}). Fetching transcript and chunking on-demand...",
                                flush=True,
                            )
                            self.ensure_video_transcribed(
                                video_id=cand["video_id"],
                                title=cand.get("title"),
                                url=cand.get("url"),
                                transcripts_collection=collection_name,
                                videos_collection=videos_collection,
                                playlist_id=cand.get("playlist_id") or filter_playlist_id,
                            )
                except Exception as e:
                    print(f"[Two-Tier Routing] Note: {e}", flush=True)
        print(
            f"[Query Step] 1/6 Routing & JIT check (video={filter_video_id or 'all'}, "
            f"jit={'on' if enable_jit else 'off'}) -> {(time.perf_counter() - t_jit) * 1000:.0f}ms",
            flush=True,
        )

        t_profile = time.perf_counter()
        if filter_video_id:
            profile_candidates = []
            profile_ranks = {}
            print(
                "[Query Step] 2/6 Video profile lookup -> skipped (single-video filter)",
                flush=True,
            )
        else:
            profile_candidates = self.search_video_profiles(
                query=query,
                collection_name=_resolve_profiles_collection(collection_name),
                filter_playlist_id=filter_playlist_id,
                filter_video_id=filter_video_id,
                limit=12,
                allowed_video_ids=allowed_video_ids,
                allowed_playlist_ids=allowed_playlist_ids,
            )
            profile_ranks = {
                profile.get("video_id"): rank
                for rank, profile in enumerate(profile_candidates, start=1)
                if profile.get("video_id")
            }
            print(
                f"[Query Step] 2/6 Video profile lookup -> {len(profile_candidates)} profiles "
                f"in {(time.perf_counter() - t_profile) * 1000:.0f}ms",
                flush=True,
            )

        t_embed = time.perf_counter()
        query_vector = self.embed_query(query)
        print(
            f"[Query Step] 3/6 Embed query -> {(time.perf_counter() - t_embed) * 1000:.0f}ms",
            flush=True,
        )

        must_conditions: List[Any] = []
        if scope_filter is not None:
            must_conditions.append(scope_filter)
        if filter_video_id:
            must_conditions.append(
                models.FieldCondition(
                    key="video_id",
                    match=models.MatchValue(value=filter_video_id),
                )
            )
        if filter_playlist_id and filter_playlist_id != "standalone":
            must_conditions.append(
                models.FieldCondition(
                    key="playlist_id",
                    match=models.MatchValue(value=filter_playlist_id),
                )
            )

        query_filter = models.Filter(must=must_conditions) if must_conditions else None

        candidate_limit = min(max(limit * 5, 50), 200)
        t_dense = time.perf_counter()
        response = self.client.query_points(
            collection_name=collection_name,
            query=query_vector,
            query_filter=query_filter,
            limit=candidate_limit,
            with_payload=True,
        )
        dense_ms = (time.perf_counter() - t_dense) * 1000

        dense_rank_by_id = {
            str(point.id): rank for rank, point in enumerate(response.points, start=1)
        }
        candidate_points = {str(point.id): (point.payload or {}, float(point.score)) for point in response.points}
        dense_score_by_id = {
            str(point.id): float(point.score) for point in response.points
        }
        bm25_rank_by_id: Dict[str, int] = {}
        bm25_score_by_id: Dict[str, float] = {}
        bm25_query = " ".join(dict.fromkeys(_query_terms(query))) or query.strip()
        t_bm25 = time.perf_counter()
        try:
            bm25_response = self.client.query_points(
                collection_name=collection_name,
                query=models.TextQuery(text=bm25_query),
                using="body",
                query_filter=query_filter,
                limit=candidate_limit,
                with_payload=True,
            )
            bm25_rank_by_id = {
                str(point.id): rank for rank, point in enumerate(bm25_response.points, start=1)
            }
            bm25_score_by_id = {
                str(point.id): float(point.score) for point in bm25_response.points
            }
            for point in bm25_response.points:
                candidate_points.setdefault(str(point.id), (point.payload or {}, 0.0))
            missing_dense_ids = [
                str(point.id) for point in bm25_response.points
                if str(point.id) not in dense_score_by_id
            ]
            if missing_dense_ids:
                dense_rescore_filter = models.Filter(must=[
                    *must_conditions,
                    models.HasIdCondition(has_id=missing_dense_ids),
                ])
                dense_rescored = self.client.query_points(
                    collection_name=collection_name,
                    query=query_vector,
                    query_filter=dense_rescore_filter,
                    limit=len(missing_dense_ids),
                    with_payload=True,
                )
                for point in dense_rescored.points:
                    point_id = str(point.id)
                    dense_score_by_id[point_id] = float(point.score)
                    candidate_points[point_id] = (point.payload or {}, float(point.score))
        except Exception as exc:
            # Keep older/external Qdrant deployments usable while they upgrade;
            # dense and exact-token retrieval remain available as a fallback.
            print(f"[BM25] Text scoring unavailable for '{collection_name}': {exc}", flush=True)
        bm25_ms = (time.perf_counter() - t_bm25) * 1000

        t_lex = time.perf_counter()
        lexical_conditions = list(must_conditions)
        lexical_points = self._lexical_candidates(
            collection_name, "body", query, candidate_limit, lexical_conditions
        )
        title_points = self._lexical_candidates(
            collection_name, "video_title", query, candidate_limit, lexical_conditions
        )
        lexical_points.update({point_id: point for point_id, point in title_points.items() if point_id not in lexical_points})
        lex_ms = (time.perf_counter() - t_lex) * 1000
        print(
            f"[Query Step] 4/6 Qdrant search -> dense={len(dense_rank_by_id)} ({dense_ms:.0f}ms), "
            f"bm25={len(bm25_rank_by_id)} ({bm25_ms:.0f}ms), lexical={len(lexical_points)} ({lex_ms:.0f}ms)",
            flush=True,
        )
        query_terms = set(_query_terms(query))
        lexical_coverage_by_id = {}
        for point_id, point in lexical_points.items():
            candidate_points.setdefault(point_id, (point.payload or {}, 0.0))
            payload = point.payload or {}
            indexed_terms = set(_query_terms(
                f"{payload.get('video_title', '')} {payload.get('body', payload.get('text', ''))}"
            ))
            lexical_coverage_by_id[point_id] = len(query_terms & indexed_terms) / max(1, len(query_terms))
        lexical_rank_by_id = {
            point_id: rank
            for rank, (point_id, _) in enumerate(
                sorted(lexical_coverage_by_id.items(), key=lambda item: item[1], reverse=True),
                start=1,
            )
        }
        profile_rank_by_chunk_id = {
            point_id: profile_ranks[payload.get("video_id")]
            for point_id, (payload, _) in candidate_points.items()
            if payload.get("video_id") in profile_ranks
        }

        results: List[Dict[str, Any]] = []
        for payload, initial_semantic_score in candidate_points.values():
            start_val = float(payload.get("start", 0.0))
            end_val = float(payload.get("end", 0.0))
            link_sec_val = int(payload.get("link_sec", max(0, int(start_val) - 5)))
            text = str(payload.get("text", ""))
            body = str(payload.get("body", text))
            title = str(payload.get("video_title", ""))
            # Lightweight second-stage reranking: reward exact transcript and title
            # term matches while retaining the dense cosine score as the dominant signal.
            # Keep title matches useful for candidate ordering, but never let a
            # title/profile match satisfy the transcript evidence cutoff.
            transcript_tokens = set(_query_terms(body))
            lexical = len(query_terms & transcript_tokens) / max(1, len(query_terms))
            routing_tokens = set(_query_terms(title))
            routing_lexical = len(query_terms & routing_tokens) / max(1, len(query_terms))
            point_id = str(uuid.uuid5(uuid.NAMESPACE_DNS, str(payload.get("chunk_id", ""))))
            semantic_score = dense_score_by_id.get(point_id, initial_semantic_score)
            dense_rank = dense_rank_by_id.get(point_id)
            lexical_rank = lexical_rank_by_id.get(point_id)
            profile_rank = profile_rank_by_chunk_id.get(point_id)
            bm25_rank = bm25_rank_by_id.get(point_id)
            channels = [
                (0.45, dense_rank_by_id),
                (0.35, bm25_rank_by_id),
                (0.10, lexical_rank_by_id),
                (0.10, profile_rank_by_chunk_id),
            ]
            active_weight = sum(weight for weight, ranks in channels if ranks)
            fusion_score = sum(
                weight * _normalized_rrf(ranks.get(point_id))
                for weight, ranks in channels if ranks
            ) / max(active_weight, 1e-9)
            # Keep an absolute relevance score for confidence cutoffs; rank fusion
            # alone must not make an irrelevant top result look confident.
            # Confidence is based only on the transcript chunk itself. Video
            # profiles help order candidates but are not answer evidence.
            confidence_score = 0.65 * semantic_score + 0.35 * lexical
            rerank_score = 0.65 * fusion_score + 0.35 * confidence_score
            if score_threshold is not None and semantic_score < score_threshold and confidence_score < score_threshold:
                continue
            results.append(
                {
                    "score": round(semantic_score, 4),
                    "rerank_score": round(rerank_score, 4),
                    "confidence_score": round(confidence_score, 4),
                    "transcript_lexical_score": round(lexical, 4),
                    "title_lexical_score": round(routing_lexical, 4),
                    "fusion_score": round(fusion_score, 4),
                    "bm25_score": round(bm25_score_by_id.get(point_id, 0.0), 4),
                    "bm25_rank": bm25_rank,
                    "profile_rank": profile_rank,
                    "chunk_id": payload.get("chunk_id"),
                    "text": text,
                    "body": body,
                    "start": start_val,
                    "end": end_val,
                    "link_sec": link_sec_val,
                    "timestamp": payload.get("timestamp") or f"{int(start_val // 60):02d}:{int(start_val % 60):02d}",
                    "duration": payload.get("duration", round(max(0.0, end_val - start_val), 2)),
                    "video_id": payload.get("video_id"),
                    "playlist_id": payload.get("playlist_id"),
                    "video_title": title,
                    "video_url": payload.get("video_url"),
                    "chunk_index": payload.get("chunk_index"),
                }
            )
        results.sort(key=lambda item: (item["fusion_score"], item["confidence_score"]), reverse=True)
        rerank_candidate_limit = min(max(limit * 3, 15), 60)
        t_rerank = time.perf_counter()
        shortlist = results[:rerank_candidate_limit]
        reranked = self._rerank_with_cross_encoder(query, shortlist)
        rerank_ms = (time.perf_counter() - t_rerank) * 1000
        print(
            f"[Query Step] 5/6 Cross-encoder rerank ({self._reranker_model_name or 'none'}) "
            f"-> {len(shortlist)} candidates in {rerank_ms:.0f}ms",
            flush=True,
        )
        t_mmr = time.perf_counter()
        diversified = _diversify_results(reranked, limit)
        print(
            f"[Query Step] 6/6 MMR diversify -> {len(diversified)} hits in "
            f"{(time.perf_counter() - t_mmr) * 1000:.0f}ms "
            f"(total search {(time.perf_counter() - t_search_start) * 1000:.0f}ms)",
            flush=True,
        )
        return diversified

    def expand_neighbors(
        self,
        seeds: List[Dict[str, Any]],
        collection_name: str = DEFAULT_TRANSCRIPTS_COLLECTION,
        max_seeds: int = 2,
        neighbors_each_side: int = 1,
        filter_video_id: Optional[str] = None,
        filter_playlist_id: Optional[str] = None,
        allowed_video_ids: Optional[List[str]] = None,
        allowed_playlist_ids: Optional[List[str]] = None,
    ) -> List[Dict[str, Any]]:
        """Fetch a small timestamped context window around the best retrieved chunks."""
        empty_scope, scope_filter = _build_scope_filter(
            allowed_video_ids=allowed_video_ids,
            allowed_playlist_ids=allowed_playlist_ids,
        )
        if empty_scope:
            return []
        expanded: Dict[str, Dict[str, Any]] = {}
        seed_ids = {str(seed.get("chunk_id")) for seed in seeds if seed.get("chunk_id")}
        chosen_seeds = [seed for seed in seeds if seed.get("video_id") and seed.get("chunk_index") is not None][:max_seeds]
        for seed in chosen_seeds:
            center = int(seed["chunk_index"])
            low = max(0, center - neighbors_each_side)
            high = center + neighbors_each_side
            conditions: List[Any] = [
                models.FieldCondition(
                    key="video_id",
                    match=models.MatchValue(value=seed["video_id"]),
                ),
                models.FieldCondition(
                    key="chunk_index",
                    range=models.Range(gte=low, lte=high),
                ),
            ]
            if scope_filter is not None:
                conditions.append(scope_filter)
            if filter_video_id:
                conditions.append(models.FieldCondition(
                    key="video_id", match=models.MatchValue(value=filter_video_id)
                ))
            if filter_playlist_id and filter_playlist_id != "standalone":
                conditions.append(models.FieldCondition(
                    key="playlist_id", match=models.MatchValue(value=filter_playlist_id)
                ))
            neighbor_filter = models.Filter(must=conditions)
            try:
                points, _ = self.client.scroll(
                    collection_name=collection_name,
                    scroll_filter=neighbor_filter,
                    limit=(neighbors_each_side * 2) + 1,
                    with_payload=True,
                    with_vectors=False,
                )
            except Exception as exc:
                print(f"[Neighbor expansion] Could not load context for {seed.get('chunk_id')}: {exc}")
                continue

            adjacent = sorted(
                (point for point in points if point.payload),
                key=lambda point: int((point.payload or {}).get("chunk_index", center)),
            )
            for point in adjacent:
                payload = point.payload or {}
                chunk_id = str(payload.get("chunk_id") or point.id)
                chunk_index = int(payload.get("chunk_index", center))
                if chunk_id in seed_ids or abs(chunk_index - center) > neighbors_each_side:
                    continue
                if chunk_id in expanded:
                    continue
                start = float(payload.get("start", 0.0))
                expanded[chunk_id] = {
                    "score": 0.0,
                    "rerank_score": 0.0,
                    "confidence_score": 0.0,
                    "transcript_lexical_score": 0.0,
                    "fusion_score": 0.0,
                    "chunk_id": payload.get("chunk_id"),
                    "text": payload.get("text", ""),
                    "body": payload.get("body", payload.get("text", "")),
                    "start": start,
                    "end": float(payload.get("end", start)),
                    "link_sec": int(payload.get("link_sec", max(0, int(start) - 5))),
                    "timestamp": payload.get("timestamp"),
                    "duration": payload.get("duration"),
                    "video_id": payload.get("video_id"),
                    "playlist_id": payload.get("playlist_id"),
                    "video_title": payload.get("video_title"),
                    "video_url": payload.get("video_url"),
                    "chunk_index": chunk_index,
                    "is_neighbor": True,
                    "neighbor_of_chunk_id": seed.get("chunk_id"),
                }
        return sorted(expanded.values(), key=lambda hit: (hit.get("video_id") or "", hit.get("chunk_index", 0)))
