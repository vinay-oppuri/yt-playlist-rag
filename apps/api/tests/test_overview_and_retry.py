"""Tests for overview query handling, cutoff preservation, and Gemini retry helpers."""

from pathlib import Path
from types import SimpleNamespace
import sys

API_ROOT = Path(__file__).resolve().parent.parent
if str(API_ROOT) not in sys.path:
    sys.path.insert(0, str(API_ROOT))

import src.generator as generator
from src.retrieval import RetrievalMixin, _resolve_profiles_collection


def test_is_overview_query_matches_overview_and_typos_only():
    assert generator.is_overview_query("what is this vidoe about?") is True
    assert generator.is_overview_query("What is this video about?") is True
    assert generator.is_overview_query("Summarize this lecture") is True
    assert generator.is_overview_query("Give me an overview of this playlist") is True
    assert generator.is_overview_query("ye video kis bare mein hai?") is True
    assert generator.is_overview_query("tl;dr") is True

    # Topic-specific and off-topic questions must keep going through normal retrieval & cutoff.
    assert generator.is_overview_query("What is the capital of France?") is False
    assert generator.is_overview_query("What is the time complexity discussed in this lecture?") is False
    assert generator.is_overview_query("What does Pydantic help validate in Python?") is False


def test_resolve_profiles_collection_isolates_custom_eval_collections():
    assert _resolve_profiles_collection("yt_transcripts") == "yt_video_profiles"
    assert _resolve_profiles_collection("eval_yt_transcripts") == "eval_yt_transcripts_profiles"


def test_get_overview_chunks_spreads_single_video_chunks():
    class _FakeClient:
        def scroll(self, **_kwargs):
            points = [
                SimpleNamespace(
                    payload={
                        "chunk_id": f"vid_{i}",
                        "video_id": "ygXn5nV5qFc",
                        "video_title": "Python for AI",
                        "video_url": f"https://www.youtube.com/watch?v=ygXn5nV5qFc&t={i * 30}s",
                        "chunk_index": i,
                        "start": float(i * 30),
                        "end": float(i * 30 + 25),
                        "link_sec": i * 30,
                        "timestamp": f"00:{i * 30:02d}",
                        "body": f"Chunk {i} body text",
                        "text": f"Python for AI\n\nChunk {i} body text",
                    }
                )
                for i in range(10)
            ]
            return points, None

    class _FakeStore(RetrievalMixin):
        client = _FakeClient()

        def ensure_collection(self, _name: str) -> bool:
            return True

    chunks = _FakeStore().get_overview_chunks(
        filter_video_id="ygXn5nV5qFc",
        limit=5,
        enable_jit=False,
        interrupt_background_ingest=False,
    )
    assert [c["chunk_index"] for c in chunks] == [0, 1, 2, 6, 9]
    assert all(c["is_overview_chunk"] is True for c in chunks)


def test_generate_answer_answers_overview_query_with_citations(monkeypatch):
    overview_hit = {
        "score": 1.0,
        "confidence_score": 1.0,
        "chunk_id": "ygXn5nV5qFc_0",
        "text": "Python for AI\n\nIn this video we cover Python basics for AI.",
        "body": "In this video we cover Python basics for AI.",
        "start": 0.0,
        "end": 30.0,
        "link_sec": 0,
        "timestamp": "00:00",
        "video_id": "ygXn5nV5qFc",
        "video_title": "Python for AI - Full Beginner Course",
        "video_url": "https://www.youtube.com/watch?v=ygXn5nV5qFc&t=0s",
        "chunk_index": 0,
        "is_overview_chunk": True,
    }

    class _FakeStore:
        def stop_background_ingest(self, reason: str = ""):
            return True

        def prioritize_interactive_retrieval(self):
            from contextlib import nullcontext
            return nullcontext()

        def get_overview_chunks(self, **_kwargs):
            return [overview_hit]

        def search(self, **_kwargs):
            raise AssertionError("Overview query should use get_overview_chunks, not similarity search")

    monkeypatch.setattr(generator, "get_vector_store", lambda: _FakeStore())
    monkeypatch.setattr(
        generator,
        "dispatch_llm",
        lambda _sys, _prompt: ("This video introduces Python basics for AI [1].", "gemini", "gemini-2.5-flash"),
    )

    res = generator.generate_answer(
        question="what is this vidoe about?",
        filter_video_id="ygXn5nV5qFc",
        enable_jit=False,
        interrupt_background_ingest=False,
    )
    assert res["refused"] is False
    assert res["grounded"] is True
    assert len(res["citations"]) == 1
    assert res["citations"][0]["video_id"] == "ygXn5nV5qFc"


def test_generate_answer_refuses_overview_when_no_chunks_exist(monkeypatch):
    class _EmptyStore:
        def prioritize_interactive_retrieval(self):
            from contextlib import nullcontext
            return nullcontext()

        def get_overview_chunks(self, **_kwargs):
            return []

    monkeypatch.setattr(generator, "get_vector_store", lambda: _EmptyStore())
    res = generator.generate_answer(
        question="what is this vidoe about?",
        filter_video_id="ygXn5nV5qFc",
        enable_jit=False,
        interrupt_background_ingest=False,
    )
    assert res["refused"] is True
    assert res["answer"] == generator.REFUSAL_MESSAGE


def test_extract_retry_delay_seconds():
    exc = RuntimeError("429 RESOURCE_EXHAUSTED. Please retry in 9.698s. 'retryDelay': '9s'")
    assert generator._extract_retry_delay_seconds(exc) == 9.698
    assert generator._is_transient_gemini_error(exc) is True
    daily_exc = RuntimeError("429 RESOURCE_EXHAUSTED. GenerateRequestsPerDayPerProjectPerModel-FreeTier")
    assert generator._is_transient_gemini_error(daily_exc) is False


def test_filter_and_renumber_citations_expands_grouped_brackets():
    hits = [
        {"video_id": "v1", "video_title": "T1", "timestamp": "00:00", "link_sec": 0, "video_url": "u1", "score": 0.9, "body": "First excerpt"},
        {"video_id": "v1", "video_title": "T1", "timestamp": "00:30", "link_sec": 30, "video_url": "u2", "score": 0.8, "body": "Second excerpt"},
        {"video_id": "v1", "video_title": "T1", "timestamp": "01:00", "link_sec": 60, "video_url": "u3", "score": 0.7, "body": "Third excerpt"},
    ]
    text, citations = generator.filter_and_renumber_citations(
        "Python is taught for AI [1, 3]. Everything is practical [3].",
        hits,
    )
    assert text == "Python is taught for AI [1][2]. Everything is practical [2]."
    assert [c["start_sec"] for c in citations] == [0, 60]
