"""Liveness, readiness, and API discovery routes."""

import logging
import os

from fastapi import APIRouter, HTTPException

from src.vector_store import get_vector_store

logger = logging.getLogger("yt_rag.api")
router = APIRouter(tags=["health"])


@router.get("/")
def root():
    return {
        "message": "YouTube Playlist RAG Assistant API is online",
        "docs": "/docs",
        "endpoints": [
            "/api/health", "/api/ready", "/api/videos", "/api/ingest",
            "/api/ingest/status", "/api/ingest/jobs", "/api/ingest/jobs/{job_id}",
            "/api/ingest/jobs/{job_id}/retry", "/api/ingest/resume", "/api/ingest/stop",
            "/api/search", "/api/chat",
        ],
    }


@router.get("/api/health")
def health_check():
    try:
        store = get_vector_store()
        collections = store.client.get_collections().collections
        ingestion = store.get_background_ingest_status()
        diagnostics = store.get_runtime_diagnostics()
        reranker_status = diagnostics["reranker_status"]
        gemini_model = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")
        return {
            "status": "healthy",
            "qdrant_target": diagnostics["qdrant_target"],
            "embedding_model": diagnostics["embedding_model"],
            "vector_dimension": diagnostics["vector_dimension"],
            "collections": [collection.name for collection in collections],
            "reranker": {"model": diagnostics["reranker_model"], "status": reranker_status},
            "llm": {
                "provider": "gemini",
                "model": gemini_model,
                "configured": bool(os.getenv("GEMINI_API_KEY")),
            },
            "ingestion": {
                "worker_alive": ingestion.get("worker_alive", False),
                "is_running": ingestion.get("is_running", False),
                "is_paused": ingestion.get("is_paused", False),
                "job_id": ingestion.get("job_id"),
                "current_video": ingestion.get("current_video"),
                "completed": ingestion.get("completed", 0),
                "total": ingestion.get("total", 0),
            },
        }
    except Exception:
        logger.exception("health_check_failed")
        return {"status": "degraded", "error": "A required service could not be reached"}


@router.get("/api/ready")
def readiness_check():
    """Readiness probe for Qdrant; unlike liveness, this requires the data store."""
    try:
        store = get_vector_store()
        store.client.get_collections()
        return {"status": "ready", "qdrant_target": store.target_url}
    except Exception as exc:
        logger.exception("readiness_check_failed")
        raise HTTPException(status_code=503, detail="Vector database is unavailable") from exc
