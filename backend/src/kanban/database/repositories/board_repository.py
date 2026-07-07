from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from kanban.database.models.board import Board
from kanban.database.models.column import Column


class BoardRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def create(self, owner_id: int, name: str) -> Board:
        board = Board(owner_id=owner_id, name=name)
        self.session.add(board)
        await self.session.commit()
        await self.session.refresh(board)
        return board

    async def get_by_id(self, board_id: int) -> Board | None:
        result = await self.session.execute(
            select(Board)
            .where(Board.id == board_id)
            .options(selectinload(Board.columns).selectinload(Column.cards))
        )
        return result.scalar_one_or_none()

    async def list_by_owner(self, owner_id: int) -> list[Board]:
        result = await self.session.execute(
            select(Board).where(Board.owner_id == owner_id).order_by(Board.id)
        )
        return list(result.scalars().all())

    async def delete(self, board: Board) -> None:
        await self.session.delete(board)
        await self.session.commit()
