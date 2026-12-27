"""Health endpoint router (non-sensitive liveness info only)."""

from __future__ import annotations

from fastapi import APIRouter, Request

from app.config import Settings
from app.models.schemas import HealthResponse

router = APIRouter(prefix="/api/v1", tags=["Health"])


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Check backend liveness and configuration mode",
)
async def health(request: Request) -> HealthResponse:
    """Return non-sensitive service health without exposing credentials."""
    settings: Settings = request.app.state.settings
    default_mode = "demo" if settings.mellow_demo_mode else "live"
    return HealthResponse(
        status="ok",
        phase=settings.app_phase,
        service="mellow-backend",
        ai_enabled=settings.is_gemini_configured,
        default_mode=default_mode,
        configured_model=settings.gemini_model,
        message=(
            "Phase 2 backend running. Conversational AI endpoints are ready "
            f"(default mode: {default_mode})."
        ),
    )
