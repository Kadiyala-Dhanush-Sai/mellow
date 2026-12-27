"""Ephemeral, isolated in-memory session manager, conversation memory, and emotional context.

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

from app.models.schemas import (
    ActivityFeedbackValue,
    EmotionHypothesis,
    LanguagePreference,
    SessionMode,
    SupportIntent,
)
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
    """In-memory session record including user-controlled emotional context."""

    session_id: str
    token_hash: str
    mode: SessionMode
    language: LanguagePreference
    region: str
    created_at: datetime
    expires_at: datetime
    history: list[ConversationTurn] = field(default_factory=list)
    active_emotions: dict[str, EmotionHypothesis] = field(default_factory=dict)
    dismissed_emotions: set[str] = field(default_factory=set)
    asked_confirmations: set[str] = field(default_factory=set)
    possible_trigger: str | None = None
    support_intent: SupportIntent | None = None
    accepted_activities: set[str] = field(default_factory=set)
    declined_activities: set[str] = field(default_factory=set)
    activity_feedback: dict[str, ActivityFeedbackValue] = field(default_factory=dict)


@dataclass(frozen=True)
class SessionSnapshot:
    """Immutable read-only copy passed into LangGraph to avoid cross-request races."""

    session_id: str
    mode: SessionMode
    language: LanguagePreference
    region: str
    history: tuple[ConversationTurn, ...]
    active_emotions: tuple[EmotionHypothesis, ...]
    dismissed_emotions: frozenset[str]
    asked_confirmations: frozenset[str]
    possible_trigger: str | None
    support_intent: SupportIntent | None
    accepted_activities: frozenset[str]
    declined_activities: frozenset[str]
    activity_feedback: tuple[tuple[str, ActivityFeedbackValue], ...]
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

    def _verify_record_locked(
        self,
        *,
        session_id: str,
        token: str | None,
        now: datetime,
        expected_mode: SessionMode | None = None,
    ) -> SessionRecord:
        if not token or not token.strip():
            raise SessionUnauthorizedError()
        self._prune_expired_locked(now)
        record = self._sessions.get(session_id)
        if record is None:
            if session_id in self._expired_ids:
                raise SessionExpiredError()
            raise SessionNotFoundError()
        if not hmac.compare_digest(record.token_hash, _hash_token(token.strip())):
            raise SessionUnauthorizedError()
        if expected_mode is not None and record.mode != expected_mode:
            raise SessionModeMismatchError()
        return record

    def create_session(
        self,
        *,
        mode: SessionMode,
        language: LanguagePreference = "auto",
        region: str = "IN",
        initial_moods: list[str] | None = None,
    ) -> tuple[SessionRecord, str]:
        """Create a new isolated session and return (record, plaintext_token)."""
        now = self._utcnow()
        session_id = f"mly_{secrets.token_urlsafe(18)}"
        token = secrets.token_urlsafe(32)
        active: dict[str, EmotionHypothesis] = {}
        for label in initial_moods or []:
            key = label.strip().lower()
            if key:
                active[key] = EmotionHypothesis(label=label.strip(), certainty="user_confirmed")
        record = SessionRecord(
            session_id=session_id,
            token_hash=_hash_token(token),
            mode=mode,
            language=language,
            region=region,
            created_at=now,
            expires_at=now + timedelta(seconds=self._ttl_seconds),
            active_emotions=active,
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
        now = self._utcnow()
        with self._lock:
            record = self._verify_record_locked(
                session_id=session_id,
                token=token,
                now=now,
                expected_mode=expected_mode,
            )
            return SessionSnapshot(
                session_id=record.session_id,
                mode=record.mode,
                language=record.language,
                region=record.region,
                history=tuple(record.history),
                active_emotions=tuple(record.active_emotions.values()),
                dismissed_emotions=frozenset(record.dismissed_emotions),
                asked_confirmations=frozenset(record.asked_confirmations),
                possible_trigger=record.possible_trigger,
                support_intent=record.support_intent,
                accepted_activities=frozenset(record.accepted_activities),
                declined_activities=frozenset(record.declined_activities),
                activity_feedback=tuple(record.activity_feedback.items()),
                expires_at=record.expires_at,
            )

    def append_turns(
        self,
        *,
        session_id: str,
        user_message: str,
        assistant_reply: str,
        language: LanguagePreference | None = None,
        support_intent: SupportIntent | None = None,
        asked_labels: list[str] | None = None,
        possible_trigger: str | None = None,
    ) -> int:
        """Append user/assistant turns and update lightweight ephemeral metadata."""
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
            if support_intent is not None:
                record.support_intent = support_intent
            if possible_trigger:
                record.possible_trigger = possible_trigger.strip()[:160]
            for label in asked_labels or []:
                norm = label.strip().lower()
                if norm:
                    record.asked_confirmations.add(norm)

            record.history.append(
                ConversationTurn(role="user", content=user_message, timestamp=now)
            )
            record.history.append(
                ConversationTurn(role="assistant", content=assistant_reply, timestamp=now)
            )
            if len(record.history) > self._max_history_messages:
                record.history = record.history[-self._max_history_messages :]

            return len(record.history)

    def update_emotional_context(
        self,
        *,
        session_id: str,
        token: str | None,
        confirmed_emotions: list[str],
        dismissed_emotions: list[str],
        corrected_emotions: list[str],
        possible_trigger: str | None = None,
        support_intent: SupportIntent | None = None,
    ) -> SessionSnapshot:
        """Apply explicit user confirmation, correction, or dismissal of emotions."""
        now = self._utcnow()
        with self._lock:
            record = self._verify_record_locked(
                session_id=session_id,
                token=token,
                now=now,
            )
            for label in dismissed_emotions:
                key = label.strip().lower()
                if key:
                    record.active_emotions.pop(key, None)
                    record.dismissed_emotions.add(key)
                    record.asked_confirmations.add(key)

            for label in confirmed_emotions:
                clean = label.strip()[:48]
                key = clean.lower()
                if key:
                    record.active_emotions[key] = EmotionHypothesis(
                        label=clean, certainty="user_confirmed"
                    )
                    record.dismissed_emotions.discard(key)
                    record.asked_confirmations.add(key)

            if corrected_emotions:
                # Replace active set with the user's explicit correction
                record.active_emotions.clear()
                for label in corrected_emotions:
                    clean = label.strip()[:48]
                    key = clean.lower()
                    if key:
                        record.active_emotions[key] = EmotionHypothesis(
                            label=clean, certainty="user_confirmed"
                        )
                        record.dismissed_emotions.discard(key)
                        record.asked_confirmations.add(key)

            if possible_trigger is not None:
                cleaned_trigger = possible_trigger.strip()[:160]
                record.possible_trigger = cleaned_trigger or None
            if support_intent is not None:
                record.support_intent = support_intent

            return SessionSnapshot(
                session_id=record.session_id,
                mode=record.mode,
                language=record.language,
                region=record.region,
                history=tuple(record.history),
                active_emotions=tuple(record.active_emotions.values()),
                dismissed_emotions=frozenset(record.dismissed_emotions),
                asked_confirmations=frozenset(record.asked_confirmations),
                possible_trigger=record.possible_trigger,
                support_intent=record.support_intent,
                accepted_activities=frozenset(record.accepted_activities),
                declined_activities=frozenset(record.declined_activities),
                activity_feedback=tuple(record.activity_feedback.items()),
                expires_at=record.expires_at,
            )

    def record_activity_decision(
        self,
        *,
        session_id: str,
        token: str | None,
        activity_id: str,
        decision: str,
    ) -> tuple[list[str], list[str]]:
        """Persist explicit user accept/decline of an activity in ephemeral memory."""
        now = self._utcnow()
        with self._lock:
            record = self._verify_record_locked(session_id=session_id, token=token, now=now)
            if decision == "decline":
                record.declined_activities.add(activity_id)
                record.accepted_activities.discard(activity_id)
            else:
                record.accepted_activities.add(activity_id)
                record.declined_activities.discard(activity_id)
            return sorted(record.accepted_activities), sorted(record.declined_activities)

    def record_activity_feedback(
        self,
        *,
        session_id: str,
        token: str | None,
        activity_id: str,
        feedback: ActivityFeedbackValue,
    ) -> None:
        """Store explicit user feedback ephemerally inside the current session."""
        now = self._utcnow()
        with self._lock:
            record = self._verify_record_locked(session_id=session_id, token=token, now=now)
            record.activity_feedback[activity_id] = feedback

    def delete_session(self, *, session_id: str, token: str | None) -> bool:
        """Authenticate and permanently remove a session and its memory."""
        now = self._utcnow()
        with self._lock:
            record = self._verify_record_locked(
                session_id=session_id,
                token=token,
                now=now,
            )
            record.history.clear()
            record.active_emotions.clear()
            record.dismissed_emotions.clear()
            record.asked_confirmations.clear()
            record.accepted_activities.clear()
            record.declined_activities.clear()
            record.activity_feedback.clear()
            del self._sessions[session_id]
            return True

    def clear_all(self) -> None:
        """Clear all sessions (used in tests)."""
        with self._lock:
            self._sessions.clear()
            self._expired_ids.clear()
