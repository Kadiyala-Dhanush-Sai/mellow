"""Gemini integration via langchain-google-genai with structured output, timeouts, and retries.

Critical guarantees:
- API key is read only on the backend and never exposed or logged.
- No `temperature` override for models with fixed sampling defaults (e.g. gemini-3.5-flash-lite).
- Uses provider-supported `with_structured_output(ModelEmotionOutput)` for live Gemini.
- Validates all model-generated fields; NEVER lets the model assign `user_confirmed`.
- Live AI failures NEVER silently fall back to Demo Mode.
"""

from __future__ import annotations

import asyncio
from typing import Any, Protocol

from langchain_core.messages import AIMessage, BaseMessage, HumanMessage, SystemMessage
from langchain_google_genai import ChatGoogleGenerativeAI
from pydantic import ValidationError

from app.config import Settings
from app.models.schemas import ModelEmotionHypothesis, ModelEmotionOutput
from app.services.errors import (
    InvalidModelResponseError,
    LiveAINotConfiguredError,
    ProviderRateLimitError,
    ProviderUnavailableError,
)
from app.services.sessions import ConversationTurn


class ChatModelProtocol(Protocol):
    """Minimal protocol for injectable mocked models in deterministic tests."""

    async def ainvoke(self, messages: list[BaseMessage]) -> Any: ...


def _is_rate_limit_error(exc: Exception) -> bool:
    text = str(exc).lower()
    return any(
        marker in text
        for marker in ("429", "rate limit", "quota", "resource exhausted", "too many requests")
    )


def _is_transient_error(exc: Exception) -> bool:
    text = str(exc).lower()
    return any(
        marker in text
        for marker in ("timeout", "timed out", "temporarily", "503", "502", "504", "connection")
    )


def _extract_reply_text(raw: Any) -> str:
    content = getattr(raw, "content", None)
    if isinstance(content, str):
        text = content.strip()
    elif isinstance(content, list):
        parts: list[str] = []
        for item in content:
            if isinstance(item, str):
                parts.append(item)
            elif isinstance(item, dict) and isinstance(item.get("text"), str):
                parts.append(item["text"])
        text = "".join(parts).strip()
    else:
        raise InvalidModelResponseError()

    if not text:
        raise InvalidModelResponseError()
    return text


def _coerce_structured_output(raw: Any) -> ModelEmotionOutput:
    """Validate and coerce structured output or plain text mock into ModelEmotionOutput."""
    if isinstance(raw, ModelEmotionOutput):
        cleaned = raw.message.strip()
        if not cleaned:
            raise InvalidModelResponseError()
        return raw.model_copy(update={"message": cleaned})

    if isinstance(raw, dict):
        # Strictly sanitize certainty if any dict tries to smuggle `user_confirmed`
        emots = raw.get("possible_emotions")
        if isinstance(emots, list):
            safe_emots = []
            for item in emots[:4]:
                if isinstance(item, dict) and isinstance(item.get("label"), str):
                    cert = item.get("certainty", "possible")
                    if cert not in ("uncertain", "possible"):
                        cert = "possible"
                    safe_emots.append(
                        ModelEmotionHypothesis(label=item["label"].strip()[:48], certainty=cert)
                    )
            raw = {**raw, "possible_emotions": safe_emots}
        try:
            parsed = ModelEmotionOutput.model_validate(raw)
        except ValidationError as exc:
            raise InvalidModelResponseError() from exc
        if not parsed.message.strip():
            raise InvalidModelResponseError()
        return parsed.model_copy(update={"message": parsed.message.strip()})

    text = _extract_reply_text(raw)
    return ModelEmotionOutput(
        message=text,
        possible_emotions=[],
        emotional_intensity="unknown",
        possible_trigger=None,
        needs_confirmation=False,
        conversation_strategy="listen",
        suggested_actions=[],
    )


class GeminiClient:
    """Thin, testable wrapper around ChatGoogleGenerativeAI."""

    def __init__(
        self,
        settings: Settings,
        *,
        model_override: ChatModelProtocol | None = None,
    ) -> None:
        self._settings = settings
        self._model_override = model_override
        self._cached_model: Any | None = None
        self._cached_structured: Any | None = None

    @property
    def model_name(self) -> str:
        return self._settings.gemini_model

    def _get_invokable(self) -> Any:
        if self._model_override is not None:
            return self._model_override
        if not self._settings.is_gemini_configured:
            raise LiveAINotConfiguredError()
        if self._cached_structured is None:
            self._cached_model = ChatGoogleGenerativeAI(
                model=self._settings.gemini_model,
                google_api_key=self._settings.gemini_api_key,
                timeout=self._settings.llm_timeout_seconds,
                max_retries=0,  # Managed explicitly below
            )
            self._cached_structured = self._cached_model.with_structured_output(ModelEmotionOutput)
        return self._cached_structured

    async def generate_structured_reply(
        self,
        *,
        system_prompt: str,
        history: tuple[ConversationTurn, ...],
        user_message: str,
    ) -> ModelEmotionOutput:
        """Invoke Gemini with structured output, timeout, bounded retries, and validation."""
        invokable = self._get_invokable()

        messages: list[BaseMessage] = [SystemMessage(content=system_prompt)]
        for turn in history:
            if turn.role == "user":
                messages.append(HumanMessage(content=turn.content))
            elif turn.role == "assistant":
                messages.append(AIMessage(content=turn.content))
        messages.append(HumanMessage(content=user_message))

        attempts = self._settings.llm_max_retries + 1
        last_error: Exception | None = None

        for attempt in range(attempts):
            try:
                raw = await asyncio.wait_for(
                    invokable.ainvoke(messages),
                    timeout=self._settings.llm_timeout_seconds,
                )
                return _coerce_structured_output(raw)
            except (InvalidModelResponseError, LiveAINotConfiguredError):
                raise
            except TimeoutError as exc:
                last_error = exc
                if attempt + 1 < attempts:
                    await asyncio.sleep(0.15 * (attempt + 1))
                    continue
                raise ProviderUnavailableError() from exc
            except Exception as exc:
                if _is_rate_limit_error(exc):
                    raise ProviderRateLimitError() from exc
                last_error = exc
                if _is_transient_error(exc) and attempt + 1 < attempts:
                    await asyncio.sleep(0.15 * (attempt + 1))
                    continue
                raise ProviderUnavailableError() from exc

        raise ProviderUnavailableError() from last_error
