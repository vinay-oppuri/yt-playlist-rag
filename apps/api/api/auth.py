"""Better Auth JWT verification using cached JWKS public keys."""

from dataclasses import dataclass
from functools import lru_cache
import logging
import os
from typing import Optional

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt
from jwt import PyJWKClient

logger = logging.getLogger("yt_rag.auth")
_bearer_scheme = HTTPBearer(auto_error=False)


@dataclass(frozen=True)
class AuthenticatedUser:
    """Verified identity extracted from a Better Auth JWT."""

    user_id: str
    email: Optional[str] = None
    name: Optional[str] = None


def is_auth_required() -> bool:
    """Require JWT authentication unless explicitly disabled for local testing."""
    raw = os.getenv("AUTH_REQUIRED", "true").strip().lower()
    return raw not in {"0", "false", "no", "off"}


def _jwks_url() -> str:
    explicit = os.getenv("BETTER_AUTH_JWKS_URL", "").strip()
    if explicit:
        return explicit
    base = os.getenv("BETTER_AUTH_URL", "").strip().rstrip("/")
    return f"{base}/api/auth/jwks" if base else ""


@lru_cache(maxsize=4)
def _get_jwk_client(jwks_url: str) -> PyJWKClient:
    return PyJWKClient(jwks_url, cache_keys=True, lifespan=300)


def verify_jwt_token(token: str) -> AuthenticatedUser:
    """Validate signature, expiry, issuer, and audience of a Better Auth JWT."""
    jwks_url = _jwks_url()
    if not jwks_url:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication provider JWKS URL is not configured",
        )

    issuer = os.getenv("BETTER_AUTH_ISSUER", "").strip() or os.getenv("BETTER_AUTH_URL", "").strip() or None
    audience = os.getenv("BETTER_AUTH_AUDIENCE", "yt-rag-api").strip() or None

    try:
        signing_key = _get_jwk_client(jwks_url).get_signing_key_from_jwt(token)
        decode_kwargs = {
            "algorithms": ["EdDSA", "RS256", "ES256"],
            "options": {"require": ["exp", "sub"]},
        }
        if issuer:
            decode_kwargs["issuer"] = issuer
        if audience:
            decode_kwargs["audience"] = audience
        else:
            decode_kwargs["options"]["verify_aud"] = False

        payload = jwt.decode(token, signing_key.key, **decode_kwargs)
    except jwt.ExpiredSignatureError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token has expired",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc
    except jwt.PyJWKClientError as exc:
        logger.warning("jwks_fetch_failed url=%s error=%s", jwks_url, exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to fetch authentication verification keys",
        ) from exc
    except jwt.InvalidTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    user_id = str(payload.get("sub") or "").strip()
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token missing subject",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return AuthenticatedUser(
        user_id=user_id,
        email=payload.get("email"),
        name=payload.get("name"),
    )


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(_bearer_scheme),
) -> AuthenticatedUser:
    """FastAPI dependency returning the authenticated user or failing closed."""
    if not is_auth_required():
        return AuthenticatedUser(user_id=os.getenv("DEV_USER_ID", "dev-local-user"))

    if credentials is None or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Bearer authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return verify_jwt_token(credentials.credentials)
