"""Playlist registration, durable ingestion jobs, and queue controls."""

import logging
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from api.schemas import IngestRequest
from src.vector_store import get_vector_store

logger = logging.getLogger("yt_rag.api")
router = APIRouter(prefix="/api", tags=["ingestion"])


@router.get("/videos")
def get_indexed_videos(
    collection_name: str = Query(default="yt_videos", min_length=1, max_length=128, pattern=r"^[A-Za-z0-9_-]+$"),
    limit: int = Query(default=1000, ge=1, le=1000),
):
    """List registered playlist videos and their transcription states."""
    try:
        videos = get_vector_store().list_videos(collection_name=collection_name, limit=limit)
        return {"collection_name": collection_name, "count": len(videos), "videos": videos}
    except Exception as exc:
        logger.exception("list_videos_failed")
        raise HTTPException(status_code=500, detail="Failed to list videos") from exc


@router.post("/ingest")
def ingest_url(request: IngestRequest):
    """Register a video or playlist and start its durable indexing work."""
    try:
        return get_vector_store().ingest_youtube_url(
            url=request.url,
            collection_name=request.collection_name,
            videos_collection=request.videos_collection,
            target_words=request.target_words,
            overlap_words=request.overlap_words,
            force_playlist=request.force_playlist,
            deep_ingest=request.deep_ingest,
        )
    except Exception as exc:
        logger.exception("ingest_url_failed")
        raise HTTPException(status_code=500, detail="Failed to ingest the YouTube URL") from exc


@router.get("/ingest/status")
def get_background_ingest_status():
    try:
        return get_vector_store().get_background_ingest_status()
    except Exception as exc:
        logger.exception("ingestion_status_failed")
        raise HTTPException(status_code=500, detail="Failed to fetch ingestion status") from exc


@router.get("/ingest/jobs")
def get_ingestion_jobs(limit: int = Query(default=20, ge=1, le=100)):
    try:
        return {"jobs": get_vector_store().list_ingestion_jobs(limit=limit)}
    except Exception as exc:
        logger.exception("list_ingestion_jobs_failed")
        raise HTTPException(status_code=500, detail="Failed to list ingestion jobs") from exc


@router.get("/ingest/jobs/{job_id}")
def get_ingestion_job(job_id: str):
    try:
        job = get_vector_store().get_ingestion_job(job_id)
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
):
    try:
        store = get_vector_store()
        if store.get_ingestion_job(job_id) is None:
            raise HTTPException(status_code=404, detail="Ingestion job not found")
        retried = store.retry_failed_ingestion(job_id, video_id)
        return {"retried": retried, "job": store.get_ingestion_job(job_id)}
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("retry_ingestion_job_failed")
        raise HTTPException(status_code=500, detail="Failed to retry ingestion job") from exc


@router.post("/ingest/resume")
def resume_background_ingestion():
    try:
        store = get_vector_store()
        resumed = store.resume_background_ingest()
        return {"resumed": resumed, "status": store.get_background_ingest_status()}
    except Exception as exc:
        logger.exception("resume_ingestion_failed")
        raise HTTPException(status_code=500, detail="Failed to resume ingestion") from exc


@router.post("/ingest/stop")
def stop_background_ingestion():
    try:
        store = get_vector_store()
        stopped = store.stop_background_ingest(reason="manual_user_stop")
        return {"stopped": stopped, "status": store.get_background_ingest_status()}
    except Exception as exc:
        logger.exception("pause_ingestion_failed")
        raise HTTPException(status_code=500, detail="Failed to pause ingestion") from exc
