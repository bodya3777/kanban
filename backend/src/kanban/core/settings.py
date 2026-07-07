from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_prefix="KANBAN_")

    app_name: str = "Kanban Board API"
    environment: str = "development"
    database_url: str = "mysql+asyncmy://kanban:kanban@localhost:3306/kanban"


@lru_cache
def get_settings() -> Settings:
    return Settings()
