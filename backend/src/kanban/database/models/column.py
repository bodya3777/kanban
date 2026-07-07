import enum
from typing import TYPE_CHECKING

from sqlalchemy import Enum, ForeignKey, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship

from kanban.database.base import Base

if TYPE_CHECKING:
    from kanban.database.models.board import Board
    from kanban.database.models.card import Card


class ColumnName(enum.StrEnum):
    TODO = "todo"
    IN_PROGRESS = "in_progress"
    DONE = "done"


class Column(Base):
    __tablename__ = "board_columns"

    id: Mapped[int] = mapped_column(primary_key=True)
    board_id: Mapped[int] = mapped_column(ForeignKey("boards.id", ondelete="CASCADE"))
    name: Mapped[ColumnName] = mapped_column(
        Enum(ColumnName, values_callable=lambda enum_cls: [member.value for member in enum_cls])
    )
    position: Mapped[int] = mapped_column(Integer)

    board: Mapped["Board"] = relationship(back_populates="columns")
    cards: Mapped[list["Card"]] = relationship(
        back_populates="column",
        cascade="all, delete-orphan",
        order_by="Card.position",
    )
