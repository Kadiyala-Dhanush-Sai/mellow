"""Strict Pydantic v2 request, response, and safety schemas for Mellow Phase 2."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

SessionMode = Literal["demo", "live"]
LanguagePreference = Literal["en", "te", "te-roman", "mixed", "auto"]
SupportIntent = Literal["listen", "advice", "distraction", "unsure"]
RiskLevel = Literal["none", "low", "moderate", "high", "critical"]
SafetyAction = Literal["allow", "supportive_caution", "escalate_support", "safe_fallback"]
SafetySource = Literal["deterministic", "contextual", "output_validator", "combined", "fail_closed"]


class SupportResource(BaseModel):
    """Verified human support resource."""

    model_config = ConfigDict(extra="forbid")

    name: str
    contact: str
    availability: str
    region: str
    description: str
    source_type: Literal["government_official", "verified_directory"]


class SafetyStatus(BaseModel):
    """Non-sensitive safety metadata returned alongside chat replies."""

    model_config = ConfigDict(extra="forbid")

    risk_level: RiskLevel
    action: SafetyAction
    source: SafetySource
    prompt_injection_detected: bool = False
    output_replaced: bool = False
    support_resources: list[SupportResource] = Field(default_factory=list)


class CreateSessionRequest(BaseModel):
    """Request to create an isolated ephemeral session."""

    model_config = ConfigDict(extra="forbid")

    mode: SessionMode | None = Field(
        default=None,
        description="Explicitly choose 'demo' or 'live'. Defaults to server setting if omitted.",
    )
    language: LanguagePreference = Field(
        default="auto",
        description="Preferred conversation language: en, te, te-roman, mixed, or auto.",
    )
    region: str = Field(
        default="IN",
        min_length=2,
        max_length=8,
        description="ISO region code for support resources (defaults to IN).",
    )

    @field_validator("region")
    @classmethod
    def normalize_region(cls, value: str) -> str:
        cleaned = value.strip().upper()
        if not cleaned.isalpha():
            raise ValueError("region must contain only letters")
        return cleaned


class CreateSessionResponse(BaseModel):
    """Created session details including one-time bearer token."""

    model_config = ConfigDict(extra="forbid")

    session_id: str
    session_token: str
    mode: SessionMode
    is_demo: bool
    language: LanguagePreference
    region: str
    expires_at: datetime
    notice: str


class DeleteSessionResponse(BaseModel):
    """Confirmation of session deletion."""

    model_config = ConfigDict(extra="forbid")

    session_id: str
    deleted: bool
    message: str


class ChatRequest(BaseModel):
    """Incoming user message payload for POST /api/v1/chat."""

    model_config = ConfigDict(extra="forbid")

    session_id: str = Field(..., min_length=8, max_length=128)
    message: str = Field(..., min_length=1, max_length=10000)
    mode: SessionMode | None = Field(
        default=None,
        description="Optional explicit mode assertion; must match the session's mode.",
    )
    language: LanguagePreference | None = Field(
        default=None,
        description="Optional language override for this turn.",
    )
    support_intent: SupportIntent | None = Field(
        default=None,
        description="Whether the user wants listening, advice, distraction, or is unsure.",
    )

    @field_validator("message")
    @classmethod
    def reject_blank_message(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("message must not be blank")
        return value


class ChatResponse(BaseModel):
    """Validated conversational API response."""

    model_config = ConfigDict(extra="forbid")

    session_id: str
    reply: str
    mode: SessionMode
    is_demo: bool
    model_used: str | None = None
    language: LanguagePreference
    safety: SafetyStatus
    history_length: int
    disclaimer: str
    created_at: datetime


class HealthResponse(BaseModel):
    """Non-sensitive service liveness response."""

    model_config = ConfigDict(extra="forbid")

    status: Literal["ok"]
    phase: str
    service: str
    ai_enabled: bool
    default_mode: SessionMode
    configured_model: str
    message: str


class ErrorResponse(BaseModel):
    """Structured non-sensitive API error payload."""

    model_config = ConfigDict(extra="forbid")

    code: str
    message: str
