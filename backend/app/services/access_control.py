"""Server-enforced access control for controlled-access prototype deployments.

Security invariants:
- Fails closed (503) in production if MELLOW_ACCESS_CODE is missing.
- Compares access codes with constant-time `hmac.compare_digest`.
- Rate-limits invalid access attempts to mitigate brute force.
- Never logs or echoes access codes.
"""

from __future__ import annotations

import hmac

from fastapi import Request

from app.config import Settings
from app.services.errors import AccessControlNotConfiguredError, AccessDeniedError
from app.services.rate_limiter import SlidingWindowRateLimiter


def verify_deployment_access(request: Request, x_access_code: str | None) -> None:
    """Enforce deployment access code on content-processing endpoints."""
    settings: Settings = request.app.state.settings
    access_limiter: SlidingWindowRateLimiter = request.app.state.access_rate_limiter
    client_host = request.client.host if request.client else "unknown"
    key = f"access:{client_host}"

    if not settings.is_access_code_configured:
        if settings.is_production:
            raise AccessControlNotConfiguredError()
        return

    provided = (x_access_code or "").strip()
    if not provided or not hmac.compare_digest(
        provided.encode("utf-8"),
        settings.mellow_access_code.strip().encode("utf-8"),
    ):
        # Charge the brute-force limiter ONLY on failed attempts
        access_limiter.check(key)
        raise AccessDeniedError()
