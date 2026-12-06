from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    app_name: str = "Feedora – Smart Food Donation and Waste Management Platform API"
    app_description: str = (
        "Backend API for Feedora – Smart Food Donation and Waste Management Platform"
    )
    app_version: str = "0.1.0"
    environment: str = "development"
    cors_origins: list[str] = ["http://localhost:5173"]

    mongodb_uri: str | None = None
    mongodb_db_name: str = "feedora"
    mongodb_server_selection_timeout_ms: int = 5000

    jwt_secret_key: str = "dev-only-change-jwt-secret-key-in-env"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    ml_service_url: str = "http://localhost:8001"
    ml_service_timeout_seconds: float = 5.0

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
