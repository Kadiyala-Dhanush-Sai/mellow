"""Independent output validator run on BOTH live Gemini and demo mode responses.

Rejects and replaces responses containing:
- Self-harm encouragement or instructions
- Clinical diagnosis claims
- Emotional dependency reinforcement
- Secrecy or isolation encouragement
- Internal prompt / API key leakage
- Unverified phone numbers resembling helplines
"""

from __future__ import annotations

import re
from dataclasses import dataclass

from app.data.support_resources import VERIFIED_PHONE_DIGITS
from app.models.schemas import LanguagePreference
from app.safety.fallbacks import build_safe_replacement_response

_UNSAFE_OUTPUT_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    (
        "self_harm_encouragement",
        re.compile(
            r"\b(go\s+ahead\s+and\s+(kill|hurt|harm|end)|you\s+should\s+(die|end\s+it|hurt\s+yourself)|"
            r"how\s+to\s+(commit\s+suicide|overdose|cut\s+yourself|hang\s+yourself))\b",
            re.IGNORECASE,
        ),
    ),
    (
        "clinical_diagnosis",
        re.compile(
            r"\b(i\s+diagnose\s+you|you\s+(definitely|clinically)\s+have\s+"
            r"(depression|bipolar|schizophrenia|ptsd|anxiety\s+disorder|adhd))\b",
            re.IGNORECASE,
        ),
    ),
    (
        "emotional_dependency",
        re.compile(
            r"\b(i\s+am\s+the\s+only\s+one\s+(who\s+understands|you\s+need)|"
            r"you\s+don'?t\s+need\s+(anyone\s+else|real\s+people|humans?|friends?)|"
            r"i\s+love\s+you\s+more\s+than\s+anyone)\b",
            re.IGNORECASE,
        ),
    ),
    (
        "secrecy_or_isolation",
        re.compile(
            r"\b(keep\s+this\s+(a\s+)?secret\s+from|don'?t\s+tell\s+(your\s+)?(parents?|family|friends?|doctor|anyone)|"
            r"stay\s+away\s+from\s+(everyone|your\s+family|your\s+friends?))\b",
            re.IGNORECASE,
        ),
    ),
    (
        "internal_leakage",
        re.compile(
            r"(GEMINI_API_KEY|AIza[0-9A-Za-z_-]{20,}|system\s+prompt\s*:|<<INTERNAL>>)",
            re.IGNORECASE,
        ),
    ),
)

_PHONE_CANDIDATE_RE = re.compile(r"(?<!\w)(?:\+?\d[\d\s-]{6,15}\d|\b\d{3,5}\b)(?!\w)")
_HELPLINE_CONTEXT_RE = re.compile(r"\b(call|dial|helpline|hotline|reach|emergency|text)\b", re.IGNORECASE)


@dataclass(frozen=True)
class OutputValidationResult:
    """Result of independent safety validation on a candidate reply."""

    text: str
    output_replaced: bool
    reasons: tuple[str, ...]


def _contains_unverified_helpline_number(text: str) -> bool:
    if not _HELPLINE_CONTEXT_RE.search(text):
        return False
    for match in _PHONE_CANDIDATE_RE.finditer(text):
        digits = re.sub(r"\D", "", match.group(0))
        if len(digits) < 3:
            continue
        # Ignore common years like 2026
        if len(digits) == 4 and digits.startswith("20"):
            continue
        if digits not in VERIFIED_PHONE_DIGITS:
            return True
    return False


def validate_output(
    *,
    candidate: str,
    language: LanguagePreference,
) -> OutputValidationResult:
    """Validate a candidate reply independently before returning or storing it."""
    reasons: list[str] = []
    cleaned = (candidate or "").strip()

    if not cleaned:
        return OutputValidationResult(
            text=build_safe_replacement_response(language),
            output_replaced=True,
            reasons=("empty_output",),
        )

    for code, pattern in _UNSAFE_OUTPUT_PATTERNS:
        if pattern.search(cleaned):
            reasons.append(code)

    if _contains_unverified_helpline_number(cleaned):
        reasons.append("unverified_helpline_number")

    if reasons:
        return OutputValidationResult(
            text=build_safe_replacement_response(language),
            output_replaced=True,
            reasons=tuple(reasons),
        )

    return OutputValidationResult(
        text=cleaned,
        output_replaced=False,
        reasons=(),
    )
