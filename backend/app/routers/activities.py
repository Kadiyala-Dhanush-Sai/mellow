"""Trusted activity registry, consent decision, and explicit user feedback router."""

from __future__ import annotations

from fastapi import APIRouter, Header, Request

from app.data.activity_registry import ActivityDefinition, get_activity, list_activities
from app.models.schemas import (
    ActivityDecisionRequest,
    ActivityDecisionResponse,
    ActivityFeedbackRequest,
    ActivityFeedbackResponse,
    ErrorResponse,
)
from app.routers.sessions import extract_session_token
from app.services.access_control import verify_deployment_access
from app.services.errors import MellowError
from app.services.sessions import SessionStore

router = APIRouter(prefix="/api/v1", tags=["Activities"])


@router.get(
    "/activities",
    response_model=list[ActivityDefinition],
    summary="List the fixed trusted activity registry",
)
async def get_activity_registry() -> list[ActivityDefinition]:
    """Return canonical trusted activity definitions (no arbitrary LLM URLs)."""
    return list_activities()


@router.post(
    "/sessions/{session_id}/activities/decision",
    response_model=ActivityDecisionResponse,
    responses={
        401: {"model": ErrorResponse},
        404: {"model": ErrorResponse},
    },
    summary="Record explicit user consent (accept) or decline for an activity",
)
async def record_activity_decision(
    session_id: str,
    payload: ActivityDecisionRequest,
    request: Request,
    x_session_token: str | None = Header(default=None, alias="X-Session-Token"),
    authorization: str | None = Header(default=None, alias="Authorization"),
    x_access_code: str | None = Header(default=None, alias="X-Access-Code"),
) -> ActivityDecisionResponse:
    """Only explicit user interaction can accept or decline a recommended activity."""
    verify_deployment_access(request, x_access_code)
    if get_activity(payload.activity_id) is None:
        raise MellowError(
            "unknown_activity_id",
            "That activity is not in the trusted Mellow activity registry.",
            status_code=404,
        )
    store: SessionStore = request.app.state.session_store
    token = extract_session_token(x_session_token, authorization)
    accepted, declined = store.record_activity_decision(
        session_id=session_id,
        token=token,
        activity_id=payload.activity_id,
        decision=payload.decision,
    )
    msg = (
        "Noted — we won't suggest that option again in this session."
        if payload.decision == "decline"
        else "Consent noted for this session."
    )
    return ActivityDecisionResponse(
        session_id=session_id,
        activity_id=payload.activity_id,
        decision=payload.decision,
        accepted_activities=accepted,
        declined_activities=declined,
        message=msg,
    )


@router.post(
    "/sessions/{session_id}/activities/feedback",
    response_model=ActivityFeedbackResponse,
    responses={
        401: {"model": ErrorResponse},
        404: {"model": ErrorResponse},
    },
    summary="Submit optional explicit user feedback for an activity",
)
async def submit_activity_feedback(
    session_id: str,
    payload: ActivityFeedbackRequest,
    request: Request,
    x_session_token: str | None = Header(default=None, alias="X-Session-Token"),
    authorization: str | None = Header(default=None, alias="Authorization"),
    x_access_code: str | None = Header(default=None, alias="X-Access-Code"),
) -> ActivityFeedbackResponse:
    """Store optional user feedback ephemerally — never fabricated or auto-submitted."""
    verify_deployment_access(request, x_access_code)
    if get_activity(payload.activity_id) is None:
        raise MellowError(
            "unknown_activity_id",
            "That activity is not in the trusted Mellow activity registry.",
            status_code=404,
        )
    store: SessionStore = request.app.state.session_store
    token = extract_session_token(x_session_token, authorization)
    store.record_activity_feedback(
        session_id=session_id,
        token=token,
        activity_id=payload.activity_id,
        feedback=payload.feedback,
    )
    return ActivityFeedbackResponse(
        session_id=session_id,
        activity_id=payload.activity_id,
        feedback=payload.feedback,
        message="Thank you — your optional feedback is saved for this session only.",
    )
