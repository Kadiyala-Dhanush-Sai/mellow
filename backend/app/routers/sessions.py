"""Session lifecycle router: create, update emotional context, and delete ephemeral sessions."""

from __future__ import annotations

from fastapi import APIRouter, Header, Request, status

from app.config import Settings
from app.models.schemas import (
    CreateSessionRequest,
    CreateSessionResponse,
    DeleteSessionResponse,
    EmotionConfirmationRequest,
    EmotionConfirmationResponse,
    ErrorResponse,
    SessionMode,
)
from app.services.access_control import verify_deployment_access
from app.services.errors import LiveAIDisabledError, LiveAINotConfiguredError
from app.services.rate_limiter import SlidingWindowRateLimiter
from app.services.sessions import SessionStore

router = APIRouter(prefix="/api/v1/sessions", tags=["Sessions"])


def extract_session_token(
    x_session_token: str | None = None,
    authorization: str | None = None,
) -> str | None:
    """Extract bearer token from X-Session-Token or Authorization header."""
    if x_session_token and x_session_token.strip():
        return x_session_token.strip()
    if authorization and authorization.lower().startswith("bearer "):
        return authorization[7:].strip()
    return None


def _client_key(request: Request) -> str:
    host = request.client.host if request.client else "unknown"
    return f"ip:{host}"


@router.post(
    "",
    response_model=CreateSessionResponse,
    status_code=status.HTTP_201_CREATED,
    responses={
        429: {"model": ErrorResponse},
        503: {"model": ErrorResponse},
    },
    summary="Create an isolated ephemeral conversation session",
)
async def create_session(
    payload: CreateSessionRequest,
    request: Request,
    x_access_code: str | None = Header(default=None, alias="X-Access-Code"),
) -> CreateSessionResponse:
    """Create a new demo or live session with a cryptographically secure bearer token."""
    verify_deployment_access(request, x_access_code)

    limiter: SlidingWindowRateLimiter = request.app.state.rate_limiter
    limiter.check(_client_key(request))

    settings: Settings = request.app.state.settings
    store: SessionStore = request.app.state.session_store

    mode: SessionMode = (
        payload.mode if payload.mode is not None else ("demo" if settings.mellow_demo_mode else "live")
    )

    if mode == "live" and not request.app.state.allow_live_without_key:
        if not settings.mellow_allow_live_ai:
            raise LiveAIDisabledError()
        if not settings.is_gemini_configured:
            raise LiveAINotConfiguredError()

    record, token = store.create_session(
        mode=mode,
        language=payload.language,
        region=payload.region,
        initial_moods=payload.initial_moods,
    )
    is_demo = record.mode == "demo"
    notice = (
        "Demo Mode session created. Responses are deterministic prototype replies, NOT live AI."
        if is_demo
        else "Live AI session created. API failures will never silently fall back to Demo Mode."
    )
    return CreateSessionResponse(
        session_id=record.session_id,
        session_token=token,
        mode=record.mode,
        is_demo=is_demo,
        language=record.language,
        region=record.region,
        initial_emotions=list(record.active_emotions.values()),
        expires_at=record.expires_at,
        notice=notice,
    )


@router.post(
    "/{session_id}/emotions",
    response_model=EmotionConfirmationResponse,
    responses={
        401: {"model": ErrorResponse},
        404: {"model": ErrorResponse},
    },
    summary="Explicitly confirm, correct, or dismiss emotion hypotheses",
)
async def update_emotions(
    session_id: str,
    payload: EmotionConfirmationRequest,
    request: Request,
    x_session_token: str | None = Header(default=None, alias="X-Session-Token"),
    authorization: str | None = Header(default=None, alias="Authorization"),
    x_access_code: str | None = Header(default=None, alias="X-Access-Code"),
) -> EmotionConfirmationResponse:
    """Only explicit user actions here can produce `user_confirmed` emotion states."""
    verify_deployment_access(request, x_access_code)
    store: SessionStore = request.app.state.session_store
    token = extract_session_token(x_session_token, authorization)
    snapshot = store.update_emotional_context(
        session_id=session_id,
        token=token,
        confirmed_emotions=payload.confirmed_emotions,
        dismissed_emotions=payload.dismissed_emotions,
        corrected_emotions=payload.corrected_emotions,
        possible_trigger=payload.possible_trigger,
        support_intent=payload.support_intent,
    )
    return EmotionConfirmationResponse(
        session_id=snapshot.session_id,
        active_emotions=list(snapshot.active_emotions),
        possible_trigger=snapshot.possible_trigger,
        support_intent=snapshot.support_intent,
        message="Updated your emotional context for this session.",
    )


@router.delete(
    "/{session_id}",
    response_model=DeleteSessionResponse,
    responses={
        401: {"model": ErrorResponse},
        404: {"model": ErrorResponse},
    },
    summary="Delete an ephemeral session and wipe its conversation memory",
)
async def delete_session(
    session_id: str,
    request: Request,
    x_session_token: str | None = Header(default=None, alias="X-Session-Token"),
    authorization: str | None = Header(default=None, alias="Authorization"),
    x_access_code: str | None = Header(default=None, alias="X-Access-Code"),
) -> DeleteSessionResponse:
    """Authenticate session ownership and permanently delete the session."""
    verify_deployment_access(request, x_access_code)
    store: SessionStore = request.app.state.session_store
    token = extract_session_token(x_session_token, authorization)
    store.delete_session(session_id=session_id, token=token)
    return DeleteSessionResponse(
        session_id=session_id,
        deleted=True,
        message="Session and ephemeral conversation memory deleted.",
    )
