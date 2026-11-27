"""Playlist registration, durable ingestion jobs, and queue controls."""

import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from api.auth import AuthenticatedUser, get_current_user
from api.schemas import IngestRequest
from src.constants import DEFAULT_VIDEOS_COLLECTION
from src.user_library import get_user_scope, is_postgres_configured, record_user_source
from src.vector_store import get_vector_store

logger = logging.getLogger("yt_rag.api")
router = APIRouter(prefix="/api", tags=["ingestion"])


def _persist_ingested_sources(user_id: str, url: str, result: dict) -> None:
    """Link newly ingested or already-indexed YouTube sources to the user's library."""
    if not is_postgres_configured() or not result.get("success"):
        return

    if result.get("is_playlist") and result.get("playlist_id"):
        record_user_source(
            user_id=user_id,
            source_type="playlist",
            youtube_id=str(result["playlist_id"]),
            source_url=url,
            title=result.get("playlist_title"),
            playlist_id=str(result["playlist_id"]),
        )
        return

    for item in result.get("details") or []:
        video_id = item.get("video_id")
        if video_id:
            record_user_source(
                user_id=user_id,
                source_type="video",
                youtube_id=str(video_id),
                source_url=url,
                title=item.get("title"),
                playlist_id=item.get("playlist_id"),
            )


@router.get("/videos")
def get_indexed_videos(
    collection_name: str = Query(
        default=DEFAULT_VIDEOS_COLLECTION,
        min_length=1,
        max_length=128,
        pattern=r"^[A-Za-z0-9_-]+$",
    ),
    limit: int = Query(default=1000, ge=1, le=1000),
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    """List registered playlist videos scoped to the authenticated user."""
    try:
        store = get_vector_store()
        if is_postgres_configured():
            scope = get_user_scope(current_user.user_id)
            videos = store.list_videos(
                collection_name=DEFAULT_VIDEOS_COLLECTION,
                limit=limit,
                allowed_video_ids=scope["video_ids"],
                allowed_playlist_ids=scope["playlist_ids"],
            )
        else:
            videos = store.list_videos(collection_name=collection_name, limit=limit)
        return {"collection_name": DEFAULT_VIDEOS_COLLECTION, "count": len(videos), "videos": videos}
    except Exception as exc:
        logger.exception("list_videos_failed")
        raise HTTPException(status_code=500, detail="Failed to list videos") from exc


@router.post("/ingest")
def ingest_url(
    request: IngestRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    """Register a video or playlist and start its durable indexing work."""
    try:
        result = get_vector_store().ingest_youtube_url(
            url=request.url,
            collection_name=request.collection_name,
            videos_collection=request.videos_collection,
            target_words=request.target_words,
            overlap_words=request.overlap_words,
            force_playlist=request.force_playlist,
            deep_ingest=request.deep_ingest,
            user_id=current_user.user_id,
        )
        _persist_ingested_sources(current_user.user_id, request.url, result)
        return result
    except Exception as exc:
        logger.exception("ingest_url_failed")
        raise HTTPException(status_code=500, detail="Failed to ingest the YouTube URL") from exc


@router.get("/ingest/status")
def get_background_ingest_status(
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    try:
        _ = current_user
        return get_vector_store().get_background_ingest_status()
    except Exception as exc:
        logger.exception("ingestion_status_failed")
        raise HTTPException(status_code=500, detail="Failed to fetch ingestion status") from exc


@router.get("/ingest/jobs")
def get_ingestion_jobs(
    limit: int = Query(default=20, ge=1, le=100),
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    try:
        user_filter = current_user.user_id if is_postgres_configured() else None
        return {"jobs": get_vector_store().list_ingestion_jobs(limit=limit, user_id=user_filter)}
    except Exception as exc:
        logger.exception("list_ingestion_jobs_failed")
        raise HTTPException(status_code=500, detail="Failed to list ingestion jobs") from exc


@router.get("/ingest/jobs/{job_id}")
def get_ingestion_job(
    job_id: str,
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    try:
        user_filter = current_user.user_id if is_postgres_configured() else None
        job = get_vector_store().get_ingestion_job(job_id, user_id=user_filter)
        if job is None:
            raise HTTPException(status_code=404, detail="Ingestion job not found")
        return job
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("get_ingestion_job_failed")
        raise HTTPException(status_code=500, detail="Failed to fetch ingestion job") from exc


@router.post("/ingest/jobs/{job_id}/retry")
def retry_ingestion_job(
    job_id: str,
    video_id: Optional[str] = Query(default=None, min_length=11, max_length=11, pattern=r"^[A-Za-z0-9_-]{11}$"),
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    try:
        store = get_vector_store()
        user_filter = current_user.user_id if is_postgres_configured() else None
        if store.get_ingestion_job(job_id, user_id=user_filter) is None:
            raise HTTPException(status_code=404, detail="Ingestion job not found")
        retried = store.retry_failed_ingestion(job_id, video_id)
        return {"retried": retried, "job": store.get_ingestion_job(job_id, user_id=user_filter)}
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("retry_ingestion_job_failed")
        raise HTTPException(status_code=500, detail="Failed to retry ingestion job") from exc


@router.post("/ingest/resume")
def resume_background_ingestion(
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    try:
        _ = current_user
        store = get_vector_store()
        resumed = store.resume_background_ingest()
        return {"resumed": resumed, "status": store.get_background_ingest_status()}
    except Exception as exc:
        logger.exception("resume_ingestion_failed")
        raise HTTPException(status_code=500, detail="Failed to resume ingestion") from exc


@router.post("/ingest/stop")
def stop_background_ingestion(
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    try:
        _ = current_user
        store = get_vector_store()
        stopped = store.stop_background_ingest(reason="manual_user_stop")
        return {"stopped": stopped, "status": store.get_background_ingest_status()}
    except Exception as exc:
        logger.exception("pause_ingestion_failed")
        raise HTTPException(status_code=500, detail="Failed to pause ingestion") from exc
