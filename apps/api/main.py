"""Application factory and cross-cutting FastAPI configuration."""

import logging
import os
import re
import time
from contextlib import asynccontextmanager
from uuid import uuid4

import uvicorn
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from src.config import load_environment

logger = logging.getLogger("yt_rag.api")


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Start durable ingestion recovery and release its worker on shutdown."""
    from src.vector_store import get_vector_store

    store = get_vector_store()
    try:
        yield
    finally:
        store.shutdown_ingestion_queue()


def create_app() -> FastAPI:
    """Build the HTTP application and attach its route groups and middleware."""
    load_environment()
    from api.routers import health, ingestion, retrieval

    application = FastAPI(
        title="YouTube Playlist RAG API",
        description=(
            "API for indexing YouTube playlists and answering questions with "
            "timestamped transcript evidence."
        ),
        version="0.3.0",
        lifespan=lifespan,
    )

    allowed_origins = [
        "http://localhost:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001",
        os.getenv("CORS_ORIGIN", ""),
    ]
    application.add_middleware(
        CORSMiddleware,
        allow_origins=[origin for origin in allowed_origins if origin],
        allow_credentials=True,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization", "X-Request-ID"],
    )

    @application.middleware("http")
    async def request_context(request: Request, call_next):
        """Attach request IDs and log timing without recording user content."""
        supplied_id = request.headers.get("X-Request-ID", "")[:128]
        request_id = (
            supplied_id
            if re.fullmatch(r"[A-Za-z0-9_-]{1,128}", supplied_id)
            else str(uuid4())
        )
        started = time.perf_counter()
        try:
            response = await call_next(request)
        except Exception:
            logger.exception("request_failed request_id=%s path=%s", request_id, request.url.path)
            raise

        response.headers["X-Request-ID"] = request_id
        logger.info(
            "request_complete request_id=%s method=%s path=%s status=%s duration_ms=%.1f",
            request_id,
            request.method,
            request.url.path,
            response.status_code,
            (time.perf_counter() - started) * 1000,
        )
        return response

    application.include_router(health.router)
    application.include_router(ingestion.router)
    application.include_router(retrieval.router)
    return application


app = create_app()


if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
