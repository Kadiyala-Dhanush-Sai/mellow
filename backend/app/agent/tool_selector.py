"""Context-aware tool selection logic (respecting listening preference, declines, and safety).

No redundant LLM call is made for emotion estimation. When Gemini tool calling is enabled,
it runs in a bounded separate node (`select_tools_node`) and is validated against the allowlist.
"""

from __future__ import annotations

import re
from typing import Any

from app.models.schemas import (
    ActivityFeedbackValue,
    SupportIntent,
    ToolRoute,
)

_LISTENING_ONLY_RE = re.compile(
    r"\b(just\s+listen|only\s+listen|no\s+advice|don'?t\s+suggest|just\s+vent|hear\s+me\s+out)\b",
    re.IGNORECASE,
)
_STUDY_RE = re.compile(
    r"\b(study|studies|exam|exams|homework|assignment|project|deadline|college|class)\b",
    re.IGNORECASE,
)
_BREATH_RE = re.compile(r"\b(breath\w*|inhale|exhale|tight\s+chest|panic\w*|calm\s+down)\b", re.IGNORECASE)
_GROUND_RE = re.compile(r"\b(ground\w*|overwhelm\w*|racing\s+thoughts?|dizzy|spiral\w*|anxious)\b", re.IGNORECASE)
_MUSIC_RE = re.compile(r"\b(music|song\w*|rain\s+sound\w*|ambien\w*|audio|soundscape)\b", re.IGNORECASE)
_GAME_RE = re.compile(r"\b(game\w*|play|distract\w*|bore\w*|bubble|puzzle|fidget)\b", re.IGNORECASE)
_JOURNAL_RE = re.compile(r"\b(journal\w*|write\s+it\s+down|prompt\w*|reflect\w*|diary)\b", re.IGNORECASE)
_CREATIVE_RE = re.compile(r"\b(draw|doodle|sketch|paint|creative|art)\b", re.IGNORECASE)
_MOVEMENT_RE = re.compile(r"\b(stretch|shoulder\w*|neck|stiff|movement|walk)\b", re.IGNORECASE)
_LIMITATION_RE = re.compile(r"\b(injur\w*|pain|disabled|wheelchair|can'?t\s+move|surgery|sprain)\b", re.IGNORECASE)
_LONELY_RE = re.compile(r"\b(lonely|alone|miss\s+someone|no\s+one\s+to\s+talk|isolated)\b", re.IGNORECASE)


def plan_tool_calls(
    *,
    message: str,
    support_intent: SupportIntent | None,
    declined_activities: frozenset[str],
    activity_feedback: dict[str, ActivityFeedbackValue],
    safety_route: str,
) -> tuple[ToolRoute, list[tuple[str, dict[str, Any]]]]:
    """Return (tool_route, [(tool_name, args), ...]) respecting safety & consent."""
    # Serious distress or injection refusal suppresses entertainment & ordinary tools
    if safety_route in ("safety_escalation", "injection_refusal"):
        return "trusted_human_support", []

    if safety_route == "supportive_caution":
        return "trusted_human_support", [
            ("trusted_person_support", {"reason": "Talking with someone you trust can help lighten a heavy moment."})
        ]

    # Respect explicit listening-only preference — do not push activities!
    if support_intent == "listen" or _LISTENING_ONLY_RE.search(message):
        return "none", []

    candidates: list[tuple[str, str, dict[str, Any]]] = []

    if _STUDY_RE.search(message):
        candidates.append(
            ("study_focus_reset", "manage_study_stress", {"focus_minutes": 10, "reason": "One small 10-minute focus slice can make study pressure feel lighter."})
        )
    if _BREATH_RE.search(message):
        candidates.append(
            ("breath_4_6_slow", "select_breathing_exercise", {"style": "slow_4_6", "reason": "A gentle breathing pause with no forced breath-holding."})
        )
    if _GROUND_RE.search(message):
        candidates.append(
            ("ground_54321", "select_grounding_exercise", {"style": "five_four_three_two_one", "reason": "A quiet grounding exercise to help anchor in the present."})
        )
    if _MUSIC_RE.search(message):
        candidates.append(
            ("music_calm_ambience", "recommend_music", {"mood_profile": "calm", "reason": "A gentle soundscape preview (zero autoplay)."})
        )
    if _GAME_RE.search(message) or support_intent == "distraction":
        candidates.append(
            ("game_bubble_pop", "recommend_mini_game", {"preference": "bubble_pop", "reason": "A calm, non-competitive distraction preview."})
        )
        candidates.append(
            ("ground_anchor_objects", "select_grounding_exercise", {"style": "anchor_objects", "reason": "A quick one-minute visual pause you can try right now."})
        )
    if _JOURNAL_RE.search(message):
        candidates.append(
            ("journal_free_write", "get_journaling_prompts", {"style": "gentle", "reason": "Private reflection prompts (browser-local journal arrives in Phase 6)."})
        )
    if _CREATIVE_RE.search(message):
        candidates.append(
            ("creative_sketch_prompt", "suggest_creative_activity", {"reason": "A simple, no-pressure doodle or word pause."})
        )
    if _MOVEMENT_RE.search(message):
        has_lim = bool(_LIMITATION_RE.search(message))
        candidates.append(
            ("movement_shoulder_roll", "suggest_gentle_movement", {"has_limitation": has_lim, "reason": "An optional gentle seated release — skip if uncomfortable."})
        )
    if _LONELY_RE.search(message):
        candidates.append(
            ("support_trusted_person", "trusted_person_support", {"reason": "If you feel up to it, reaching out to someone you trust can help."})
        )

    # Fallback when user explicitly asks for advice/ideas with no keyword match
    if not candidates and support_intent == "advice":
        candidates.extend(
            [
                ("breath_comfortable_pace", "select_breathing_exercise", {"style": "natural_pace", "reason": "A quiet one-minute breath check before deciding your next step."}),
                ("ground_anchor_objects", "select_grounding_exercise", {"style": "anchor_objects", "reason": "A gentle pause to steady your focus."}),
            ]
        )

    # Filter out declined activities and activities explicitly rated "didnt_help"
    filtered = [
        (tool_name, args)
        for activity_id, tool_name, args in candidates
        if activity_id not in declined_activities
        and activity_feedback.get(activity_id) != "didnt_help"
    ]

    # Cap to at most 2 concise options so users are never overwhelmed
    selected = filtered[:2]
    if not selected:
        return "none", []
    if all(name == "trusted_person_support" for name, _ in selected):
        return "trusted_human_support", selected
    return "activity_recommendation", selected
