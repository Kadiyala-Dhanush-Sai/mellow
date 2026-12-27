"""Conversational AI chat router powered by the LangGraph StateGraph workflow."""

from __future__ import annotations

from fastapi import APIRouter, Header, Request

from app.config import Settings
from app.models.schemas import ChatRequest, ChatResponse, ErrorResponse
from app.routers.sessions import extract_session_token
from app.services.access_control import verify_deployment_access
from app.services.errors import LiveAIDisabledError
from app.services.rate_limiter import SlidingWindowRateLimiter

router = APIRouter(prefix="/api/v1", tags=["Chat"])


@router.post(
    "/chat",
    response_model=ChatResponse,
    responses={
        401: {"model": ErrorResponse},
        404: {"model": ErrorResponse},
        409: {"model": ErrorResponse},
        422: {"model": ErrorResponse},
        429: {"model": ErrorResponse},
        502: {"model": ErrorResponse},
        503: {"model": ErrorResponse},
    },
    summary="Send a message through Mellow's layered safety + LangGraph workflow",
)
async def chat(
    payload: ChatRequest,
    request: Request,
    x_session_token: str | None = Header(default=None, alias="X-Session-Token"),
    authorization: str | None = Header(default=None, alias="Authorization"),
    x_access_code: str | None = Header(default=None, alias="X-Access-Code"),
) -> ChatResponse:
    """Execute the explicit LangGraph conversation workflow without logging message content."""
    verify_deployment_access(request, x_access_code)

    settings: Settings = request.app.state.settings
    if (
        payload.mode == "live"
        and not request.app.state.allow_live_without_key
        and not settings.mellow_allow_live_ai
    ):
        raise LiveAIDisabledError()

    limiter: SlidingWindowRateLimiter = request.app.state.rate_limiter
    client_host = request.client.host if request.client else "unknown"
    limiter.check(f"ip:{client_host}")

    token = extract_session_token(x_session_token, authorization)
    graph = request.app.state.conversation_graph

    result = await graph.ainvoke(
        {
            "session_id": payload.session_id,
            "session_token": token,
            "expected_mode": payload.mode,
            "raw_message": payload.message,
            "language_override": payload.language,
            "support_intent": payload.support_intent,
        }
    )
    return result["response"]
