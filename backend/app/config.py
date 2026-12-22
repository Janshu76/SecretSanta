from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_url: str = "sqlite:///./secretsanta.db"
    secret_key: str = "dev-only-change-me-in-production-use-a-long-random-string"
    allowed_origins: str = "*"
    access_token_expire_minutes: int = 60 * 24 * 7  # 7 days

    @property
    def normalized_database_url(self) -> str:
        """Normalize legacy postgres:// URLs from hosting providers for SQLAlchemy 2.0 + psycopg3."""
        url = self.database_url.strip()
        if url.startswith("postgres://"):
            return "postgresql+psycopg://" + url[len("postgres://"):]
        if url.startswith("postgresql://") and "+psycopg" not in url:
            return "postgresql+psycopg://" + url[len("postgresql://"):]
        return url

    @property
    def cors_origins(self) -> list[str]:
        raw = self.allowed_origins.strip()
        if not raw or raw == "*":
            return ["*"]
        return [origin.strip() for origin in raw.split(",") if origin.strip()]


settings = Settings()
