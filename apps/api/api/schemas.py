"""Validated request models for the public HTTP API."""

import os
import re
from urllib.parse import parse_qs, urlsplit
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from src.constants import DEFAULT_TRANSCRIPTS_COLLECTION, DEFAULT_VIDEOS_COLLECTION


def _allow_custom_collections() -> bool:
    return os.getenv("ALLOW_CUSTOM_COLLECTIONS", "false").strip().lower() in {
        "1", "true", "yes", "on"
    }


def _validate_collection_name(value: str, expected_default: Optional[str] = None) -> str:
    value = value.strip()
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,128}", value):
        raise ValueError("Collection names may contain only letters, numbers, underscores, and hyphens")
    if expected_default and not _allow_custom_collections() and value != expected_default:
        raise ValueError(f"Custom collections are disabled; expected '{expected_default}'")
    return value


def _validate_video_id(value: Optional[str]) -> Optional[str]:
    if value is not None and not re.fullmatch(r"[A-Za-z0-9_-]{11}", value.strip()):
        raise ValueError("video_id must be an 11-character YouTube video ID")
    return value.strip() if value is not None else None


def _validate_playlist_id(value: Optional[str]) -> Optional[str]:
    if value is not None and not re.fullmatch(r"[A-Za-z0-9_-]{1,128}", value.strip()):
        raise ValueError("playlist_id contains invalid characters")
    return value.strip() if value is not None else None


def _validate_youtube_url(value: str) -> str:
    value = value.strip()
    if re.fullmatch(r"[A-Za-z0-9_-]{11}", value):
        return f"https://www.youtube.com/watch?v={value}"

    try:
        parsed = urlsplit(value)
        host = (parsed.hostname or "").lower().rstrip(".")
        port = parsed.port
    except ValueError as exc:
        raise ValueError("Enter a valid YouTube URL") from exc

    allowed_hosts = {"youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be"}
    if parsed.scheme != "https" or host not in allowed_hosts or parsed.username or parsed.password or port not in (None, 443):
        raise ValueError("URL must use HTTPS and point to youtube.com or youtu.be")

    path = parsed.path.rstrip("/")
    video_id = parse_qs(parsed.query).get("v", [""])[0]
    playlist_id = parse_qs(parsed.query).get("list", [""])[0]
    video_path = any(
        path.startswith(prefix) and re.fullmatch(r"[A-Za-z0-9_-]{11}", path[len(prefix):])
        for prefix in ("/shorts/", "/embed/", "/live/")
    )
    short_link = host == "youtu.be" and bool(re.fullmatch(r"/[A-Za-z0-9_-]{11}", path))
    watch_link = path == "/watch" and bool(re.fullmatch(r"[A-Za-z0-9_-]{11}", video_id))
    playlist_link = path == "/playlist" and bool(re.fullmatch(r"[A-Za-z0-9_-]{10,128}", playlist_id))
    if not (video_path or short_link or watch_link or playlist_link):
        raise ValueError("URL must identify a YouTube video or playlist")
    return value


class CollectionRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    collection_name: str = Field(
        default=DEFAULT_TRANSCRIPTS_COLLECTION,
        description="Qdrant collection for transcript chunks",
    )
    videos_collection: str = Field(
        default=DEFAULT_VIDEOS_COLLECTION,
        description="Qdrant collection for video metadata",
    )

    @field_validator("collection_name")
    @classmethod
    def validate_transcript_collection(cls, value: str) -> str:
        return _validate_collection_name(value, DEFAULT_TRANSCRIPTS_COLLECTION)

    @field_validator("videos_collection")
    @classmethod
    def validate_videos_collection(cls, value: str) -> str:
        return _validate_collection_name(value, DEFAULT_VIDEOS_COLLECTION)


class ScopedRequest(CollectionRequest):
    video_id: Optional[str] = Field(default=None, description="Optional YouTube video filter")
    playlist_id: Optional[str] = Field(default=None, description="Optional YouTube playlist filter")

    @field_validator("video_id")
    @classmethod
    def validate_video(cls, value: Optional[str]) -> Optional[str]:
        return _validate_video_id(value)

    @field_validator("playlist_id")
    @classmethod
    def validate_playlist(cls, value: Optional[str]) -> Optional[str]:
        return _validate_playlist_id(value)


class IngestRequest(CollectionRequest):
    url: str = Field(..., min_length=11, max_length=2048, description="YouTube video or playlist URL")
    target_words: int = Field(default=180, ge=50, le=1000, description="Target word count per chunk")
    overlap_words: int = Field(default=35, ge=0, le=200, description="Word overlap between chunks")
    force_playlist: bool = Field(default=False, description="Force playlist processing when the URL contains list=")
    deep_ingest: bool = Field(default=False, description="Queue all playlist videos for background indexing")

    @field_validator("url")
    @classmethod
    def validate_url(cls, value: str) -> str:
        return _validate_youtube_url(value)

    @model_validator(mode="after")
    def validate_overlap(self) -> "IngestRequest":
        if self.overlap_words >= self.target_words:
            raise ValueError("overlap_words must be smaller than target_words")
        return self


class SearchRequest(ScopedRequest):
    query: str = Field(..., min_length=1, max_length=1000, description="Search query")
    limit: int = Field(default=5, ge=1, le=50, description="Maximum result count")
    score_threshold: Optional[float] = Field(default=None, ge=0.0, le=1.0, description="Minimum cosine similarity")
    enable_jit: bool = Field(default=True, description="Fetch transcripts for likely unindexed videos")


class ChatHistoryMessage(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=1200)


class ChatRequest(ScopedRequest):
    question: str = Field(..., min_length=1, max_length=1000, description="Question about indexed lecture transcripts")
    top_k: int = Field(default=5, ge=1, le=20, description="Number of transcript chunks to retrieve")
    min_score: float = Field(default=0.50, ge=0.0, le=1.0, description="Minimum transcript evidence score")
    enable_jit: bool = Field(default=True, description="Fetch transcripts for likely unindexed videos")
    chat_history: List[ChatHistoryMessage] = Field(default_factory=list, max_length=8)

    @model_validator(mode="after")
    def limit_history_payload(self) -> "ChatRequest":
        if sum(len(message.content) for message in self.chat_history) > 4000:
            raise ValueError("Combined chat history must be 4000 characters or fewer")
        return self
