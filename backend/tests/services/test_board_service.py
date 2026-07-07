import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from kanban.core.exceptions import NotFoundError
from kanban.database.models.column import ColumnName
from kanban.database.repositories.user_repository import UserRepository
from kanban.services.board_service import BoardService


async def _create_user(session: AsyncSession, email: str = "owner@example.com") -> int:
    user = await UserRepository(session).create(email, "hashed")
    return user.id


async def test_create_board_creates_three_fixed_columns(session: AsyncSession) -> None:
    owner_id = await _create_user(session)
    service = BoardService(session)

    board = await service.create_board(owner_id, "My Board")

    assert [column.name for column in board.columns] == [
        ColumnName.TODO,
        ColumnName.IN_PROGRESS,
        ColumnName.DONE,
    ]
    assert [column.position for column in board.columns] == [0, 1, 2]


async def test_get_board_raises_not_found_for_other_owner(session: AsyncSession) -> None:
    owner_id = await _create_user(session, "owner@example.com")
    other_owner_id = await _create_user(session, "other@example.com")
    service = BoardService(session)
    board = await service.create_board(owner_id, "My Board")

    with pytest.raises(NotFoundError):
        await service.get_board(other_owner_id, board.id)


async def test_get_board_raises_not_found_for_missing_board(session: AsyncSession) -> None:
    owner_id = await _create_user(session)
    service = BoardService(session)

    with pytest.raises(NotFoundError):
        await service.get_board(owner_id, 999)


async def test_delete_board_removes_it(session: AsyncSession) -> None:
    owner_id = await _create_user(session)
    service = BoardService(session)
    board = await service.create_board(owner_id, "My Board")

    await service.delete_board(owner_id, board.id)

    with pytest.raises(NotFoundError):
        await service.get_board(owner_id, board.id)
