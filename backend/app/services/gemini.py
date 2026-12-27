"""Gemini integration via langchain-google-genai with timeouts and bounded retries.

Critical guarantees:
- API key is read only on the backend and never exposed or logged.
- Transient failures use bounded retries; rate limits/quota exhaustion map to clean errors.
- Invalid or empty responses raise InvalidModelResponseError.
- Live AI failures NEVER silently fall back to Demo Mode.
"""

from __future__ import annotations

import asyncio
from typing import Any, Protocol

from langchain_core.messages import AIMessage, BaseMessage, HumanMessage, SystemMessage
from langchain_google_genai import ChatGoogleGenerativeAI

from app.config import Settings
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
        self._cached_model: ChatModelProtocol | None = None

    @property
    def model_name(self) -> str:
        return self._settings.gemini_model

    def _get_model(self) -> ChatModelProtocol:
        if self._model_override is not None:
            return self._model_override
        if not self._settings.is_gemini_configured:
            raise LiveAINotConfiguredError()
        if self._cached_model is None:
            self._cached_model = ChatGoogleGenerativeAI(
                model=self._settings.gemini_model,
                google_api_key=self._settings.gemini_api_key,
                timeout=self._settings.llm_timeout_seconds,
                max_retries=0,  # We manage bounded retries explicitly below
                temperature=0.6,
            )
        return self._cached_model

    async def generate_reply(
        self,
        *,
        system_prompt: str,
        history: tuple[ConversationTurn, ...],
        user_message: str,
    ) -> str:
        """Invoke Gemini with timeout, bounded transient retries, and response validation."""
        model = self._get_model()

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
                    model.ainvoke(messages),
                    timeout=self._settings.llm_timeout_seconds,
                )
                return _extract_reply_text(raw)
            except InvalidModelResponseError:
                raise
            except LiveAINotConfiguredError:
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
