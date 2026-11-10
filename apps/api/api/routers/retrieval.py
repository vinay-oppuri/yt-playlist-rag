"""Transcript search and grounded lecture Q&A routes."""

import logging
from contextlib import nullcontext

from fastapi import APIRouter, HTTPException

from api.schemas import ChatRequest, SearchRequest
from src.generator import generate_answer
from src.vector_store import get_vector_store

logger = logging.getLogger("yt_rag.api")
router = APIRouter(prefix="/api", tags=["retrieval"])


@router.post("/search")
def search_transcripts(request: SearchRequest):
    """Search timestamped transcript excerpts without stopping playlist ingestion."""
    try:
        store = get_vector_store()
        priority = store.prioritize_interactive_retrieval() if request.enable_jit else nullcontext()
        with priority:
            hits = store.search(
                query=request.query,
                collection_name=request.collection_name,
                videos_collection=request.videos_collection,
                limit=request.limit,
                score_threshold=request.score_threshold,
                filter_video_id=request.video_id,
                filter_playlist_id=request.playlist_id,
                enable_jit=request.enable_jit,
                interrupt_background_ingest=False,
            )
        return {
            "query": request.query,
            "collection_name": request.collection_name,
            "count": len(hits),
            "results": hits,
        }
    except Exception as exc:
        logger.exception("transcript_search_failed")
        raise HTTPException(status_code=500, detail="Transcript search failed") from exc


@router.post("/chat")
@router.post("/ask", include_in_schema=False)
def chat_with_lectures(request: ChatRequest):
    """Answer from transcript excerpts with validated timestamp citations."""
    try:
        result = generate_answer(
            question=request.question,
            collection_name=request.collection_name,
            videos_collection=request.videos_collection,
            top_k=request.top_k,
            min_score=request.min_score,
            filter_video_id=request.video_id,
            filter_playlist_id=request.playlist_id,
            enable_jit=request.enable_jit,
            chat_history=[message.model_dump() for message in request.chat_history],
            interrupt_background_ingest=False,
        )
        return {"question": request.question, **result}
    except Exception as exc:
        logger.exception("chat_generation_failed")
        raise HTTPException(status_code=500, detail="Chat generation failed") from exc
