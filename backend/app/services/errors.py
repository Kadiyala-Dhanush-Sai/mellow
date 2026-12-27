"""Domain-specific exceptions mapped to safe HTTP error responses."""

from __future__ import annotations


class MellowError(Exception):
    """Base error with safe client-facing message and HTTP status code."""

    def __init__(self, code: str, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code


class SessionNotFoundError(MellowError):
    def __init__(self) -> None:
        super().__init__(
            code="session_not_found",
            message="Session was not found or has been deleted.",
            status_code=404,
        )


class SessionUnauthorizedError(MellowError):
    def __init__(self) -> None:
        super().__init__(
            code="session_unauthorized",
            message="Valid session credentials are required.",
            status_code=401,
        )


class SessionExpiredError(MellowError):
    def __init__(self) -> None:
        super().__init__(
            code="session_expired",
            message="This session has expired. Please start a new session.",
            status_code=401,
        )


class SessionModeMismatchError(MellowError):
    def __init__(self) -> None:
        super().__init__(
            code="session_mode_mismatch",
            message=(
                "Requested mode does not match this session. "
                "Start a new session to switch between live AI and demo mode."
            ),
            status_code=409,
        )


class RateLimitExceededError(MellowError):
    def __init__(self, retry_after_seconds: int = 60) -> None:
        super().__init__(
            code="rate_limit_exceeded",
            message="Too many requests. Please pause for a moment and try again.",
            status_code=429,
        )
        self.retry_after_seconds = retry_after_seconds


class LiveAINotConfiguredError(MellowError):
    def __init__(self) -> None:
        super().__init__(
            code="live_ai_not_configured",
            message=(
                "Live AI mode is not configured on this server. "
                "Configure GEMINI_API_KEY or explicitly start a Demo Mode session."
            ),
            status_code=503,
        )


class ProviderRateLimitError(MellowError):
    def __init__(self) -> None:
        super().__init__(
            code="provider_rate_limited",
            message=(
                "The AI provider is currently rate-limited or out of quota. "
                "You can retry shortly or explicitly start a Demo Mode session."
            ),
            status_code=503,
        )


class ProviderUnavailableError(MellowError):
    def __init__(self) -> None:
        super().__init__(
            code="provider_unavailable",
            message=(
                "The AI provider is temporarily unavailable. "
                "No fallback response was generated; you may retry or choose Demo Mode explicitly."
            ),
            status_code=502,
        )


class InvalidModelResponseError(MellowError):
    def __init__(self) -> None:
        super().__init__(
            code="invalid_model_response",
            message=(
                "The AI provider returned an invalid or empty response. "
                "No fabricated response was sent; please retry."
            ),
            status_code=502,
        )


class SafetyAssessmentUnavailableError(MellowError):
    def __init__(self) -> None:
        super().__init__(
            code="safety_assessment_unavailable",
            message=(
                "Safety screening could not be completed, so conversational generation "
                "was paused conservatively."
            ),
            status_code=503,
        )


class AccessControlNotConfiguredError(MellowError):
    def __init__(self) -> None:
        super().__init__(
            code="access_control_not_configured",
            message="Hosted access protection is not configured. Requests are paused fail-closed.",
            status_code=503,
        )


class AccessDeniedError(MellowError):
    def __init__(self) -> None:
        super().__init__(
            code="access_denied",
            message="A valid access code is required for this controlled prototype.",
            status_code=401,
        )


class LiveAIDisabledError(MellowError):
    def __init__(self) -> None:
        super().__init__(
            code="live_ai_disabled",
            message=(
                "Hosted Live AI is currently disabled on this deployment. "
                "Use Demo Mode for fictional prototype testing."
            ),
            status_code=403,
        )
