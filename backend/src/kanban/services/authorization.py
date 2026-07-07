from kanban.core.exceptions import NotFoundError
from kanban.database.models.board import Board
from kanban.database.repositories.board_repository import BoardRepository


async def get_owned_board(boards: BoardRepository, owner_id: int, board_id: int) -> Board:
    board = await boards.get_by_id(board_id)
    if board is None or board.owner_id != owner_id:
        raise NotFoundError("board not found")
    return board
