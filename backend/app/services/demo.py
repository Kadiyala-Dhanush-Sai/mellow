"""Explicit deterministic Demo Mode responder.

Demo responses are ALWAYS clearly marked `mode="demo"` and `is_demo=True`.
They never masquerade as live Gemini responses and still pass through the full
layered safety pipeline and independent output validator.
"""

from __future__ import annotations

import re

from app.models.schemas import LanguagePreference, SupportIntent

_TELUGU_SCRIPT_RE = re.compile(r"[\u0C00-\u0C7F]")
_ROMAN_TELUGU_HINT_RE = re.compile(
    r"\b(nenu|naaku|naku|meeru|chala|baaga|baga|ledu|ledhu|undi|undhi|enti|emiti|kadu|kaadhu|badha|cheppu)\b",
    re.IGNORECASE,
)


def detect_response_language(
    message: str,
    preference: LanguagePreference,
) -> LanguagePreference:
    """Infer response language conservatively when preference is 'auto'."""
    if preference != "auto":
        return preference
    if _TELUGU_SCRIPT_RE.search(message):
        return "te"
    if _ROMAN_TELUGU_HINT_RE.search(message):
        return "te-roman"
    return "en"


def generate_demo_reply(
    *,
    message: str,
    language: LanguagePreference,
    support_intent: SupportIntent | None,
) -> str:
    """Generate a calm, deterministic, empathetic Demo Mode reply."""
    lang = detect_response_language(message, language)

    if support_intent == "advice":
        if lang == "te":
            return (
                "[డెమో మోడ్] మీరు సలహా అడిగినందుకు ధన్యవాదాలు. ఇది చిన్న మొదటి అడుగు మాత్రమే: "
                "ఇప్పుడు మీకు భారంగా ఉన్న ఒక్క చిన్న విషయాన్ని మాత్రమే వేరు చేయడానికి ప్రయత్నించండి. "
                "దానిలో ఇప్పుడు మీ నియంత్రణలో ఉన్న ఒక్క భాగం ఏమిటి?"
            )
        if lang == "te-roman":
            return (
                "[Demo Mode] Meeru ideas adiginanduku thanks. Oka chinna first step: "
                "ippudu mee mind lo ekkuva bhaaram anipisthunna okka vishayanni matrame pick cheyandi. "
                "Andulo mee control lo unna oka small step emi ayyi undochu?"
            )
        return (
            "[Demo Mode] Thanks for asking for a gentle perspective. Rather than fixing everything "
            "at once, one small step is picking just one piece of this that feels slightly lighter "
            "to handle today. Which part feels most within your reach right now?"
        )

    if support_intent == "distraction":
        if lang == "te":
            return (
                "[డెమో మోడ్] కొన్నిసార్లు మనసుకు కొంచెం విరామం ఇవ్వడం మంచిదే. "
                "మీ చుట్టూ ఉన్న మూడు నెమ్మదైన రంగులను గమనించడానికి ప్రయత్నించండి. "
                "ఇప్పుడు మీకు ప్రశాంతంగా అనిపించే రంగు ఏది?"
            )
        if lang == "te-roman":
            return (
                "[Demo Mode] Konnisarlu mind ki chinna break ivvadam chala manchidi. "
                "Mee chuttu kanipinche 3 soft colors ni slow ga notice cheyandi. "
                "Ippudu meeku calm ga anipinche color edaina unda?"
            )
        return (
            "[Demo Mode] Taking a quiet breather is completely valid. If you'd like a gentle shift "
            "in focus, try noticing three calm colors or textures somewhere in the room around you. "
            "What's the first one that catches your eye?"
        )

    # Default: listen first, reflect with humility, ask one meaningful question
    if lang == "te":
        return (
            "[డెమో మోడ్] మీరు ఇది పంచుకున్నందుకు ధన్యవాదాలు. నేను తప్పుగా అర్థం చేసుకోకూడదు — "
            "ఇప్పుడు మీకు ఇది కొంచెం బరువుగా అనిపిస్తున్నట్లు తోస్తోంది. "
            "ఇప్పుడు నేను కేవలం వినాలా, లేక చిన్న ఆలోచనలు పంచుకోమంటారా?"
        )
    if lang == "te-roman":
        return (
            "[Demo Mode] Meeru idi share chesinanduku thanks. Nenu wrong ga guess cheyali anukovadam ledu — "
            "konchem bhaaram ga leda tiring ga anipisthunnattu undi. "
            "Ippudu nenu just vinala, leda chinna suggestions kavala?"
        )
    return (
        "[Demo Mode] Thank you for sharing that with me. I don't want to assume exactly how this feels "
        "for you, though it sounds like it's taking up real space right now. "
        "Would you prefer that I just listen for a bit, or would a gentle idea feel more helpful?"
    )
