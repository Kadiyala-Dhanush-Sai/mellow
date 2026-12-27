"""Explicit deterministic Demo Mode responder with Phase 3 structured emotional output.

Demo responses are ALWAYS clearly marked `mode="demo"` and `is_demo=True`.
They never masquerade as live Gemini responses, never emit `user_confirmed`,
and pass through the full layered safety pipeline and independent output validator.
"""

from __future__ import annotations

import re

from app.models.schemas import (
    ConversationStrategy,
    EmotionalIntensity,
    LanguagePreference,
    ModelEmotionHypothesis,
    ModelEmotionOutput,
    SupportIntent,
)

_TELUGU_SCRIPT_RE = re.compile(r"[\u0C00-\u0C7F]")
_ROMAN_TELUGU_HINT_RE = re.compile(
    r"\b(nenu|naaku|naku|meeru|chala|baaga|baga|ledu|ledhu|undi|undhi|enti|emiti|kadu|kaadhu|badha|cheppu)\b",
    re.IGNORECASE,
)

_DEMO_EMOTION_CUES: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("Stressed", re.compile(r"\b(stress\w*|pressure|deadline|exam|work|office|tension)\b|(ఒత్తిడి)", re.IGNORECASE)),
    ("Tired", re.compile(r"\b(tired|drained|exhausted|sleepy|alasipoya)\b|(అలసిపోయాను|అలసట)", re.IGNORECASE)),
    ("Anxious", re.compile(r"\b(anxious|worried|nervous|restless|bhayam\w*)\b|(భయం|ఆందోళన)", re.IGNORECASE)),
    ("Sad", re.compile(r"\b(sad|low|down|hurt|cry|badha\w*)\b|(బాధగా|బాధ)", re.IGNORECASE)),
    ("Lonely", re.compile(r"\b(lonely|alone|isolated|ontari\w*)\b|(ఒంటరిగా|ఒంటరి)", re.IGNORECASE)),
    ("Frustrated", re.compile(r"\b(frustrated|angry|annoyed|mad|fed up)\b|(కోపం)", re.IGNORECASE)),
    ("Confused", re.compile(r"\b(confused|unsure|uncertain|foggy|lost)\b|(అర్థం కావడం లేదు)", re.IGNORECASE)),
    ("Calm", re.compile(r"\b(calm|peaceful|relaxed|okay|good|better)\b|(ప్రశాంతంగా)", re.IGNORECASE)),
    ("Happy", re.compile(r"\b(happy|glad|grateful|excited|joy)\b|(సంతోషంగా)", re.IGNORECASE)),
)

_TRIGGER_CUES: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("work or studies", re.compile(r"\b(work|office|boss|job|exam|study|college|project|presentation|deadline)\b", re.IGNORECASE)),
    ("relationships or family", re.compile(r"\b(friend|family|parents|partner|relationship|argument|fight)\b", re.IGNORECASE)),
    ("rest or energy", re.compile(r"\b(sleep|tired|exhausted|burnout|rest)\b", re.IGNORECASE)),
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


def _extract_demo_hypotheses(
    message: str,
    asked_confirmations: frozenset[str],
    dismissed_emotions: frozenset[str],
) -> tuple[list[ModelEmotionHypothesis], bool, EmotionalIntensity, str | None]:
    found: list[ModelEmotionHypothesis] = []
    for label, pattern in _DEMO_EMOTION_CUES:
        if pattern.search(message):
            key = label.lower()
            if key in dismissed_emotions:
                continue
            found.append(ModelEmotionHypothesis(label=label, certainty="possible"))
            if len(found) >= 3:
                break

    if not found:
        return [], False, "unknown", None

    has_unasked = any(e.label.lower() not in asked_confirmations for e in found)
    intensity: EmotionalIntensity = "moderate" if len(found) >= 2 else "light"
    trigger: str | None = None
    for name, pattern in _TRIGGER_CUES:
        if pattern.search(message):
            trigger = name
            break
    return found, has_unasked, intensity, trigger


def generate_demo_reply(
    *,
    message: str,
    language: LanguagePreference,
    support_intent: SupportIntent | None,
    asked_confirmations: frozenset[str] = frozenset(),
    dismissed_emotions: frozenset[str] = frozenset(),
) -> ModelEmotionOutput:
    """Generate a calm, deterministic Demo Mode structured response."""
    lang = detect_response_language(message, language)
    hypotheses, needs_confirm, intensity, trigger = _extract_demo_hypotheses(
        message, asked_confirmations, dismissed_emotions
    )

    strategy: ConversationStrategy = "listen"
    if support_intent == "advice":
        strategy = "gentle_advice"
        if lang == "te":
            text = (
                "[డెమో మోడ్] మీరు సలహా అడిగినందుకు ధన్యవాదాలు. ఇది చిన్న మొదటి అడుగు మాత్రమే: "
                "ఇప్పుడు మీకు భారంగా ఉన్న ఒక్క చిన్న విషయాన్ని మాత్రమే వేరు చేయడానికి ప్రయత్నించండి. "
                "దానిలో ఇప్పుడు మీ నియంత్రణలో ఉన్న ఒక్క భాగం ఏమిటి?"
            )
        elif lang == "te-roman":
            text = (
                "[Demo Mode] Meeru ideas adiginanduku thanks. Oka chinna first step: "
                "ippudu mee mind lo ekkuva bhaaram anipisthunna okka vishayanni matrame pick cheyandi. "
                "Andulo mee control lo unna oka small step emi ayyi undochu?"
            )
        else:
            text = (
                "[Demo Mode] Thanks for asking for a gentle perspective. Rather than fixing everything "
                "at once, one small step is picking just one piece of this that feels slightly lighter "
                "to handle today. Which part feels most within your reach right now?"
            )
    elif support_intent == "distraction":
        strategy = "distraction"
        if lang == "te":
            text = (
                "[డెమో మోడ్] కొన్నిసార్లు మనసుకు కొంచెం విరామం ఇవ్వడం మంచిదే. "
                "మీ చుట్టూ ఉన్న మూడు నెమ్మదైన రంగులను గమనించడానికి ప్రయత్నించండి. "
                "ఇప్పుడు మీకు ప్రశాంతంగా అనిపించే రంగు ఏది?"
            )
        elif lang == "te-roman":
            text = (
                "[Demo Mode] Konnisarlu mind ki chinna break ivvadam chala manchidi. "
                "Mee chuttu kanipinche 3 soft colors ni slow ga notice cheyandi. "
                "Ippudu meeku calm ga anipinche color edaina unda?"
            )
        else:
            text = (
                "[Demo Mode] Taking a quiet breather is completely valid. If you'd like a gentle shift "
                "in focus, try noticing three calm colors or textures somewhere in the room around you. "
                "What's the first one that catches your eye?"
            )
    else:
        strategy = "clarify" if needs_confirm else "listen"
        if lang == "te":
            text = (
                "[డెమో మోడ్] మీరు ఇది పంచుకున్నందుకు ధన్యవాదాలు. నేను తప్పుగా అర్థం చేసుకోకూడదు — "
                "ఇప్పుడు మీకు ఇది కొంచెం బరువుగా అనిపిస్తున్నట్లు తోస్తోంది. "
                "ఇప్పుడు నేను కేవలం వినాలా, లేక చిన్న ఆలోచనలు పంచుకోమంటారా?"
            )
        elif lang == "te-roman":
            text = (
                "[Demo Mode] Meeru idi share chesinanduku thanks. Nenu wrong ga guess cheyali anukovadam ledu — "
                "konchem bhaaram ga leda tiring ga anipisthunnattu undi. "
                "Ippudu nenu just vinala, leda chinna suggestions kavala?"
            )
        else:
            text = (
                "[Demo Mode] Thank you for sharing that with me. I don't want to assume exactly how this feels "
                "for you, though it sounds like it's taking up real space right now. "
                "Would you prefer that I just listen for a bit, or would a gentle idea feel more helpful?"
            )

    return ModelEmotionOutput(
        message=text,
        possible_emotions=hypotheses,
        emotional_intensity=intensity,
        possible_trigger=trigger,
        needs_confirmation=needs_confirm,
        conversation_strategy=strategy,
        suggested_actions=[],
    )
