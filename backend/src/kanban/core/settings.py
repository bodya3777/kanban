from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_prefix="KANBAN_")

    app_name: str = "Kanban Board API"
    environment: str = "development"
    database_url: str = "mysql+asyncmy://kanban:kanban@localhost:3306/kanban"
    jwt_secret: str = "change-me"
    jwt_access_token_expire_minutes: int = 60 * 24
    cors_allowed_origins: list[str] = ["http://localhost:5173"]


@lru_cache
def get_settings() -> Settings:
    return Settings()
