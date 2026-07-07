from sqlalchemy.ext.asyncio import AsyncSession

from kanban.database.models.column import ColumnName
from kanban.database.repositories.board_repository import BoardRepository
from kanban.database.repositories.column_repository import ColumnRepository
from kanban.database.repositories.user_repository import UserRepository


async def _create_board(session: AsyncSession) -> int:
    owner = await UserRepository(session).create("owner@example.com", "hashed")
    board = await BoardRepository(session).create(owner.id, "My Board")
    return board.id


async def test_create_and_get_by_id(session: AsyncSession) -> None:
    board_id = await _create_board(session)
    columns = ColumnRepository(session)

    column = await columns.create(board_id, ColumnName.TODO, 0)
    fetched = await columns.get_by_id(column.id)

    assert fetched is not None
    assert fetched.name == ColumnName.TODO
    assert fetched.position == 0


async def test_list_by_board_orders_by_position(session: AsyncSession) -> None:
    board_id = await _create_board(session)
    columns = ColumnRepository(session)

    await columns.create(board_id, ColumnName.DONE, 2)
    await columns.create(board_id, ColumnName.TODO, 0)
    await columns.create(board_id, ColumnName.IN_PROGRESS, 1)

    ordered = await columns.list_by_board(board_id)

    assert [column.name for column in ordered] == [
        ColumnName.TODO,
        ColumnName.IN_PROGRESS,
        ColumnName.DONE,
    ]
