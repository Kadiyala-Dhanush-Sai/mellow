"""Ephemeral, isolated in-memory session manager and conversation memory.

Security properties:
- Cryptographically secure session IDs and tokens via `secrets.token_urlsafe`.
- Token hashes (SHA-256) stored in memory; verified with `hmac.compare_digest`.
- Strict mode isolation (`demo` vs `live`).
- Configurable TTL expiry; expired/deleted sessions are rejected immediately.
- Bounded conversation history per session; no cross-session leakage.
- Zero message content written to logs.
"""

from __future__ import annotations

import hashlib
import hmac
import secrets
import threading
from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta

from app.models.schemas import LanguagePreference, SessionMode
from app.services.errors import (
    SessionExpiredError,
    SessionModeMismatchError,
    SessionNotFoundError,
    SessionUnauthorizedError,
)


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


@dataclass(frozen=True)
class ConversationTurn:
    """Single ephemeral message stored in memory."""

    role: str  # "user" | "assistant"
    content: str
    timestamp: datetime


@dataclass
class SessionRecord:
    """In-memory session record."""

    session_id: str
    token_hash: str
    mode: SessionMode
    language: LanguagePreference
    region: str
    created_at: datetime
    expires_at: datetime
    history: list[ConversationTurn] = field(default_factory=list)


@dataclass(frozen=True)
class SessionSnapshot:
    """Immutable read-only copy passed into LangGraph to avoid cross-request races."""

    session_id: str
    mode: SessionMode
    language: LanguagePreference
    region: str
    history: tuple[ConversationTurn, ...]
    expires_at: datetime


class SessionStore:
    """Thread-safe ephemeral in-memory session store."""

    def __init__(self, ttl_seconds: int = 3600, max_history_messages: int = 20) -> None:
        self._ttl_seconds = ttl_seconds
        self._max_history_messages = max_history_messages
        self._lock = threading.RLock()
        self._sessions: dict[str, SessionRecord] = {}
        self._expired_ids: set[str] = set()

    def _utcnow(self) -> datetime:
        return datetime.now(UTC)

    def _prune_expired_locked(self, now: datetime) -> None:
        expired = [sid for sid, rec in self._sessions.items() if rec.expires_at <= now]
        for sid in expired:
            del self._sessions[sid]
            self._expired_ids.add(sid)

    def create_session(
        self,
        *,
        mode: SessionMode,
        language: LanguagePreference = "auto",
        region: str = "IN",
    ) -> tuple[SessionRecord, str]:
        """Create a new isolated session and return (record, plaintext_token)."""
        now = self._utcnow()
        session_id = f"mly_{secrets.token_urlsafe(18)}"
        token = secrets.token_urlsafe(32)
        record = SessionRecord(
            session_id=session_id,
            token_hash=_hash_token(token),
            mode=mode,
            language=language,
            region=region,
            created_at=now,
            expires_at=now + timedelta(seconds=self._ttl_seconds),
        )
        with self._lock:
            self._prune_expired_locked(now)
            self._sessions[session_id] = record
        return record, token

    def authenticate_snapshot(
        self,
        *,
        session_id: str,
        token: str | None,
        expected_mode: SessionMode | None = None,
    ) -> SessionSnapshot:
        """Validate ownership, expiry, and optional mode match, returning a snapshot."""
        if not token or not token.strip():
            raise SessionUnauthorizedError()

        now = self._utcnow()
        candidate_hash = _hash_token(token.strip())

        with self._lock:
            self._prune_expired_locked(now)
            record = self._sessions.get(session_id)
            if record is None:
                if session_id in self._expired_ids:
                    raise SessionExpiredError()
                raise SessionNotFoundError()

            if not hmac.compare_digest(record.token_hash, candidate_hash):
                raise SessionUnauthorizedError()

            if expected_mode is not None and record.mode != expected_mode:
                raise SessionModeMismatchError()

            return SessionSnapshot(
                session_id=record.session_id,
                mode=record.mode,
                language=record.language,
                region=record.region,
                history=tuple(record.history),
                expires_at=record.expires_at,
            )

    def append_turns(
        self,
        *,
        session_id: str,
        user_message: str,
        assistant_reply: str,
        language: LanguagePreference | None = None,
    ) -> int:
        """Append user and assistant turns, keeping history bounded."""
        now = self._utcnow()
        with self._lock:
            self._prune_expired_locked(now)
            record = self._sessions.get(session_id)
            if record is None:
                if session_id in self._expired_ids:
                    raise SessionExpiredError()
                raise SessionNotFoundError()

            if language is not None and language != "auto":
                record.language = language

            record.history.append(
                ConversationTurn(role="user", content=user_message, timestamp=now)
            )
            record.history.append(
                ConversationTurn(role="assistant", content=assistant_reply, timestamp=now)
            )
            if len(record.history) > self._max_history_messages:
                record.history = record.history[-self._max_history_messages :]

            return len(record.history)

    def delete_session(self, *, session_id: str, token: str | None) -> bool:
        """Authenticate and permanently remove a session and its memory."""
        if not token or not token.strip():
            raise SessionUnauthorizedError()

        now = self._utcnow()
        candidate_hash = _hash_token(token.strip())

        with self._lock:
            self._prune_expired_locked(now)
            record = self._sessions.get(session_id)
            if record is None:
                if session_id in self._expired_ids:
                    raise SessionExpiredError()
                raise SessionNotFoundError()

            if not hmac.compare_digest(record.token_hash, candidate_hash):
                raise SessionUnauthorizedError()

            record.history.clear()
            del self._sessions[session_id]
            return True

    def clear_all(self) -> None:
        """Clear all sessions (used in tests)."""
        with self._lock:
            self._sessions.clear()
            self._expired_ids.clear()
