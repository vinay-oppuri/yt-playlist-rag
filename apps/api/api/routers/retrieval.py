"""Transcript search and grounded lecture Q&A routes."""

from contextlib import nullcontext
import logging
from typing import Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException

from api.auth import AuthenticatedUser, get_current_user
from api.schemas import ChatRequest, SearchRequest
from src.generator import generate_answer
from src.user_library import get_user_scope, is_postgres_configured, user_can_access
from src.vector_store import VectorStore, get_vector_store

logger = logging.getLogger("yt_rag.api")
router = APIRouter(prefix="/api", tags=["retrieval"])


def _resolve_user_retrieval_scope(
    store: VectorStore,
    user_id: str,
    *,
    video_id: Optional[str],
    playlist_id: Optional[str],
    videos_collection: str,
) -> Dict[str, Optional[List[str]]]:
    """Enforce library ownership when Postgres scoping is configured."""
    if not is_postgres_configured():
        return {"allowed_video_ids": None, "allowed_playlist_ids": None}

    scope = get_user_scope(user_id)
    video_playlist_id = (
        store.get_video_playlist_id(video_id, videos_collection=videos_collection)
        if video_id
        else None
    )
    if not user_can_access(
        scope,
        video_id=video_id,
        playlist_id=playlist_id,
        video_playlist_id=video_playlist_id,
    ):
        raise HTTPException(
            status_code=403,
            detail="Requested video or playlist is not in your library",
        )
    return {
        "allowed_video_ids": scope["video_ids"],
        "allowed_playlist_ids": scope["playlist_ids"],
    }


@router.post("/search")
def search_transcripts(
    request: SearchRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    """Search timestamped transcript excerpts without stopping playlist ingestion."""
    try:
        store = get_vector_store()
        scope_args = _resolve_user_retrieval_scope(
            store,
            current_user.user_id,
            video_id=request.video_id,
            playlist_id=request.playlist_id,
            videos_collection=request.videos_collection,
        )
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
                allowed_video_ids=scope_args["allowed_video_ids"],
                allowed_playlist_ids=scope_args["allowed_playlist_ids"],
            )
        return {
            "query": request.query,
            "collection_name": request.collection_name,
            "count": len(hits),
            "results": hits,
        }
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("transcript_search_failed")
        raise HTTPException(status_code=500, detail="Transcript search failed") from exc


@router.post("/chat")
@router.post("/ask", include_in_schema=False)
def chat_with_lectures(
    request: ChatRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    """Answer from transcript excerpts with validated timestamp citations."""
    try:
        store = get_vector_store()
        scope_args = _resolve_user_retrieval_scope(
            store,
            current_user.user_id,
            video_id=request.video_id,
            playlist_id=request.playlist_id,
            videos_collection=request.videos_collection,
        )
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
            allowed_video_ids=scope_args["allowed_video_ids"],
            allowed_playlist_ids=scope_args["allowed_playlist_ids"],
        )
        return {"question": request.question, **result}
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("chat_generation_failed")
        raise HTTPException(status_code=500, detail="Chat generation failed") from exc
