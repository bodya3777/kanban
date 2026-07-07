from pydantic import BaseModel, ConfigDict

from kanban.database.models.column import ColumnName
from kanban.schemas.card import CardRead


class ColumnRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    board_id: int
    name: ColumnName
    position: int


class ColumnDetail(ColumnRead):
    cards: list[CardRead]
