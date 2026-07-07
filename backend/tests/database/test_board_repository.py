from sqlalchemy.ext.asyncio import AsyncSession

from kanban.database.models.column import ColumnName
from kanban.database.repositories.board_repository import BoardRepository
from kanban.database.repositories.column_repository import ColumnRepository
from kanban.database.repositories.user_repository import UserRepository


async def _create_user(session: AsyncSession) -> int:
    user = await UserRepository(session).create("owner@example.com", "hashed")
    return user.id


async def test_create_and_get_by_id(session: AsyncSession) -> None:
    owner_id = await _create_user(session)
    boards = BoardRepository(session)

    board = await boards.create(owner_id, "My Board")
    fetched = await boards.get_by_id(board.id)

    assert fetched is not None
    assert fetched.name == "My Board"
    assert fetched.owner_id == owner_id
    assert fetched.columns == []


async def test_get_by_id_eager_loads_columns_and_cards(session: AsyncSession) -> None:
    owner_id = await _create_user(session)
    boards = BoardRepository(session)
    columns = ColumnRepository(session)

    board = await boards.create(owner_id, "My Board")
    await columns.create(board.id, ColumnName.TODO, 0)

    fetched = await boards.get_by_id(board.id)

    assert fetched is not None
    assert len(fetched.columns) == 1
    assert fetched.columns[0].cards == []


async def test_list_by_owner_only_returns_owned_boards(session: AsyncSession) -> None:
    owner_id = await _create_user(session)
    other_owner_id = (await UserRepository(session).create("other@example.com", "hashed")).id
    boards = BoardRepository(session)

    await boards.create(owner_id, "Mine")
    await boards.create(other_owner_id, "Not mine")

    owned = await boards.list_by_owner(owner_id)

    assert [board.name for board in owned] == ["Mine"]


async def test_delete(session: AsyncSession) -> None:
    owner_id = await _create_user(session)
    boards = BoardRepository(session)
    board = await boards.create(owner_id, "My Board")

    await boards.delete(board)

    assert await boards.get_by_id(board.id) is None
