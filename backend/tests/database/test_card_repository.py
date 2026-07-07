from sqlalchemy.ext.asyncio import AsyncSession

from kanban.database.models.card import Priority
from kanban.database.models.column import ColumnName
from kanban.database.repositories.board_repository import BoardRepository
from kanban.database.repositories.card_repository import CardRepository
from kanban.database.repositories.column_repository import ColumnRepository
from kanban.database.repositories.user_repository import UserRepository


async def _create_column(session: AsyncSession) -> int:
    owner = await UserRepository(session).create("owner@example.com", "hashed")
    board = await BoardRepository(session).create(owner.id, "My Board")
    column = await ColumnRepository(session).create(board.id, ColumnName.TODO, 0)
    return column.id


async def test_create_and_get_by_id(session: AsyncSession) -> None:
    column_id = await _create_column(session)
    cards = CardRepository(session)

    card = await cards.create(column_id, "Write tests", "desc", Priority.HIGH, 0)
    fetched = await cards.get_by_id(card.id)

    assert fetched is not None
    assert fetched.title == "Write tests"
    assert fetched.description == "desc"
    assert fetched.priority == Priority.HIGH
    assert fetched.position == 0


async def test_list_by_column_orders_by_position(session: AsyncSession) -> None:
    column_id = await _create_column(session)
    cards = CardRepository(session)

    await cards.create(column_id, "Second", None, Priority.MEDIUM, 1)
    await cards.create(column_id, "First", None, Priority.MEDIUM, 0)

    ordered = await cards.list_by_column(column_id)

    assert [card.title for card in ordered] == ["First", "Second"]


async def test_save_persists_mutations(session: AsyncSession) -> None:
    column_id = await _create_column(session)
    cards = CardRepository(session)
    card = await cards.create(column_id, "Original title", None, Priority.LOW, 0)

    card.title = "Updated title"
    await cards.save(card)

    fetched = await cards.get_by_id(card.id)
    assert fetched is not None
    assert fetched.title == "Updated title"


async def test_delete(session: AsyncSession) -> None:
    column_id = await _create_column(session)
    cards = CardRepository(session)
    card = await cards.create(column_id, "Delete me", None, Priority.LOW, 0)

    await cards.delete(card)

    assert await cards.get_by_id(card.id) is None
