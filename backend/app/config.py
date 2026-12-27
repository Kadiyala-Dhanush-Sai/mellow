"""Environment-based configuration for the Mellow backend.

Never hardcode or log secrets such as GEMINI_API_KEY.
"""

from __future__ import annotations

from functools import lru_cache
from typing import Literal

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
    app_version: str = "0.8.0"
    app_phase: str = "8"
    mellow_env: Literal["development", "production"] = Field(default="development")

    # Gemini provider configuration (never exposed to frontend)
    gemini_api_key: str = Field(default="", repr=False)
    gemini_model: str = Field(default="gemini-3.5-flash-lite")

    # Explicit mode & hosted safety locks
    # Keep MELLOW_DEMO_MODE=true and MELLOW_ALLOW_LIVE_AI=false for hosted demo deployments.
    mellow_demo_mode: bool = Field(default=True)
    mellow_allow_live_ai: bool = Field(default=False)

    # Server-enforced deployment access control (fail-closed when mellow_env == "production")
    mellow_access_code: str = Field(default="", repr=False)
    access_code_max_attempts_per_minute: int = Field(default=10, ge=1, le=100)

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

    @property
    def is_access_code_configured(self) -> bool:
        return bool(self.mellow_access_code and self.mellow_access_code.strip())

    @property
    def is_production(self) -> bool:
        return self.mellow_env == "production"


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
