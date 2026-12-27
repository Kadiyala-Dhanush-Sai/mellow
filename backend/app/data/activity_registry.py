"""Fixed, trusted activity registry for Mellow Phase 4.

Security invariant:
- The LLM may ONLY reference activity IDs present in this registry.
- Arbitrary URLs, routes, file paths, or shell commands are never accepted.
- Unfinished Phase 5/6 experiences are marked honestly with `coming_phase_5` / `coming_phase_6`.
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

ActivityCategory = Literal[
    "music",
    "breathing",
    "grounding",
    "mini_game",
    "journaling",
    "creative",
    "study_stress",
    "gentle_movement",
    "human_support",
]
ActivityAvailability = Literal[
    "guidance_only",
    "coming_phase_5",
    "coming_phase_6",
]
TrustedDestination = Literal[
    "companion",
    "music",
    "calm",
    "games",
    "journal",
]


class ActivityDefinition(BaseModel):
    """Canonical trusted activity record."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    activity_id: str
    category: ActivityCategory
    title: str
    description: str
    duration_minutes: int | None = Field(default=None, ge=1, le=60)
    default_parameters: dict[str, str | int | bool] = Field(default_factory=dict)
    availability: ActivityAvailability
    required_consent: bool = True
    destination: TrustedDestination
    is_entertainment: bool = False


ACTIVITY_REGISTRY: dict[str, ActivityDefinition] = {
    "breath_4_6_slow": ActivityDefinition(
        activity_id="breath_4_6_slow",
        category="breathing",
        title="Gentle 4–6 slow breath",
        description=(
            "Breathe in softly for 4 counts and out slowly for 6 counts, with zero forced "
            "breath-holding. Pause or stop anytime."
        ),
        duration_minutes=2,
        default_parameters={"inhale_seconds": 4, "exhale_seconds": 6, "hold_seconds": 0},
        availability="guidance_only",
        required_consent=True,
        destination="calm",
        is_entertainment=False,
    ),
    "breath_comfortable_pace": ActivityDefinition(
        activity_id="breath_comfortable_pace",
        category="breathing",
        title="Unhurried natural breath check",
        description=(
            "Notice three natural breaths at your own comfortable pace without trying to "
            "change or hold them."
        ),
        duration_minutes=1,
        default_parameters={"pace": "natural", "cycles": 3},
        availability="guidance_only",
        required_consent=True,
        destination="calm",
        is_entertainment=False,
    ),
    "ground_54321": ActivityDefinition(
        activity_id="ground_54321",
        category="grounding",
        title="5–4–3–2–1 quiet grounding",
        description=(
            "Gently notice 5 things you can see, 4 you can touch, 3 you can hear, 2 you can "
            "smell, and 1 calm sensation. Skip any step you like."
        ),
        duration_minutes=3,
        default_parameters={"steps": 5, "skippable": True},
        availability="guidance_only",
        required_consent=True,
        destination="calm",
        is_entertainment=False,
    ),
    "ground_anchor_objects": ActivityDefinition(
        activity_id="ground_anchor_objects",
        category="grounding",
        title="Calm color & texture pause",
        description="Look around and quietly spot three soft colors or familiar textures nearby.",
        duration_minutes=1,
        default_parameters={"count": 3},
        availability="guidance_only",
        required_consent=True,
        destination="calm",
        is_entertainment=False,
    ),
    "music_calm_ambience": ActivityDefinition(
        activity_id="music_calm_ambience",
        category="music",
        title="Ambient rain & soft instrumental",
        description=(
            "Curated Telugu, Hindi, and English calm tracks with zero autoplay. "
            "Interactive playback arrives in Phase 5."
        ),
        duration_minutes=5,
        default_parameters={"mood_profile": "calm", "autoplay": False},
        availability="coming_phase_5",
        required_consent=True,
        destination="music",
        is_entertainment=True,
    ),
    "game_bubble_pop": ActivityDefinition(
        activity_id="game_bubble_pop",
        category="mini_game",
        title="Unhurried bubble popping",
        description=(
            "A gentle, non-competitive tactile break with zero scores or streaks. "
            "Interactive mini-games arrive in Phase 5."
        ),
        duration_minutes=3,
        default_parameters={"mode": "non_competitive", "scores": False},
        availability="coming_phase_5",
        required_consent=True,
        destination="games",
        is_entertainment=True,
    ),
    "game_color_match": ActivityDefinition(
        activity_id="game_color_match",
        category="mini_game",
        title="Soft color matching",
        description=(
            "Match muted pastel tones at your own pace. Zero timers or pressure. "
            "Arrives in Phase 5."
        ),
        duration_minutes=4,
        default_parameters={"mode": "non_competitive", "timer": False},
        availability="coming_phase_5",
        required_consent=True,
        destination="games",
        is_entertainment=True,
    ),
    "journal_free_write": ActivityDefinition(
        activity_id="journal_free_write",
        category="journaling",
        title="Private free-write prompts",
        description=(
            "Browser-local reflection prompts without AI access unless you consent. "
            "Full private journal arrives in Phase 6."
        ),
        duration_minutes=5,
        default_parameters={"prompt_style": "gentle", "local_only": True},
        availability="coming_phase_6",
        required_consent=True,
        destination="journal",
        is_entertainment=False,
    ),
    "creative_sketch_prompt": ActivityDefinition(
        activity_id="creative_sketch_prompt",
        category="creative",
        title="Five-line doodle or word pause",
        description=(
            "Take paper or a notes app and draw three simple shapes or write three words "
            "that describe the weather inside your mind right now."
        ),
        duration_minutes=3,
        default_parameters={"medium": "paper_or_notes"},
        availability="guidance_only",
        required_consent=True,
        destination="games",
        is_entertainment=True,
    ),
    "study_focus_reset": ActivityDefinition(
        activity_id="study_focus_reset",
        category="study_stress",
        title="One-task study reset",
        description=(
            "Pick just one tiny, manageable slice (10 minutes) instead of the entire pile, "
            "then take a short pause."
        ),
        duration_minutes=10,
        default_parameters={"focus_minutes": 10, "break_minutes": 2},
        availability="guidance_only",
        required_consent=True,
        destination="companion",
        is_entertainment=False,
    ),
    "movement_shoulder_roll": ActivityDefinition(
        activity_id="movement_shoulder_roll",
        category="gentle_movement",
        title="Gentle seated shoulder & neck release",
        description=(
            "Optional low-effort seated stretch: slowly soften and roll your shoulders once "
            "or twice. Skip completely if you have pain or physical limitations."
        ),
        duration_minutes=2,
        default_parameters={"intensity": "very_gentle", "seated": True},
        availability="guidance_only",
        required_consent=True,
        destination="calm",
        is_entertainment=False,
    ),
    "support_trusted_person": ActivityDefinition(
        activity_id="support_trusted_person",
        category="human_support",
        title="Reach out to a trusted person",
        description=(
            "You stay fully in control — Mellow never contacts anyone automatically. "
            "If it helps, consider sending a simple message to a friend, family member, or counselor."
        ),
        duration_minutes=None,
        default_parameters={"auto_contact": False},
        availability="guidance_only",
        required_consent=True,
        destination="companion",
        is_entertainment=False,
    ),
}


def get_activity(activity_id: str) -> ActivityDefinition | None:
    """Return a trusted ActivityDefinition or None if unknown."""
    return ACTIVITY_REGISTRY.get(activity_id)


def list_activities() -> list[ActivityDefinition]:
    """Return all activities in the fixed registry."""
    return list(ACTIVITY_REGISTRY.values())
