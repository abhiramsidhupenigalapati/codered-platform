from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    openai_api_key: Optional[str] = None
    anthropic_api_key: Optional[str] = None
    groq_api_key: Optional[str] = None
    ai_provider: str = "rule_based"
    openai_model: str = "gpt-4o-mini"
    anthropic_model: str = "claude-3-haiku-20240307"
    groq_model: str = "llama3-8b-8192"
    max_upload_mb: int = 50
    upload_dir: str = "uploads"
    database_url: str = "sqlite+aiosqlite:///./codered.db"

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
