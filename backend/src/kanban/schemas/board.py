from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from kanban.schemas.column import ColumnDetail


class BoardCreate(BaseModel):
    name: str = Field(max_length=255)


class BoardRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    owner_id: int
    created_at: datetime


class BoardDetail(BoardRead):
    columns: list[ColumnDetail]
