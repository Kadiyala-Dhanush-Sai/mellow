"""Allowlisted, strongly-typed LangChain-compatible tools for Mellow Phase 4.

Security properties:
- Explicit allowlist (`TOOL_ALLOWLIST`); unknown tool names are rejected immediately.
- Strict Pydantic v2 argument validation (`extra="forbid"`).
- Rejects arbitrary URLs, file paths, shell commands, or executable strings.
- Bounded execution count and async timeout per invocation.
- Zero logging of sensitive tool arguments.
- `collect_activity_feedback` CANNOT be invoked autonomously by the LLM.
- Tool outputs are validated against the fixed `ACTIVITY_REGISTRY` before returning.
"""

from __future__ import annotations

import asyncio
import re
from typing import Any, Literal

from langchain_core.tools import StructuredTool
from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.data.activity_registry import ACTIVITY_REGISTRY, get_activity
from app.models.schemas import (
    ActivityFeedbackValue,
    ActivityRecommendation,
    EmotionHypothesis,
)

MAX_TOOL_CALLS_PER_TURN = 3
DEFAULT_TOOL_TIMEOUT_SECONDS = 3.0

_FORBIDDEN_VALUE_RE = re.compile(
    r"(https?://|file://|\.\./|/etc/|/bin/|rm\s+-rf|;\s*sh\b|\$\(|`)",
    re.IGNORECASE,
)


class ToolExecutionError(Exception):
    """Raised safely when a tool call is rejected, invalid, or fails."""


def _validate_safe_text(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    if _FORBIDDEN_VALUE_RE.search(cleaned):
        raise ValueError("Forbidden URL, path, or command pattern in tool argument.")
    return cleaned


def _build_rec(
    activity_id: str,
    reason: str,
    *,
    is_demo: bool = False,
    parameter_overrides: dict[str, str | int | bool] | None = None,
) -> ActivityRecommendation:
    defn = get_activity(activity_id)
    if defn is None:
        raise ToolExecutionError(f"Unknown activity_id: {activity_id}")
    params = dict(defn.default_parameters)
    if parameter_overrides:
        for k, v in parameter_overrides.items():
            if isinstance(v, str):
                _validate_safe_text(v)
            params[k] = v
    return ActivityRecommendation(
        activity_id=defn.activity_id,
        title=defn.title,
        description=defn.description,
        duration_minutes=defn.duration_minutes,
        reason=reason.strip()[:180],
        parameters=params,
        availability=defn.availability,
        destination=defn.destination,
        required_consent=defn.required_consent,
        is_demo=is_demo,
    )


# --- Pydantic argument schemas for all 11 tools ---

class EstimateEmotionArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    hint: str | None = Field(default=None, max_length=120)

    @field_validator("hint")
    @classmethod
    def check_hint(cls, v: str | None) -> str | None:
        return _validate_safe_text(v)


class RecommendMusicArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    mood_profile: Literal["calm", "gentle_uplift", "focus"] = "calm"
    reason: str = Field(default="A soft, unhurried soundscape might feel grounding.", max_length=160)

    @field_validator("reason")
    @classmethod
    def check_reason(cls, v: str) -> str:
        return _validate_safe_text(v) or ""


class SelectBreathingArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    style: Literal["slow_4_6", "natural_pace"] = "slow_4_6"
    reason: str = Field(default="A gentle breathing pause with no forced breath-holding.", max_length=160)

    @field_validator("reason")
    @classmethod
    def check_reason(cls, v: str) -> str:
        return _validate_safe_text(v) or ""


class SelectGroundingArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    style: Literal["five_four_three_two_one", "anchor_objects"] = "five_four_three_two_one"
    reason: str = Field(default="A quiet way to anchor in your surroundings right now.", max_length=160)

    @field_validator("reason")
    @classmethod
    def check_reason(cls, v: str) -> str:
        return _validate_safe_text(v) or ""


class RecommendMiniGameArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    preference: Literal["bubble_pop", "color_match"] = "bubble_pop"
    reason: str = Field(default="A low-pressure, non-competitive tactile break.", max_length=160)

    @field_validator("reason")
    @classmethod
    def check_reason(cls, v: str) -> str:
        return _validate_safe_text(v) or ""


class JournalingPromptsArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    style: Literal["gentle", "clarity", "gratitude"] = "gentle"
    reason: str = Field(default="Putting thoughts into words privately can feel steadying.", max_length=160)

    @field_validator("reason")
    @classmethod
    def check_reason(cls, v: str) -> str:
        return _validate_safe_text(v) or ""


class CreativeActivityArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    reason: str = Field(default="A small, no-pressure creative pause.", max_length=160)

    @field_validator("reason")
    @classmethod
    def check_reason(cls, v: str) -> str:
        return _validate_safe_text(v) or ""


class StudyStressArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    focus_minutes: int = Field(default=10, ge=5, le=25)
    reason: str = Field(default="Breaking study pressure into one tiny step can lighten it.", max_length=160)

    @field_validator("reason")
    @classmethod
    def check_reason(cls, v: str) -> str:
        return _validate_safe_text(v) or ""


class GentleMovementArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    has_limitation: bool = False
    reason: str = Field(default="An optional, very gentle seated release — skip if uncomfortable.", max_length=160)

    @field_validator("reason")
    @classmethod
    def check_reason(cls, v: str) -> str:
        return _validate_safe_text(v) or ""


class TrustedPersonSupportArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    reason: str = Field(default="Connecting with someone you trust can help lighten a heavy moment.", max_length=160)

    @field_validator("reason")
    @classmethod
    def check_reason(cls, v: str) -> str:
        return _validate_safe_text(v) or ""


class CollectFeedbackArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")
    activity_id: str = Field(..., min_length=2, max_length=64)
    feedback: ActivityFeedbackValue

    @field_validator("activity_id")
    @classmethod
    def check_id(cls, v: str) -> str:
        cleaned = _validate_safe_text(v) or ""
        if cleaned not in ACTIVITY_REGISTRY:
            raise ValueError("Unknown activity_id.")
        return cleaned


# --- Tool implementations (pure, deterministic, safe, zero external side effects) ---

def _impl_estimate_emotion(
    hint: str | None = None,
    *,
    existing_emotions: tuple[EmotionHypothesis, ...] = (),
) -> dict[str, Any]:
    """Reuse existing session emotional context instead of calling another LLM."""
    del hint  # intentionally ignored to avoid fabricating scores
    return {
        "emotions": [e.model_dump() for e in existing_emotions],
        "source": "existing_session_context",
    }


def _impl_recommend_music(
    mood_profile: str = "calm",
    reason: str = "A soft, unhurried soundscape might feel grounding.",
    *,
    is_demo: bool = False,
) -> ActivityRecommendation:
    return _build_rec(
        "music_calm_ambience",
        reason,
        is_demo=is_demo,
        parameter_overrides={"mood_profile": mood_profile, "autoplay": False},
    )


def _impl_select_breathing_exercise(
    style: str = "slow_4_6",
    reason: str = "A gentle breathing pause with no forced breath-holding.",
    *,
    is_demo: bool = False,
) -> ActivityRecommendation:
    aid = "breath_4_6_slow" if style == "slow_4_6" else "breath_comfortable_pace"
    return _build_rec(aid, reason, is_demo=is_demo)


def _impl_select_grounding_exercise(
    style: str = "five_four_three_two_one",
    reason: str = "A quiet way to anchor in your surroundings right now.",
    *,
    is_demo: bool = False,
) -> ActivityRecommendation:
    aid = "ground_54321" if style == "five_four_three_two_one" else "ground_anchor_objects"
    return _build_rec(aid, reason, is_demo=is_demo)


def _impl_recommend_mini_game(
    preference: str = "bubble_pop",
    reason: str = "A low-pressure, non-competitive tactile break.",
    *,
    is_demo: bool = False,
) -> ActivityRecommendation:
    aid = "game_bubble_pop" if preference == "bubble_pop" else "game_color_match"
    return _build_rec(aid, reason, is_demo=is_demo)


def _impl_get_journaling_prompts(
    style: str = "gentle",
    reason: str = "Putting thoughts into words privately can feel steadying.",
    *,
    is_demo: bool = False,
) -> ActivityRecommendation:
    return _build_rec(
        "journal_free_write",
        reason,
        is_demo=is_demo,
        parameter_overrides={"prompt_style": style, "local_only": True},
    )


def _impl_suggest_creative_activity(
    reason: str = "A small, no-pressure creative pause.",
    *,
    is_demo: bool = False,
) -> ActivityRecommendation:
    return _build_rec("creative_sketch_prompt", reason, is_demo=is_demo)


def _impl_manage_study_stress(
    focus_minutes: int = 10,
    reason: str = "Breaking study pressure into one tiny step can lighten it.",
    *,
    is_demo: bool = False,
) -> ActivityRecommendation:
    return _build_rec(
        "study_focus_reset",
        reason,
        is_demo=is_demo,
        parameter_overrides={"focus_minutes": focus_minutes, "break_minutes": 2},
    )


def _impl_suggest_gentle_movement(
    has_limitation: bool = False,
    reason: str = "An optional, very gentle seated release — skip if uncomfortable.",
    *,
    is_demo: bool = False,
) -> ActivityRecommendation | None:
    if has_limitation:
        # Respect user-stated physical limitations — do not push movement
        return None
    return _build_rec("movement_shoulder_roll", reason, is_demo=is_demo)


def _impl_trusted_person_support(
    reason: str = "Connecting with someone you trust can help lighten a heavy moment.",
    *,
    is_demo: bool = False,
) -> ActivityRecommendation:
    return _build_rec(
        "support_trusted_person",
        reason,
        is_demo=is_demo,
        parameter_overrides={"auto_contact": False},
    )


def _impl_collect_activity_feedback(
    activity_id: str,
    feedback: ActivityFeedbackValue,
) -> dict[str, str]:
    """Explicit user-only feedback helper (never callable autonomously by the LLM)."""
    if activity_id not in ACTIVITY_REGISTRY:
        raise ToolExecutionError(f"Unknown activity_id: {activity_id}")
    return {"activity_id": activity_id, "feedback": feedback, "status": "recorded"}


# Explicit allowlist of tools callable during LLM/agent tool routing
# NOTE: `collect_activity_feedback` is intentionally EXCLUDED from LLM autonomous invocation.
TOOL_SPECS: dict[str, tuple[type[BaseModel], Any]] = {
    "estimate_emotion": (EstimateEmotionArgs, _impl_estimate_emotion),
    "recommend_music": (RecommendMusicArgs, _impl_recommend_music),
    "select_breathing_exercise": (SelectBreathingArgs, _impl_select_breathing_exercise),
    "select_grounding_exercise": (SelectGroundingArgs, _impl_select_grounding_exercise),
    "recommend_mini_game": (RecommendMiniGameArgs, _impl_recommend_mini_game),
    "get_journaling_prompts": (JournalingPromptsArgs, _impl_get_journaling_prompts),
    "suggest_creative_activity": (CreativeActivityArgs, _impl_suggest_creative_activity),
    "manage_study_stress": (StudyStressArgs, _impl_manage_study_stress),
    "suggest_gentle_movement": (GentleMovementArgs, _impl_suggest_gentle_movement),
    "trusted_person_support": (TrustedPersonSupportArgs, _impl_trusted_person_support),
}

# Full documented tool list (including explicit-user-only feedback tool)
ALL_TOOL_NAMES: tuple[str, ...] = (*TOOL_SPECS.keys(), "collect_activity_feedback")


def build_langchain_tools() -> list[StructuredTool]:
    """Export LangChain-compatible StructuredTool definitions for `bind_tools`."""
    exported: list[StructuredTool] = []
    for name, (schema, fn) in TOOL_SPECS.items():
        if name == "estimate_emotion":
            continue  # Reused internally without redundant LLM calls
        exported.append(
            StructuredTool.from_function(
                func=fn,
                name=name,
                description=f"Mellow allowlisted tool: {name}. Returns a trusted activity ID only.",
                args_schema=schema,
            )
        )
    return exported


async def execute_allowlisted_tool(
    *,
    tool_name: str,
    raw_args: dict[str, Any] | None,
    is_demo: bool = False,
    existing_emotions: tuple[EmotionHypothesis, ...] = (),
    timeout_seconds: float = DEFAULT_TOOL_TIMEOUT_SECONDS,
) -> ActivityRecommendation | dict[str, Any] | None:
    """Validate and safely execute a single allowlisted tool with timeout guard."""
    if tool_name == "collect_activity_feedback":
        raise ToolExecutionError("Feedback cannot be submitted autonomously by the model.")
    spec = TOOL_SPECS.get(tool_name)
    if spec is None:
        raise ToolExecutionError(f"Tool '{tool_name}' is not in the allowlist.")

    schema_cls, impl_fn = spec
    try:
        validated = schema_cls.model_validate(raw_args or {})
    except Exception as exc:
        raise ToolExecutionError(f"Invalid arguments for tool '{tool_name}'.") from exc

    kwargs = validated.model_dump()
    if tool_name == "estimate_emotion":
        return impl_fn(**kwargs, existing_emotions=existing_emotions)

    try:
        return await asyncio.wait_for(
            asyncio.to_thread(impl_fn, **kwargs, is_demo=is_demo),
            timeout=timeout_seconds,
        )
    except TimeoutError as exc:
        raise ToolExecutionError(f"Tool '{tool_name}' timed out.") from exc
    except ToolExecutionError:
        raise
    except Exception as exc:
        raise ToolExecutionError(f"Tool '{tool_name}' failed safely.") from exc
