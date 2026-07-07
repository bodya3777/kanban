import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from kanban.core.exceptions import NotFoundError
from kanban.database.models.card import Priority
from kanban.database.repositories.user_repository import UserRepository
from kanban.services.board_service import BoardService
from kanban.services.card_service import CardService


async def _create_board_with_columns(
    session: AsyncSession, email: str = "owner@example.com"
) -> tuple[int, int, int, int]:
    owner = await UserRepository(session).create(email, "hashed")
    board = await BoardService(session).create_board(owner.id, "My Board")
    todo, in_progress, done = board.columns
    return owner.id, todo.id, in_progress.id, done.id


async def test_create_card_appends_to_end_of_column(session: AsyncSession) -> None:
    owner_id, todo_id, _, _ = await _create_board_with_columns(session)
    service = CardService(session)

    first = await service.create_card(owner_id, todo_id, "First", None, Priority.MEDIUM)
    second = await service.create_card(owner_id, todo_id, "Second", None, Priority.MEDIUM)

    assert first.position == 0
    assert second.position == 1


async def test_create_card_in_column_owned_by_other_user_raises_not_found(
    session: AsyncSession,
) -> None:
    _, todo_id, _, _ = await _create_board_with_columns(session, "owner@example.com")
    other_owner_id = (await UserRepository(session).create("other@example.com", "hashed")).id
    service = CardService(session)

    with pytest.raises(NotFoundError):
        await service.create_card(other_owner_id, todo_id, "Title", None, Priority.LOW)


async def test_update_card_only_changes_provided_fields(session: AsyncSession) -> None:
    owner_id, todo_id, _, _ = await _create_board_with_columns(session)
    service = CardService(session)
    card = await service.create_card(owner_id, todo_id, "Title", "Original desc", Priority.LOW)

    updated = await service.update_card(owner_id, card.id, "New title", None, None)

    assert updated.title == "New title"
    assert updated.description == "Original desc"
    assert updated.priority == Priority.LOW


async def test_delete_card(session: AsyncSession) -> None:
    owner_id, todo_id, _, _ = await _create_board_with_columns(session)
    service = CardService(session)
    card = await service.create_card(owner_id, todo_id, "Title", None, Priority.LOW)

    await service.delete_card(owner_id, card.id)

    assert await service.cards.get_by_id(card.id) is None


async def test_move_card_reorders_within_same_column(session: AsyncSession) -> None:
    owner_id, todo_id, _, _ = await _create_board_with_columns(session)
    service = CardService(session)
    first = await service.create_card(owner_id, todo_id, "First", None, Priority.MEDIUM)
    second = await service.create_card(owner_id, todo_id, "Second", None, Priority.MEDIUM)
    third = await service.create_card(owner_id, todo_id, "Third", None, Priority.MEDIUM)

    await service.move_card(owner_id, third.id, todo_id, 0)

    ordered = await service.cards.list_by_column(todo_id)
    assert [card.id for card in ordered] == [third.id, first.id, second.id]
    assert [card.position for card in ordered] == [0, 1, 2]


async def test_move_card_between_columns_renumbers_both_columns(session: AsyncSession) -> None:
    owner_id, todo_id, in_progress_id, _ = await _create_board_with_columns(session)
    service = CardService(session)
    first = await service.create_card(owner_id, todo_id, "First", None, Priority.MEDIUM)
    second = await service.create_card(owner_id, todo_id, "Second", None, Priority.MEDIUM)

    moved = await service.move_card(owner_id, first.id, in_progress_id, 0)

    assert moved.column_id == in_progress_id
    assert moved.position == 0

    remaining_todo = await service.cards.list_by_column(todo_id)
    assert [card.id for card in remaining_todo] == [second.id]
    assert remaining_todo[0].position == 0

    in_progress_cards = await service.cards.list_by_column(in_progress_id)
    assert [card.id for card in in_progress_cards] == [first.id]


async def test_move_card_to_invalid_column_raises_not_found(session: AsyncSession) -> None:
    owner_id, todo_id, _, _ = await _create_board_with_columns(session)
    service = CardService(session)
    card = await service.create_card(owner_id, todo_id, "Title", None, Priority.LOW)

    with pytest.raises(NotFoundError):
        await service.move_card(owner_id, card.id, 999, 0)
