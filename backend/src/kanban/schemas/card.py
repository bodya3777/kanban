from datetime import datetime

from pydantic import BaseModel, ConfigDict

from kanban.database.models.card import Priority


class CardCreate(BaseModel):
    title: str
    description: str | None = None
    priority: Priority = Priority.MEDIUM


class CardUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    priority: Priority | None = None


class CardMove(BaseModel):
    column_id: int
    position: int


class CardRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    column_id: int
    title: str
    description: str | None
    priority: Priority
    position: int
    created_at: datetime
    updated_at: datetime
