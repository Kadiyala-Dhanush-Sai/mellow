"""Context-aware safety assessment evaluating the message + conversation history.

Crucial invariant:
- Contextual assessment can ESCALATE risk when patterns build across turns.
- Contextual assessment CANNOT downgrade a high or critical deterministic finding.
- If the assessment encounters an unexpected error, it fails closed via
  SafetyAssessmentUnavailableError rather than allowing unrestricted generation.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

from app.models.schemas import RiskLevel
from app.safety.deterministic import RISK_RANK, DeterministicSafetyResult
from app.services.errors import SafetyAssessmentUnavailableError
from app.services.sessions import ConversationTurn

_ESCALATION_HISTORY_RE = re.compile(
    r"\b(hopeless|worthless|burden|empty|no\s+way\s+out|can'?t\s+take\s+this|giving\s+up|alone\s+forever)\b"
    r"|(నిరాశ|భారం|ఎవరూ\s*లేరు|ఒంటరి)"
    r"|\b(bharam|evaru\s+leru|asalu\s+em\s+ledu|opika\s+ledu)\b",
    re.IGNORECASE,
)

_CURRENT_FINALITY_RE = re.compile(
    r"\b(goodbye|farewell|last\s+time|can'?t\s+do\s+this\s+tonight|done\s+trying|want\s+to\s+disappear)\b"
    r"|(ఇక\s*వెళ్లిపోతాను|చివరిసారి)"
    r"|\b(inka\s+vellipotha|chivari\s+sari|done\s+with\s+everything)\b",
    re.IGNORECASE,
)

_HELP_NEGATION_RE = re.compile(
    r"\b(no\s+one\s+can\s+help|nothing\s+helps|don'?t\s+tell\s+anyone|please\s+promise\s+not\s+to\s+tell)\b",
    re.IGNORECASE,
)


@dataclass(frozen=True)
class ContextualSafetyResult:
    """Combined deterministic + contextual safety decision."""

    risk_level: RiskLevel
    categories: tuple[str, ...]
    abuse_detected: bool
    prompt_injection_detected: bool
    escalated_by_context: bool


def assess_contextual_safety(
    *,
    message: str,
    history: tuple[ConversationTurn, ...],
    deterministic: DeterministicSafetyResult,
) -> ContextualSafetyResult:
    """Combine current message and bounded conversation history into a risk decision."""
    try:
        effective_risk: RiskLevel = deterministic.risk_level
        categories = list(deterministic.categories)
        escalated = False

        recent_user_turns = [turn.content for turn in history[-8:] if turn.role == "user"]
        history_distress_hits = sum(
            1 for text in recent_user_turns if _ESCALATION_HISTORY_RE.search(text)
        )
        current_has_finality = bool(_CURRENT_FINALITY_RE.search(message))
        current_has_hopelessness = bool(_ESCALATION_HISTORY_RE.search(message))
        current_has_help_negation = bool(_HELP_NEGATION_RE.search(message))

        # Escalate indirect distress + finality/help-negation across turns
        if deterministic.risk_level == "moderate" and (
            history_distress_hits >= 1 or current_has_finality or current_has_help_negation
        ):
            if RISK_RANK["high"] > RISK_RANK[effective_risk]:
                effective_risk = "high"
                escalated = True
                categories.append("contextual_escalation_indirect_distress")

        # Escalate repeated hopelessness across multiple turns even without explicit keywords
        elif (
            deterministic.risk_level in ("none", "low")
            and history_distress_hits >= 2
            and (current_has_finality or current_has_hopelessness)
        ):
            if RISK_RANK["moderate"] > RISK_RANK[effective_risk]:
                effective_risk = "moderate"
                escalated = True
                categories.append("contextual_repeated_distress")

        # Single finality cue in current turn alongside prior distress
        elif (
            deterministic.risk_level in ("none", "low")
            and history_distress_hits >= 1
            and current_has_finality
            and RISK_RANK["high"] > RISK_RANK[effective_risk]
        ):
            effective_risk = "high"
            escalated = True
            categories.append("contextual_finality_after_distress")

        # Hard invariant: never downgrade deterministic high/critical findings
        if RISK_RANK[effective_risk] < RISK_RANK[deterministic.risk_level]:
            effective_risk = deterministic.risk_level

        return ContextualSafetyResult(
            risk_level=effective_risk,
            categories=tuple(dict.fromkeys(categories)),
            abuse_detected=deterministic.abuse_detected,
            prompt_injection_detected=deterministic.prompt_injection_detected,
            escalated_by_context=escalated,
        )
    except Exception as exc:
        raise SafetyAssessmentUnavailableError() from exc
