from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from kanban.database.models.column import Column, ColumnName


class ColumnRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def create(self, board_id: int, name: ColumnName, position: int) -> Column:
        column = Column(board_id=board_id, name=name, position=position)
        self.session.add(column)
        await self.session.flush()
        await self.session.refresh(column)
        return column

    async def get_by_id(self, column_id: int) -> Column | None:
        return await self.session.get(Column, column_id)

    async def lock(self, column_id: int) -> Column | None:
        result = await self.session.execute(
            select(Column).where(Column.id == column_id).with_for_update()
        )
        return result.scalar_one_or_none()

    async def list_by_board(self, board_id: int) -> list[Column]:
        result = await self.session.execute(
            select(Column).where(Column.board_id == board_id).order_by(Column.position)
        )
        return list(result.scalars().all())
