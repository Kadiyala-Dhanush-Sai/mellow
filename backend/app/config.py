"""Environment-based configuration for the Mellow backend.

Never hardcode or log secrets such as GEMINI_API_KEY.
"""

from __future__ import annotations

from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Typed application settings loaded from environment variables / optional .env."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_name: str = "Mellow API"
    app_version: str = "0.3.0"
    app_phase: str = "3"

    # Gemini provider configuration (never exposed to frontend)
    gemini_api_key: str = Field(default="", repr=False)
    gemini_model: str = Field(default="gemini-3.5-flash-lite")

    # Explicit mode configuration — live failures NEVER silently fall back to demo mode
    mellow_demo_mode: bool = Field(default=True)

    # CORS origins (comma-separated string from env)
    cors_origins: str = Field(default="http://localhost:5173,http://127.0.0.1:5173")

    # Ephemeral session & conversation memory limits
    session_ttl_seconds: int = Field(default=3600, ge=60, le=86400)
    max_history_messages: int = Field(default=20, ge=2, le=100)
    max_message_length: int = Field(default=2000, ge=10, le=10000)

    # Rate limiting (in-memory sliding window)
    rate_limit_per_minute: int = Field(default=30, ge=1, le=600)

    # LLM resilience settings
    llm_timeout_seconds: float = Field(default=20.0, ge=1.0, le=120.0)
    llm_max_retries: int = Field(default=2, ge=0, le=5)

    # Safety configuration
    safety_default_region: str = Field(default="IN")

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def is_gemini_configured(self) -> bool:
        return bool(self.gemini_api_key and self.gemini_api_key.strip())


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
