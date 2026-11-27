"""Tests for Better Auth JWT verification, tenant scoping, and collection locking."""

from datetime import datetime, timedelta, timezone
from pathlib import Path
from types import SimpleNamespace
import sys

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from fastapi import HTTPException
import jwt
import pytest

API_ROOT = Path(__file__).resolve().parent.parent
if str(API_ROOT) not in sys.path:
    sys.path.insert(0, str(API_ROOT))

from api import auth as auth_module
from api.schemas import ChatRequest, CollectionRequest, SearchRequest
from src.ingestion_queue import IngestionQueue
from src.retrieval import _build_scope_filter
from src.user_library import get_user_scope, user_can_access


def test_verify_jwt_token_eddsa(monkeypatch):
    private_key = Ed25519PrivateKey.generate()
    public_key = private_key.public_key()

    monkeypatch.setenv("BETTER_AUTH_JWKS_URL", "http://localhost:3000/api/auth/jwks")
    monkeypatch.setenv("BETTER_AUTH_ISSUER", "http://localhost:3000")
    monkeypatch.setenv("BETTER_AUTH_AUDIENCE", "yt-rag-api")

    class _FakeJwkClient:
        def get_signing_key_from_jwt(self, _token: str):
            return SimpleNamespace(key=public_key)

    monkeypatch.setattr(auth_module, "_get_jwk_client", lambda _url: _FakeJwkClient())

    token = jwt.encode(
        {
            "sub": "user_123",
            "email": "ada@example.com",
            "name": "Ada",
            "iss": "http://localhost:3000",
            "aud": "yt-rag-api",
            "exp": datetime.now(timezone.utc) + timedelta(minutes=10),
        },
        private_key,
        algorithm="EdDSA",
    )

    user = auth_module.verify_jwt_token(token)
    assert user.user_id == "user_123"
    assert user.email == "ada@example.com"
    assert user.name == "Ada"


def test_verify_jwt_token_rejects_expired(monkeypatch):
    private_key = Ed25519PrivateKey.generate()
    public_key = private_key.public_key()

    monkeypatch.setenv("BETTER_AUTH_JWKS_URL", "http://localhost:3000/api/auth/jwks")
    monkeypatch.setenv("BETTER_AUTH_ISSUER", "http://localhost:3000")
    monkeypatch.setenv("BETTER_AUTH_AUDIENCE", "yt-rag-api")
    monkeypatch.setattr(
        auth_module,
        "_get_jwk_client",
        lambda _url: SimpleNamespace(get_signing_key_from_jwt=lambda _t: SimpleNamespace(key=public_key)),
    )

    expired = jwt.encode(
        {
            "sub": "user_123",
            "iss": "http://localhost:3000",
            "aud": "yt-rag-api",
            "exp": datetime.now(timezone.utc) - timedelta(minutes=1),
        },
        private_key,
        algorithm="EdDSA",
    )

    with pytest.raises(HTTPException) as exc:
        auth_module.verify_jwt_token(expired)
    assert exc.value.status_code == 401


def test_get_current_user_requires_bearer_by_default(monkeypatch):
    monkeypatch.delenv("AUTH_REQUIRED", raising=False)
    with pytest.raises(HTTPException) as exc:
        auth_module.get_current_user(credentials=None)
    assert exc.value.status_code == 401


def test_collection_lock_blocks_arbitrary_collections(monkeypatch):
    monkeypatch.setenv("ALLOW_CUSTOM_COLLECTIONS", "false")
    req = CollectionRequest()
    assert req.collection_name == "yt_transcripts"
    assert req.videos_collection == "yt_videos"

    with pytest.raises(ValueError):
        SearchRequest(query="hello", collection_name="other_tenant_collection")

    with pytest.raises(ValueError):
        ChatRequest(question="hello", videos_collection="other_videos")


def test_scope_filter_and_user_access():
    empty, flt = _build_scope_filter(None, None)
    assert empty is False and flt is None

    empty, flt = _build_scope_filter([], [])
    assert empty is True and flt is None

    empty, flt = _build_scope_filter(["vid12345678"], ["PL123"])
    assert empty is False and flt is not None
    assert len(flt.should) == 2

    scope = {"video_ids": ["vid12345678"], "playlist_ids": ["PL_OWNED"]}
    assert user_can_access(scope, video_id="vid12345678") is True
    assert user_can_access(scope, video_id="vid99999999", video_playlist_id="PL_OWNED") is True
    assert user_can_access(scope, video_id="vid99999999", video_playlist_id="PL_OTHER") is False
    assert user_can_access(scope, playlist_id="PL_OTHER") is False


def test_ingestion_queue_sqlite_scopes_jobs_by_user(tmp_path):
    db_file = tmp_path / "queue.sqlite3"
    queue = IngestionQueue(
        process_video=lambda item, job: {"status": "success", "chunks": 1},
        database_path=str(db_file),
    )
    queue.pause()
    try:
        job_a = queue.enqueue(
            [{"video_id": "dQw4w9WgXcQ", "title": "A"}],
            collection_name="yt_transcripts",
            videos_collection="yt_videos",
            target_words=180,
            overlap_words=35,
            playlist_id="PL_A",
            playlist_title="Playlist A",
            user_id="user_a",
        )
        job_b = queue.enqueue(
            [{"video_id": "A9Q0DrxgLrk", "title": "B"}],
            collection_name="yt_transcripts",
            videos_collection="yt_videos",
            target_words=180,
            overlap_words=35,
            playlist_id="PL_B",
            playlist_title="Playlist B",
            user_id="user_b",
        )
        assert [j["job_id"] for j in queue.list_jobs(user_id="user_a")] == [job_a]
        assert queue.get_job(job_b, user_id="user_a") is None
        assert queue.get_job(job_b, user_id="user_b") is not None
    finally:
        queue.shutdown()


def test_get_user_scope_uses_dict_row_safely(monkeypatch):
    from contextlib import contextmanager
    import src.user_library as user_library

    class _FakeCursor:
        def __init__(self, row_factory=None):
            self.row_factory = row_factory

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def execute(self, _sql, _params):
            return None

        def fetchall(self):
            return [
                {"source_type": "video", "youtube_id": "110negFs2-E", "playlist_id": None},
                {"source_type": "playlist", "youtube_id": "PL_TEST", "playlist_id": "PL_TEST"},
            ]

    class _FakeConn:
        def cursor(self, row_factory=None):
            return _FakeCursor(row_factory=row_factory)

    @contextmanager
    def _fake_pg_connection():
        yield _FakeConn()

    monkeypatch.setattr(user_library, "is_postgres_configured", lambda: True)
    monkeypatch.setattr(user_library, "pg_connection", _fake_pg_connection)

    scope = get_user_scope("user_123")
    assert scope == {"video_ids": ["110negFs2-E"], "playlist_ids": ["PL_TEST"]}
