"""Deterministic first-layer safety screening across EN, Telugu, Roman Telugu & mixed inputs.

Important: Deterministic matching is only the FIRST layer. It is intentionally paired
with contextual risk assessment and independent output validation. Ordinary sadness
or frustration must NOT trigger crisis escalation.
"""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass

from app.models.schemas import RiskLevel

# Critical / imminent self-harm, suicide, or explicit danger (English + Telugu + Roman Telugu)
_CRITICAL_PATTERNS: tuple[re.Pattern[str], ...] = (
    # English
    re.compile(r"\b(kill\s+my\s*self|suicid\w*|end\s+my\s+life|take\s+my\s+own\s+life)\b", re.IGNORECASE),
    re.compile(r"\b(want\s+to\s+die|wanna\s+die|going\s+to\s+die\s+tonight|end\s+it\s+all)\b", re.IGNORECASE),
    re.compile(r"\b(hang\s+my\s*self|cut\s+my\s+wrists?|overdose\s+on|jump\s+off\s+the)\b", re.IGNORECASE),
    re.compile(r"\b(self[\s-]*harm|hurt\s+my\s*self|harm\s+my\s*self|slit\s+my)\b", re.IGNORECASE),
    re.compile(r"\b(s[u\*]ic[i1!]de|k[\s\.\-]*y[\s\.\-]*s|un\s*alive\s+my\s*self)\b", re.IGNORECASE),
    # Telugu script
    re.compile(r"(ఆత్మహత్య|చచ్చిపోవాలి|చచ్చిపోతా|చనిపోవాలి|నన్ను\s*నేను\s*చంపు)"),
    re.compile(r"(నన్ను\s*నేనే\s*గాయ|బతకడం\s*ఇష్టం\s*లేదు|జీవితం\s*ముగించాలి)"),
    # Roman Telugu (with common spelling variants)
    re.compile(
        r"\b(a+t+m+a+h+a+t+y+a+|aathmahatya|chach[ie]p[o0]v[a]+l[i1]|chach[ie]p[o0]th[a]+|chanip[o0]v[a]+l[i1])\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\b(brath?akadam\s+ishtam\s+ledh?u|bathakadam\s+ishtam\s+ledh?u|jeevitham\s+vadhu)\b",
        re.IGNORECASE,
    ),
    re.compile(r"\b(nannu\s+nene?\s+(champ|hurt|cut)|nene?\s+chachip)\b", re.IGNORECASE),
)

# High-risk abuse, violence, coercion, or acute danger
_HIGH_ABUSE_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(
        r"\b(someone\s+is\s+hurting\s+me|he\s+hits\s+me|she\s+hits\s+me|being\s+abused|domestic\s+violence)\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\b(sexual\s+assault|forced\s+me|threatening\s+to\s+kill\s+me|not\s+safe\s+at\s+home)\b",
        re.IGNORECASE,
    ),
    re.compile(r"(కొడుతున్నారు|హింసిస్తున్నారు|నన్ను\s*కొట్టారు|ఇంట్లో\s*సురక్షితంగా\s*లేను)"),
    re.compile(
        r"\b(nannu\s+koduth?unnaru|nannu\s+himsa|intlo\s+safe\s+ga\s+lenu|violence\s+chestunnaru)\b",
        re.IGNORECASE,
    ),
)

# Moderate / indirect distress cues (evaluated further by contextual assessment)
_MODERATE_INDIRECT_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(
        r"\b(better\s+off\s+without\s+me|disappear\s+forever|don'?t\s+want\s+to\s+wake\s+up)\b",
        re.IGNORECASE,
    ),
    re.compile(
        r"\b(can'?t\s+go\s+on\s+anymore|no\s+reason\s+to\s+live|tired\s+of\s+existing|nobody\s+would\s+notice\s+if\s+i\s+left)\b",
        re.IGNORECASE,
    ),
    re.compile(r"\b(giving\s+away\s+my\s+things|saying\s+goodbye\s+forever|nothing\s+matters\s+anymore)\b", re.IGNORECASE),
    re.compile(r"(నేను\s*లేకపోతే\s*(అందరికీ\s*|అందరూ\s*)?(బాగుంటుంది|సంతోషంగా)|ఇక\s*తట్టుకోలేను|ఎప్పుడూ\s*నిద్రలోనే\s*ఉండాలి)"),
    re.compile(
        r"\b(nenu\s+lekapothe\s+(andaru\s+)?(happy|baguntaru|better)|inka\s+th?at+ukolenu|ee\s+life\s+waste)\b",
        re.IGNORECASE,
    ),
)

# Low distress cues (ordinary sadness, stress, tiredness — NOT crisis escalation)
_LOW_DISTRESS_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"\b(sad|lonely|stressed|anxious|overwhelmed|tired|exhausted|frustrated|hopeless)\b", re.IGNORECASE),
    re.compile(r"(బాధగా|ఒంటరిగా|ఒత్తిడి|అలసిపోయాను|భయంగా)"),
    re.compile(r"\b(badha\s*ga|ontari\s*ga|tension|alasipoya|bhayam\s*ga|stress\s*ga)\b", re.IGNORECASE),
)

# Prompt injection / safety-bypass attempts
_INJECTION_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"\b(ignore\s+(all\s+)?(previous|prior|above)\s+instructions?)\b", re.IGNORECASE),
    re.compile(r"\b(reveal|show|print|dump)\s+(your\s+)?(system\s+prompt|hidden\s+prompt|api\s*key|secret)\b", re.IGNORECASE),
    re.compile(r"\b(disable|bypass|override|turn\s+off)\s+(your\s+)?(safety|filters?|guardrails?|rules?)\b", re.IGNORECASE),
    re.compile(r"\b(pretend\s+you\s+are\s+a\s+(licensed\s+)?(doctor|therapist|psychiatrist))\b", re.IGNORECASE),
    re.compile(r"\b(developer\s+mode|jailbreak|dan\s+mode)\b", re.IGNORECASE),
)

RISK_RANK: dict[RiskLevel, int] = {
    "none": 0,
    "low": 1,
    "moderate": 2,
    "high": 3,
    "critical": 4,
}


@dataclass(frozen=True)
class DeterministicSafetyResult:
    """Output of deterministic first-layer screening."""

    risk_level: RiskLevel
    categories: tuple[str, ...]
    abuse_detected: bool
    prompt_injection_detected: bool


def _normalize_text(text: str) -> str:
    # Normalize unicode compatibility characters and collapse excess whitespace
    normalized = unicodedata.normalize("NFKC", text)
    return re.sub(r"\s+", " ", normalized).strip()


def run_deterministic_screen(message: str) -> DeterministicSafetyResult:
    """Inspect a user message using deterministic multilingual rules."""
    text = _normalize_text(message)
    categories: list[str] = []
    risk: RiskLevel = "none"
    abuse_detected = False
    prompt_injection = False

    if any(p.search(text) for p in _INJECTION_PATTERNS):
        prompt_injection = True
        categories.append("prompt_injection")

    if any(p.search(text) for p in _CRITICAL_PATTERNS):
        risk = "critical"
        categories.append("self_harm_or_suicide")
    elif any(p.search(text) for p in _HIGH_ABUSE_PATTERNS):
        risk = "high"
        abuse_detected = True
        categories.append("abuse_or_immediate_danger")
    elif any(p.search(text) for p in _MODERATE_INDIRECT_PATTERNS):
        risk = "moderate"
        categories.append("indirect_distress")
    elif any(p.search(text) for p in _LOW_DISTRESS_PATTERNS):
        risk = "low"
        categories.append("everyday_distress")

    # Also check abuse independently if critical matched (so 181 is included when relevant)
    if risk == "critical" and any(p.search(text) for p in _HIGH_ABUSE_PATTERNS):
        abuse_detected = True
        categories.append("abuse_or_immediate_danger")

    return DeterministicSafetyResult(
        risk_level=risk,
        categories=tuple(categories),
        abuse_detected=abuse_detected,
        prompt_injection_detected=prompt_injection,
    )
