"""FastAPI application factory for Mellow Phase 2.

Security & privacy properties:
- Zero message content, credentials, prompts, or stack traces in API responses or logs.
- Safe exception mapping for all domain errors.
- Dependency injection via `create_app()` for deterministic unit/integration testing.
"""

from __future__ import annotations

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.agent.graph import build_conversation_graph
from app.config import Settings, get_settings
from app.routers import activities, chat, health, journal, sessions
from app.services.errors import MellowError, RateLimitExceededError
from app.services.gemini import ChatModelProtocol, GeminiClient
from app.services.rate_limiter import SlidingWindowRateLimiter
from app.services.sessions import SessionStore

logger = logging.getLogger("mellow")


def create_app(
    *,
    settings: Settings | None = None,
    model_override: ChatModelProtocol | None = None,
) -> FastAPI:
    """Create and configure the Mellow FastAPI application."""
    cfg = settings or get_settings()

    rate_limit_per_minute = cfg.rate_limit_per_minute
    app = FastAPI(
        title=cfg.app_name,
        version=cfg.app_version,
        description=(
            "Mellow — Emotion-aware conversational AI prototype with ephemeral sessions, "
            "layered safety screening, explicit Demo Mode, and LangGraph workflow."
        ),
        docs_url=None if cfg.is_production else "/docs",
        redoc_url=None if cfg.is_production else "/redoc",
        openapi_url=None if cfg.is_production else "/openapi.json",
    )

    session_store = SessionStore(
        ttl_seconds=cfg.session_ttl_seconds,
        max_history_messages=cfg.max_history_messages,
    )
    rate_limiter = SlidingWindowRateLimiter(limit_per_minute=rate_limit_per_minute)
    access_rate_limiter = SlidingWindowRateLimiter(
        limit_per_minute=cfg.access_code_max_attempts_per_minute
    )
    gemini_client = GeminiClient(cfg, model_override=model_override)
    conversation_graph = build_conversation_graph(
        settings=cfg,
        session_store=session_store,
        gemini_client=gemini_client,
    )

    app.state.settings = cfg
    app.state.session_store = session_store
    app.state.rate_limiter = rate_limiter
    app.state.access_rate_limiter = access_rate_limiter
    app.state.gemini_client = gemini_client
    app.state.conversation_graph = conversation_graph
    app.state.allow_live_without_key = model_override is not None

    app.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization", "X-Session-Token", "X-Access-Code"],
    )

    @app.middleware("http")
    async def add_security_headers(request: Request, call_next):
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "no-referrer")
        response.headers.setdefault(
            "Permissions-Policy", "camera=(), microphone=(), geolocation=()"
        )
        return response

    @app.exception_handler(RateLimitExceededError)
    async def handle_rate_limit(_request: Request, exc: RateLimitExceededError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={"code": exc.code, "message": exc.message},
            headers={"Retry-After": str(exc.retry_after_seconds)},
        )

    @app.exception_handler(MellowError)
    async def handle_mellow_error(_request: Request, exc: MellowError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={"code": exc.code, "message": exc.message},
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(_request: Request, _exc: RequestValidationError) -> JSONResponse:
        # Never echo raw user input back inside validation errors.
        return JSONResponse(
            status_code=422,
            content={
                "code": "invalid_request",
                "message": "Request payload did not pass schema validation.",
            },
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_error(_request: Request, exc: Exception) -> JSONResponse:
        # Log only the exception class name — never request body or secrets.
        logger.error("Unhandled server error type=%s", type(exc).__name__)
        return JSONResponse(
            status_code=500,
            content={
                "code": "internal_error",
                "message": "An unexpected server error occurred. Please try again.",
            },
        )

    app.include_router(health.router)
    app.include_router(sessions.router)
    app.include_router(chat.router)
    app.include_router(activities.router)
    app.include_router(journal.router)

    return app


app = create_app()
