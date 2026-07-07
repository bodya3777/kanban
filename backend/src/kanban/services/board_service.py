from sqlalchemy.ext.asyncio import AsyncSession

from kanban.core.exceptions import NotFoundError
from kanban.database.models.board import Board
from kanban.database.models.column import ColumnName
from kanban.database.repositories.board_repository import BoardRepository
from kanban.database.repositories.column_repository import ColumnRepository

FIXED_COLUMNS = (ColumnName.TODO, ColumnName.IN_PROGRESS, ColumnName.DONE)


class BoardService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self.boards = BoardRepository(session)
        self.columns = ColumnRepository(session)

    async def create_board(self, owner_id: int, name: str) -> Board:
        board = await self.boards.create(owner_id, name)
        for position, column_name in enumerate(FIXED_COLUMNS):
            await self.columns.create(board.id, column_name, position)
        loaded = await self.boards.get_by_id(board.id)
        assert loaded is not None
        return loaded

    async def list_boards(self, owner_id: int) -> list[Board]:
        return await self.boards.list_by_owner(owner_id)

    async def get_board(self, owner_id: int, board_id: int) -> Board:
        board = await self.boards.get_by_id(board_id)
        if board is None or board.owner_id != owner_id:
            raise NotFoundError("board not found")
        return board

    async def delete_board(self, owner_id: int, board_id: int) -> None:
        board = await self.get_board(owner_id, board_id)
        await self.boards.delete(board)
