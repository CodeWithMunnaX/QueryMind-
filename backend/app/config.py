"""Application configuration loaded from environment variables."""
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Database
    database_url: str = "postgresql://user:pass@localhost:5432/analytics_db"
    db_pool_size: int = 5
    db_max_overflow: int = 10
    query_timeout_seconds: int = 15
    max_result_rows: int = 1000

    # LLM. Any OpenAI-compatible API works. Set GROQ_API_KEY to use Groq's free tier,
    # or OPENAI_API_KEY for OpenAI. If both are set, OpenAI wins.
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"
    openai_base_url: str = ""
    openai_temperature: float = 0.0
    groq_api_key: str = ""
    groq_model: str = "openai/gpt-oss-120b"

    # App
    app_env: str = "development"
    cors_origins: str = "http://localhost:3000"
    allowed_table: str = "sales"
    history_limit: int = 50

    # Auth
    jwt_secret_key: str = "dev-only-insecure-secret-change-me"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 24 * 7  # 7 days

    @property
    def llm_provider(self) -> str | None:
        if self.openai_api_key:
            return "openai"
        if self.groq_api_key:
            return "groq"
        return None

    @property
    def llm_api_key(self) -> str:
        return self.openai_api_key or self.groq_api_key

    @property
    def llm_model(self) -> str:
        return self.openai_model if self.llm_provider == "openai" else self.groq_model

    @property
    def llm_base_url(self) -> str | None:
        if self.llm_provider == "groq":
            return "https://api.groq.com/openai/v1"
        return self.openai_base_url or None

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
