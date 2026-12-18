from functools import lru_cache
import os
from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
PROJECT_ROOT = BACKEND_DIR.parent
ENV_FILE = BACKEND_DIR / ".env"
ENV_FILES: tuple[str, ...] = (str(PROJECT_ROOT / ".env"), str(ENV_FILE))


DEFAULT_MODELS: dict[str, str] = {
    "openai": "gpt-4o-mini",
    "gemini": "gemini-3.5-flash-lite",
    "anthropic": "claude-sonnet-4-20250514",
}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=ENV_FILES,
        env_file_encoding="utf-8",
        extra="ignore",
    )

    ai_provider: Literal["openai", "gemini", "anthropic"] = "openai"
    ai_api_key: str = ""
    ai_model: str = ""
    ai_fallback_model: str = "gemini-3.1-flash-lite,gemini-2.5-flash-lite"
    ai_base_url: str = ""

    backend_host: str = "127.0.0.1"
    backend_port: int = 8000
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    max_image_size_mb: int = 10
    ai_timeout_seconds: int = 60
    rate_limit_per_minute: int = 30

    @property
    def resolved_model(self) -> str:
        if self.ai_model.strip():
            return self.ai_model.strip()
        return DEFAULT_MODELS.get(self.ai_provider, "gpt-4o-mini")

    @property
    def fallback_models(self) -> list[str]:
        primary = self.resolved_model
        models = [m.strip() for m in (self.ai_fallback_model or "").split(",") if m.strip()]
        return [m for m in models if m != primary]

    @property
    def is_ai_configured(self) -> bool:
        return bool(self.ai_api_key and self.ai_api_key.strip())

    @property
    def cors_origin_list(self) -> list[str]:
        origins = [o.strip() for o in self.cors_origins.split(",") if o.strip()]
        vercel_url = os.getenv("VERCEL_URL", "").strip()
        if vercel_url:
            origin = vercel_url if vercel_url.startswith("http") else f"https://{vercel_url}"
            if origin not in origins:
                origins.append(origin)
        return origins

    @property
    def max_image_size_bytes(self) -> int:
        return self.max_image_size_mb * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    return Settings()
