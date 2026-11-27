"""Neon PostgreSQL helpers for per-user library ownership and access scoping."""

from contextlib import contextmanager
import os
import threading
from typing import Any, Dict, Iterator, List, Optional
import uuid

_POOL_LOCK = threading.Lock()
_POOL: Any = None


def get_database_url() -> str:
    return os.getenv("DATABASE_URL", "").strip()


def is_postgres_configured() -> bool:
    return bool(get_database_url())


def get_pg_pool():
    """Lazily create a shared psycopg connection pool when DATABASE_URL is configured."""
    global _POOL
    db_url = get_database_url()
    if not db_url:
        raise RuntimeError("DATABASE_URL is not configured")
    if _POOL is not None:
        return _POOL
    with _POOL_LOCK:
        if _POOL is None:
            from psycopg_pool import ConnectionPool

            _POOL = ConnectionPool(
                conninfo=db_url,
                min_size=0,
                max_size=6,
                kwargs={"connect_timeout": 10},
            )
    return _POOL


@contextmanager
def pg_connection() -> Iterator[Any]:
    pool = get_pg_pool()
    with pool.connection() as conn:
        yield conn


def record_user_source(
    user_id: str,
    source_type: str,
    youtube_id: str,
    source_url: str,
    title: Optional[str] = None,
    playlist_id: Optional[str] = None,
) -> None:
    """Associate an ingested video or playlist with a user's Neon library."""
    if not is_postgres_configured() or not user_id or not youtube_id:
        return
    with pg_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO user_sources (
                    id, user_id, source_type, youtube_id, playlist_id, source_url, title
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (user_id, source_type, youtube_id)
                DO UPDATE SET
                    source_url = EXCLUDED.source_url,
                    playlist_id = COALESCE(EXCLUDED.playlist_id, user_sources.playlist_id),
                    title = COALESCE(EXCLUDED.title, user_sources.title)
                """,
                (
                    str(uuid.uuid4()),
                    user_id,
                    source_type,
                    youtube_id,
                    playlist_id,
                    source_url,
                    title,
                ),
            )
        conn.commit()


def get_user_scope(user_id: str) -> Dict[str, List[str]]:
    """Fetch all YouTube video and playlist IDs owned by the given user."""
    if not is_postgres_configured():
        return {"video_ids": [], "playlist_ids": []}
    from psycopg.rows import dict_row

    with pg_connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(
                """
                SELECT source_type, youtube_id, playlist_id
                FROM user_sources
                WHERE user_id = %s
                """,
                (user_id,),
            )
            rows = cur.fetchall()

    video_ids: List[str] = []
    playlist_ids: List[str] = []
    for row in rows:
        source_type = row["source_type"]
        youtube_id = row["youtube_id"]
        playlist_id = row["playlist_id"]
        if source_type == "playlist":
            playlist_ids.append(youtube_id)
        elif source_type == "video":
            video_ids.append(youtube_id)
            if playlist_id and playlist_id != "standalone":
                playlist_ids.append(playlist_id)

    return {
        "video_ids": list(dict.fromkeys(video_ids)),
        "playlist_ids": list(dict.fromkeys(playlist_ids)),
    }


def user_can_access(
    scope: Dict[str, List[str]],
    *,
    video_id: Optional[str] = None,
    playlist_id: Optional[str] = None,
    video_playlist_id: Optional[str] = None,
) -> bool:
    """Verify whether a requested video or playlist belongs to the user's library."""
    allowed_videos = set(scope.get("video_ids", []))
    allowed_playlists = set(scope.get("playlist_ids", []))
    if playlist_id and playlist_id != "standalone":
        if playlist_id not in allowed_playlists:
            return False
    if video_id:
        if video_id in allowed_videos:
            return True
        if video_playlist_id and video_playlist_id in allowed_playlists:
            return True
        return False
    return True
