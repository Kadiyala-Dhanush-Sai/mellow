"""Strict Pydantic v2 request, response, structured emotion, and safety schemas for Mellow Phase 3."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.data.activity_registry import ActivityAvailability, TrustedDestination

SessionMode = Literal["demo", "live"]
LanguagePreference = Literal["en", "te", "te-roman", "mixed", "auto"]
SupportIntent = Literal["listen", "advice", "distraction", "unsure"]
RiskLevel = Literal["none", "low", "moderate", "high", "critical"]
SafetyAction = Literal["allow", "supportive_caution", "escalate_support", "safe_fallback"]
SafetySource = Literal["deterministic", "contextual", "output_validator", "combined", "fail_closed"]

# Phase 3 structured emotional understanding literals (NO numeric confidence scores)
EmotionCertainty = Literal["uncertain", "possible", "user_confirmed"]
ModelEmotionCertainty = Literal["uncertain", "possible"]
EmotionalIntensity = Literal["unknown", "light", "moderate", "strong"]
ConversationStrategy = Literal[
    "listen",
    "clarify",
    "gentle_advice",
    "distraction",
    "human_support",
    "safety_support",
]
SafetyRoute = Literal[
    "standard",
    "supportive_caution",
    "safety_escalation",
    "injection_refusal",
    "output_replaced",
]
ActivityFeedbackValue = Literal[
    "helped_little",
    "helped_lot",
    "didnt_help",
    "prefer_not_to_answer",
]
ToolRoute = Literal["none", "activity_recommendation", "trusted_human_support"]


class ActivityRecommendation(BaseModel):
    """Validated, consent-before-launch activity recommendation from the fixed registry."""

    model_config = ConfigDict(extra="forbid")

    activity_id: str = Field(..., min_length=2, max_length=64)
    title: str
    description: str
    duration_minutes: int | None = None
    reason: str = Field(..., min_length=1, max_length=180)
    parameters: dict[str, str | int | bool] = Field(default_factory=dict)
    availability: ActivityAvailability
    destination: TrustedDestination
    required_consent: bool = True
    is_demo: bool = False


class ActivityDecisionRequest(BaseModel):
    """Explicit user accept or decline of a recommended activity."""

    model_config = ConfigDict(extra="forbid")

    activity_id: str = Field(..., min_length=2, max_length=64)
    decision: Literal["accept", "decline"]


class ActivityDecisionResponse(BaseModel):
    """Confirmation of user consent/decline stored ephemerally in session."""

    model_config = ConfigDict(extra="forbid")

    session_id: str
    activity_id: str
    decision: Literal["accept", "decline"]
    accepted_activities: list[str]
    declined_activities: list[str]
    message: str


class ActivityFeedbackRequest(BaseModel):
    """Explicit optional user feedback on a completed/tried activity."""

    model_config = ConfigDict(extra="forbid")

    activity_id: str = Field(..., min_length=2, max_length=64)
    feedback: ActivityFeedbackValue


class ActivityFeedbackResponse(BaseModel):
    """Ephemeral feedback acknowledgement (no scores or streaks)."""

    model_config = ConfigDict(extra="forbid")

    session_id: str
    activity_id: str
    feedback: ActivityFeedbackValue
    message: str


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


class EmotionHypothesis(BaseModel):
    """Qualitative emotion label with explicit certainty (never numeric scores)."""

    model_config = ConfigDict(extra="forbid")

    label: str = Field(..., min_length=1, max_length=48)
    certainty: EmotionCertainty


class ModelEmotionHypothesis(BaseModel):
    """Model-facing emotion hypothesis: strictly forbids `user_confirmed`."""

    model_config = ConfigDict(extra="forbid")

    label: str = Field(..., min_length=1, max_length=48)
    certainty: ModelEmotionCertainty = "possible"


class ModelEmotionOutput(BaseModel):
    """Schema requested from Gemini via provider-supported structured output.

    Note: The model can ONLY emit `uncertain` or `possible` certainties.
    Only explicit user confirmation can create `user_confirmed` states.
    """

    model_config = ConfigDict(extra="ignore")

    message: str = Field(..., min_length=1, max_length=3000)
    possible_emotions: list[ModelEmotionHypothesis] = Field(default_factory=list, max_length=4)
    emotional_intensity: EmotionalIntensity = "unknown"
    possible_trigger: str | None = Field(default=None, max_length=160)
    needs_confirmation: bool = False
    conversation_strategy: ConversationStrategy = "listen"
    suggested_actions: list[str] = Field(default_factory=list, max_length=3)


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
    initial_moods: list[str] = Field(
        default_factory=list,
        max_length=10,
        description="Optional user-selected moods from the Home check-in (stored as user_confirmed).",
    )

    @field_validator("region")
    @classmethod
    def normalize_region(cls, value: str) -> str:
        cleaned = value.strip().upper()
        if not cleaned.isalpha():
            raise ValueError("region must contain only letters")
        return cleaned

    @field_validator("initial_moods")
    @classmethod
    def clean_initial_moods(cls, value: list[str]) -> list[str]:
        cleaned: list[str] = []
        for item in value:
            label = item.strip()[:48]
            if label and label.lower() not in {c.lower() for c in cleaned}:
                cleaned.append(label)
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
    initial_emotions: list[EmotionHypothesis] = Field(default_factory=list)
    expires_at: datetime
    notice: str


class DeleteSessionResponse(BaseModel):
    """Confirmation of session deletion."""

    model_config = ConfigDict(extra="forbid")

    session_id: str
    deleted: bool
    message: str


class EmotionConfirmationRequest(BaseModel):
    """Explicit user confirmation, correction, or dismissal of emotion hypotheses."""

    model_config = ConfigDict(extra="forbid")

    confirmed_emotions: list[str] = Field(default_factory=list, max_length=10)
    dismissed_emotions: list[str] = Field(default_factory=list, max_length=10)
    corrected_emotions: list[str] = Field(default_factory=list, max_length=10)
    possible_trigger: str | None = Field(default=None, max_length=160)
    support_intent: SupportIntent | None = None


class EmotionConfirmationResponse(BaseModel):
    """Updated ephemeral emotional context after explicit user action."""

    model_config = ConfigDict(extra="forbid")

    session_id: str
    active_emotions: list[EmotionHypothesis]
    possible_trigger: str | None = None
    support_intent: SupportIntent | None = None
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
    """Validated conversational API response with structured emotional context."""

    model_config = ConfigDict(extra="forbid")

    session_id: str
    message: str
    reply: str
    mode: SessionMode
    is_demo: bool
    model_used: str | None = None
    language: LanguagePreference
    possible_emotions: list[EmotionHypothesis] = Field(default_factory=list)
    emotional_intensity: EmotionalIntensity = "unknown"
    possible_trigger: str | None = None
    needs_confirmation: bool = False
    conversation_strategy: ConversationStrategy = "listen"
    suggested_actions: list[ActivityRecommendation] = Field(default_factory=list)
    tool_route: ToolRoute = "none"
    tools_used: list[str] = Field(default_factory=list)
    safety_route: SafetyRoute = "standard"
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


class JournalReflectionRequest(BaseModel):
    """Consent-gated reflection request containing ONLY user-selected text."""

    model_config = ConfigDict(extra="forbid")

    session_id: str = Field(..., min_length=8, max_length=128)
    selected_text: str = Field(..., min_length=1, max_length=4000)
    explicit_consent: bool = Field(
        ...,
        description="Must be explicitly true for this specific reflection request.",
    )
    mode: SessionMode | None = None
    language: LanguagePreference = "auto"

    @field_validator("selected_text")
    @classmethod
    def reject_blank_selected_text(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("selected_text must not be blank")
        return value.strip()


class JournalReflectionResponse(BaseModel):
    """Ephemeral, non-persisted reflection response (never rewrites original entry)."""

    model_config = ConfigDict(extra="forbid")

    reflection: str
    reflection_questions: list[str] = Field(default_factory=list, max_length=3)
    mode: SessionMode
    is_demo: bool
    model_used: str | None = None
    language: LanguagePreference
    safety_route: SafetyRoute
    safety: SafetyStatus
    disclaimer: str
    stored_on_server: Literal[False] = False

