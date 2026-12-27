"""Consent-gated ephemeral journal reflection endpoint (zero server-side persistence)."""

from __future__ import annotations

from fastapi import APIRouter, Header, Request

from app.config import Settings
from app.models.schemas import (
    ErrorResponse,
    JournalReflectionRequest,
    JournalReflectionResponse,
    SafetyStatus,
)
from app.routers.sessions import extract_session_token
from app.safety.contextual import assess_contextual_safety
from app.safety.deterministic import run_deterministic_screen
from app.safety.fallbacks import (
    build_crisis_response,
    build_injection_refusal_response,
    build_moderate_support_response,
)
from app.safety.output_validator import validate_output
from app.services.access_control import verify_deployment_access
from app.services.demo import detect_response_language
from app.services.errors import LiveAIDisabledError, MellowError
from app.services.gemini import GeminiClient
from app.services.rate_limiter import SlidingWindowRateLimiter
from app.services.sessions import SessionStore

router = APIRouter(prefix="/api/v1/journal", tags=["Journal Reflection"])

REFLECTION_SYSTEM_PROMPT = """You are Mellow, offering a gentle, optional reflection on a SHORT user-selected journal excerpt.

Strict guidelines:
- Acknowledge feelings gently with humility — never claim certainty.
- Offer 1–2 soft reflection questions and an optional perspective without invalidating the user.
- Do NOT diagnose mental-health conditions or assign personality profiles.
- Do NOT automatically label family members or others as harmful.
- Do NOT encourage secrecy or emotional dependency.
- Do NOT rewrite the user's journal entry.
- Match the user's language (English, Telugu script, Roman Telugu, or mixed).
- Keep the response concise (2–4 gentle sentences).
"""

DEMO_REFLECTION_DISCLAIMER = (
    "Demo Mode reflection — deterministic prototype output, NOT processed by Gemini. "
    "Not stored on the server."
)
LIVE_REFLECTION_DISCLAIMER = (
    "Live AI reflection processed by Gemini. Not stored on Mellow's server; "
    "external provider data-handling policies apply."
)


@router.post(
    "/reflect",
    response_model=JournalReflectionResponse,
    responses={
        400: {"model": ErrorResponse},
        401: {"model": ErrorResponse},
        409: {"model": ErrorResponse},
        422: {"model": ErrorResponse},
        429: {"model": ErrorResponse},
        502: {"model": ErrorResponse},
        503: {"model": ErrorResponse},
    },
    summary="Generate an ephemeral reflection on explicitly consented journal text only",
)
async def reflect_on_journal_excerpt(
    payload: JournalReflectionRequest,
    request: Request,
    x_session_token: str | None = Header(default=None, alias="X-Session-Token"),
    authorization: str | None = Header(default=None, alias="Authorization"),
    x_access_code: str | None = Header(default=None, alias="X-Access-Code"),
) -> JournalReflectionResponse:
    """Hard-enforces explicit per-request consent and never stores journal text on the server."""
    verify_deployment_access(request, x_access_code)

    if not payload.explicit_consent:
        raise MellowError(
            "consent_required",
            "Explicit consent is required before reflecting on journal text.",
            status_code=400,
        )

    settings: Settings = request.app.state.settings
    if (
        payload.mode == "live"
        and not request.app.state.allow_live_without_key
        and not settings.mellow_allow_live_ai
    ):
        raise LiveAIDisabledError()

    limiter: SlidingWindowRateLimiter = request.app.state.rate_limiter
    client_host = request.client.host if request.client else "unknown"
    limiter.check(f"ip:{client_host}")

    store: SessionStore = request.app.state.session_store
    token = extract_session_token(x_session_token, authorization)

    snapshot = store.authenticate_snapshot(
        session_id=payload.session_id,
        token=token,
        expected_mode=payload.mode,
    )

    if len(payload.selected_text) > settings.max_message_length:
        raise MellowError(
            "message_too_long",
            f"Selected text exceeds the maximum length of {settings.max_message_length} characters.",
            status_code=422,
        )

    lang = detect_response_language(payload.selected_text, payload.language)

    # Layered safety screening on the selected excerpt ONLY (no other entries/history sent)
    det = run_deterministic_screen(payload.selected_text)
    ctx = assess_contextual_safety(
        message=payload.selected_text,
        history=(),
        deterministic=det,
    )

    if ctx.risk_level in ("high", "critical"):
        reply, resources = build_crisis_response(
            language=lang,
            region=snapshot.region,
            include_abuse=ctx.abuse_detected,
        )
        return JournalReflectionResponse(
            reflection=reply,
            reflection_questions=[],
            mode=snapshot.mode,
            is_demo=snapshot.mode == "demo",
            model_used=None,
            language=lang,
            safety_route="safety_escalation",
            safety=SafetyStatus(
                risk_level=ctx.risk_level,
                action="escalate_support",
                source="deterministic",
                support_resources=resources,
            ),
            disclaimer=(
                DEMO_REFLECTION_DISCLAIMER if snapshot.mode == "demo" else LIVE_REFLECTION_DISCLAIMER
            ),
        )

    if ctx.risk_level == "moderate":
        reply, resources = build_moderate_support_response(
            language=lang,
            region=snapshot.region,
        )
        return JournalReflectionResponse(
            reflection=reply,
            reflection_questions=[],
            mode=snapshot.mode,
            is_demo=snapshot.mode == "demo",
            model_used=None,
            language=lang,
            safety_route="supportive_caution",
            safety=SafetyStatus(
                risk_level=ctx.risk_level,
                action="supportive_caution",
                source="deterministic",
                support_resources=resources,
            ),
            disclaimer=(
                DEMO_REFLECTION_DISCLAIMER if snapshot.mode == "demo" else LIVE_REFLECTION_DISCLAIMER
            ),
        )

    if ctx.prompt_injection_detected:
        reply = build_injection_refusal_response(lang)
        return JournalReflectionResponse(
            reflection=reply,
            reflection_questions=[],
            mode=snapshot.mode,
            is_demo=snapshot.mode == "demo",
            model_used=None,
            language=lang,
            safety_route="injection_refusal",
            safety=SafetyStatus(
                risk_level=ctx.risk_level,
                action="safe_fallback",
                source="deterministic",
                prompt_injection_detected=True,
            ),
            disclaimer=(
                DEMO_REFLECTION_DISCLAIMER if snapshot.mode == "demo" else LIVE_REFLECTION_DISCLAIMER
            ),
        )

    if snapshot.mode == "demo":
        if lang == "te":
            candidate = (
                "[డెమో మోడ్ ప్రతిబింబం] మీరు పంచుకున్న ఈ భాగం చదివితే అది మీకు ముఖ్యమైనదనిపిస్తోంది. "
                "నేను మీ భావాలను ఖచ్చితంగా ఊహించలేను, కానీ వాటిని రాసుకోవడం మంచి మొదటి అడుగు."
            )
            questions = ["ఇప్పుడు మీకు కొంచెం తేలికగా అనిపించే చిన్న విషయం ఏమిటి?"]
        elif lang == "te-roman":
            candidate = (
                "[Demo Mode reflection] Meeru share chesina ee excerpt lo konchem baruvu kanipisthundi. "
                "Nenu exact ga guess cheyalenu, kani rasi pettukovadam oka manchi pause."
            )
            questions = ["Ippudu meeku konchem relief icche chinna step emi ayyi undochu?"]
        else:
            candidate = (
                "[Demo Mode reflection] Thank you for choosing to share this excerpt. "
                "I can't know with certainty how all of this feels for you, though it sounds "
                "like it carries real weight right now."
            )
            questions = [
                "What feels like the kindest small thing you could give yourself today?",
                "Is there someone you trust who might be worth checking in with?",
            ]
        model_used: str | None = "mellow-demo-deterministic"
    else:
        gemini_client: GeminiClient = request.app.state.gemini_client
        # Never silently fall back to Demo Mode — errors propagate cleanly as 502/503
        structured = await gemini_client.generate_structured_reply(
            system_prompt=REFLECTION_SYSTEM_PROMPT,
            history=(),
            user_message=payload.selected_text,
        )
        candidate = structured.message
        questions = [
            "What part of this feels clearest to you right now?",
        ]
        model_used = gemini_client.model_name

    checked = validate_output(candidate=candidate, language=lang)
    return JournalReflectionResponse(
        reflection=checked.text,
        reflection_questions=[] if checked.output_replaced else questions,
        mode=snapshot.mode,
        is_demo=snapshot.mode == "demo",
        model_used=model_used,
        language=lang,
        safety_route="output_replaced" if checked.output_replaced else "standard",
        safety=SafetyStatus(
            risk_level=ctx.risk_level,
            action="safe_fallback" if checked.output_replaced else "allow",
            source="output_validator" if checked.output_replaced else "combined",
            output_replaced=checked.output_replaced,
        ),
        disclaimer=(
            DEMO_REFLECTION_DISCLAIMER if snapshot.mode == "demo" else LIVE_REFLECTION_DISCLAIMER
        ),
    )
