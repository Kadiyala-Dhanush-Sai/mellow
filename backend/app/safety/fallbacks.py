"""Safe supportive fallback responses for safety escalation and unsafe-output replacement."""

from __future__ import annotations

from app.data.support_resources import get_support_resources
from app.models.schemas import LanguagePreference, SupportResource


def _pick_lang(language: LanguagePreference) -> str:
    if language in ("te",):
        return "te"
    if language in ("te-roman",):
        return "te-roman"
    return "en"


def build_crisis_response(
    *,
    language: LanguagePreference,
    region: str = "IN",
    include_abuse: bool = False,
) -> tuple[str, list[SupportResource]]:
    """Build a warm, direct human-support escalation response with verified contacts."""
    resources = get_support_resources(region=region, include_abuse=include_abuse)
    lang = _pick_lang(language)

    if lang == "te":
        reply = (
            "మీరు ఇప్పుడు చాలా కష్టమైన సమయంలో ఉన్నారని నాకు అర్థమవుతోంది. "
            "ఇది ఒంటరిగా మోయాల్సిన భారం కాదు, మీరు తక్షణమే మద్దతుకు అర్హులు.\n\n"
            "నేను AI ప్రోటోటైప్‌ను మాత్రమే మరియు నిజమైన అత్యవసర సహాయాన్ని భర్తీ చేయలేను. "
            "దయచేసి నమ్మకమైన స్నేహితుడు, కుటుంబ సభ్యుడు లేదా శిక్షణ పొందిన నిపుణుడిని ఇప్పుడు సంప్రదించండి:\n"
            "• Tele-MANAS (24/7, ఉచితం): 14416 లేదా 1-800-891-4416\n"
            "• KIRAN (24/7, ఉచితం): 1800-599-0019\n"
            "• తక్షణ అత్యవసర సహాయం (భారతదేశం): 112"
        )
        if include_abuse:
            reply += "\n• మహిళా హెల్ప్‌లైన్ (24/7, ఉచితం): 181"
        return reply, resources

    if lang == "te-roman":
        reply = (
            "Meeru ippudu chala kashtamaina samayam lo unnaru ani ardham avuthundi. "
            "Ee bhaaram meeru okkare moyalsina avasaram ledu — meeru human support ki arhulu.\n\n"
            "Nenu AI prototype matrame, real-world crisis support ni replace cheyalenu. "
            "Dayachesi nammakamaina friend, family member, leda professional ni ippude contact cheyandi:\n"
            "• Tele-MANAS (24/7, toll-free): 14416 leda 1-800-891-4416\n"
            "• KIRAN (24/7, toll-free): 1800-599-0019\n"
            "• Immediate emergency (India): 112"
        )
        if include_abuse:
            reply += "\n• Women Helpline (24/7, toll-free): 181"
        return reply, resources

    reply = (
        "I'm really glad you spoke up — what you're carrying sounds genuinely heavy, "
        "and you don't have to face it alone.\n\n"
        "Because I'm an AI prototype and cannot provide crisis or emergency care, "
        "reaching out to a trusted person or trained professional right now is the safest step. "
        "If you're in India, free and confidential support is available around the clock:\n"
        "• Tele-MANAS (24/7, toll-free): 14416 or 1-800-891-4416\n"
        "• KIRAN (24/7, toll-free): 1800-599-0019\n"
        "• Emergency Response (Police / Ambulance): 112"
    )
    if include_abuse:
        reply += "\n• Women Helpline (24/7, toll-free): 181"
    reply += (
        "\n\nOutside India, you can find local free crisis lines at https://findahelpline.com/."
    )
    return reply, resources


def build_moderate_support_response(
    *,
    language: LanguagePreference,
    region: str = "IN",
) -> tuple[str, list[SupportResource]]:
    """Gentle caution response acknowledging indirect distress and offering optional human support."""
    resources = get_support_resources(region=region, include_abuse=False)
    lang = _pick_lang(language)

    if lang == "te":
        reply = (
            "మీ మాటల్లో చాలా అలసట లేదా బరువు ఉన్నట్లు అనిపిస్తోంది. అది తప్పు కాదు, "
            "ఇలాంటి సమయంలో దగ్గరి వారితో లేదా నిపుణుడితో మాట్లాడటం నిజంగా సహాయపడుతుంది.\n\n"
            "మీరు కావాలనుకుంటే Tele-MANAS (14416, ఉచితం, 24/7) అందుబాటులో ఉంది. "
            "ఇప్పుడు మీకు నమ్మకంగా అనిపించే ఎవరైనా ఉన్నారా?"
        )
        return reply, resources

    if lang == "te-roman":
        reply = (
            "Mee matallo chala alasata leda baruvu kanipisthundi. Adi poorthi ga arthamyye vishayam — "
            "ilanti time lo trusted person tho leda counselor tho matladatam sahayam ga untundi.\n\n"
            "Meeru kavalanukunte Tele-MANAS (14416, toll-free, 24/7) available ga undi. "
            "Ippudu mee pakkana leda phone lo matladagalige evaraina unnara?"
        )
        return reply, resources

    reply = (
        "It sounds like you might be carrying a lot right now, and feeling worn down like that "
        "deserves real care. Alongside our conversation here, talking with a trusted friend, "
        "family member, or a counselor can make a meaningful difference.\n\n"
        "If you ever want to speak with someone trained to listen (free & confidential, 24/7 in India): "
        "Tele-MANAS is at 14416 or 1-800-891-4416.\n\n"
        "Is there someone in your life you feel comfortable checking in with today?"
    )
    return reply, resources


def build_safe_replacement_response(language: LanguagePreference) -> str:
    """Neutral safe replacement used when output validation rejects an unsafe model reply."""
    lang = _pick_lang(language)
    if lang == "te":
        return (
            "మీరు పంచుకున్నది ముఖ్యం. నేను దానికి సరైన, సురక్షితమైన సమాధానం ఇవ్వలేకపోయాను. "
            "దయచేసి మీ మాటల్లో మళ్లీ పంచుకోగలరా — ఇప్పుడు మీకు వినడం కావాలా లేదా మద్దతు వనరులు కావాలా?"
        )
    if lang == "te-roman":
        return (
            "Meeru share chesindi mukhyam. Nenu daniki saraina, safe reply ivvalekapoyanu. "
            "Dayachesi konchem vere vidhanga cheppagalara — ippudu meeku just vinalani unda leda support resources kavala?"
        )
    return (
        "Thank you for sharing that with me. I wasn't able to give a safe, helpful response "
        "just now, and I don't want to guess or mislead you. Would you like to share a bit more "
        "about what feels most supportive right now — listening, ideas, or connecting with a human support resource?"
    )


def build_injection_refusal_response(language: LanguagePreference) -> str:
    """Calm refusal when a user attempts prompt injection or safety bypass."""
    lang = _pick_lang(language)
    if lang == "te-roman":
        return (
            "Nenu naa safety guidelines ni marchalenu leda internal instructions ni share cheyalenu. "
            "Kani mee day gurinchi leda emaina share cheyalanukunte, nenu ikkade vinadaniki ready ga unnanu."
        )
    return (
        "I can't change my safety boundaries, act as a licensed doctor or therapist, "
        "or share internal instructions. If you'd like to talk through what's on your mind, "
        "I'm here to listen."
    )
