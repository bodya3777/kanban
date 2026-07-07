import asyncio

import pytest
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from kanban.core.exceptions import NotFoundError
from kanban.database.models.card import Priority
from kanban.database.repositories.user_repository import UserRepository
from kanban.database.session import engine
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

    updated = await service.update_card(owner_id, card.id, {"title": "New title"})

    assert updated.title == "New title"
    assert updated.description == "Original desc"
    assert updated.priority == Priority.LOW


async def test_update_card_can_clear_description(session: AsyncSession) -> None:
    owner_id, todo_id, _, _ = await _create_board_with_columns(session)
    service = CardService(session)
    card = await service.create_card(owner_id, todo_id, "Title", "Original desc", Priority.LOW)

    updated = await service.update_card(owner_id, card.id, {"description": None})

    assert updated.description is None
    assert updated.title == "Title"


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


async def test_move_card_clamps_negative_position_to_zero(session: AsyncSession) -> None:
    owner_id, todo_id, _, _ = await _create_board_with_columns(session)
    service = CardService(session)
    first = await service.create_card(owner_id, todo_id, "First", None, Priority.MEDIUM)
    second = await service.create_card(owner_id, todo_id, "Second", None, Priority.MEDIUM)

    await service.move_card(owner_id, second.id, todo_id, -5)

    ordered = await service.cards.list_by_column(todo_id)
    assert [card.id for card in ordered] == [second.id, first.id]


async def test_move_card_clamps_position_beyond_end_of_list(session: AsyncSession) -> None:
    owner_id, todo_id, _, _ = await _create_board_with_columns(session)
    service = CardService(session)
    first = await service.create_card(owner_id, todo_id, "First", None, Priority.MEDIUM)
    second = await service.create_card(owner_id, todo_id, "Second", None, Priority.MEDIUM)

    await service.move_card(owner_id, first.id, todo_id, 999)

    ordered = await service.cards.list_by_column(todo_id)
    assert [card.id for card in ordered] == [second.id, first.id]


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


async def test_move_card_rejects_column_from_a_different_board_owned_by_same_user(
    session: AsyncSession,
) -> None:
    owner = await UserRepository(session).create("owner@example.com", "hashed")
    board_service = BoardService(session)
    work_board = await board_service.create_board(owner.id, "Work")
    personal_board = await board_service.create_board(owner.id, "Personal")
    work_todo_id = work_board.columns[0].id
    personal_todo_id = personal_board.columns[0].id

    service = CardService(session)
    card = await service.create_card(owner.id, work_todo_id, "Title", None, Priority.LOW)

    with pytest.raises(NotFoundError):
        await service.move_card(owner.id, card.id, personal_todo_id, 0)


async def test_concurrent_card_creation_does_not_produce_duplicate_positions(
    session: AsyncSession,
) -> None:
    owner_id, todo_id, _, _ = await _create_board_with_columns(session)
    await session.commit()

    factory = async_sessionmaker(engine, expire_on_commit=False)

    async def create_in_new_session(title: str) -> None:
        async with factory() as concurrent_session:
            await CardService(concurrent_session).create_card(
                owner_id, todo_id, title, None, Priority.MEDIUM
            )
            await concurrent_session.commit()

    await asyncio.gather(
        create_in_new_session("First"),
        create_in_new_session("Second"),
    )

    ordered = await CardService(session).cards.list_by_column(todo_id)
    assert sorted(card.position for card in ordered) == [0, 1]
