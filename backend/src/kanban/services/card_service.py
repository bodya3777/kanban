from typing import TypedDict

from sqlalchemy.ext.asyncio import AsyncSession

from kanban.core.exceptions import NotFoundError
from kanban.database.models.card import Card, Priority
from kanban.database.models.column import Column
from kanban.database.repositories.board_repository import BoardRepository
from kanban.database.repositories.card_repository import CardRepository
from kanban.database.repositories.column_repository import ColumnRepository
from kanban.services.authorization import get_owned_board


class CardUpdateFields(TypedDict, total=False):
    title: str
    description: str | None
    priority: Priority


class CardService:
    def __init__(self, session: AsyncSession) -> None:
        self.boards = BoardRepository(session)
        self.columns = ColumnRepository(session)
        self.cards = CardRepository(session)

    async def _owned_column(self, owner_id: int, column_id: int) -> Column:
        column = await self.columns.get_by_id(column_id)
        if column is None:
            raise NotFoundError("column not found")
        await get_owned_board(self.boards, owner_id, column.board_id)
        return column

    async def _owned_card(self, owner_id: int, card_id: int) -> Card:
        card = await self.cards.get_by_id(card_id)
        if card is None:
            raise NotFoundError("card not found")
        await self._owned_column(owner_id, card.column_id)
        return card

    async def list_cards(self, owner_id: int, column_id: int) -> list[Card]:
        column = await self._owned_column(owner_id, column_id)
        return await self.cards.list_by_column(column.id)

    async def create_card(
        self,
        owner_id: int,
        column_id: int,
        title: str,
        description: str | None,
        priority: Priority,
    ) -> Card:
        column = await self._owned_column(owner_id, column_id)
        await self.columns.lock(column.id)
        siblings = await self.cards.list_by_column(column.id, for_update=True)
        return await self.cards.create(column.id, title, description, priority, len(siblings))

    async def update_card(
        self,
        owner_id: int,
        card_id: int,
        updates: CardUpdateFields,
    ) -> Card:
        card = await self._owned_card(owner_id, card_id)
        if "title" in updates:
            card.title = updates["title"]
        if "description" in updates:
            card.description = updates["description"]
        if "priority" in updates:
            card.priority = updates["priority"]
        return await self.cards.save(card)

    async def delete_card(self, owner_id: int, card_id: int) -> None:
        card = await self._owned_card(owner_id, card_id)
        await self.cards.delete(card)

    async def move_card(
        self, owner_id: int, card_id: int, target_column_id: int, target_position: int
    ) -> Card:
        card = await self._owned_card(owner_id, card_id)
        source_column = await self._owned_column(owner_id, card.column_id)
        target_column = await self._owned_column(owner_id, target_column_id)

        if target_column.board_id != source_column.board_id:
            raise NotFoundError("column not found")

        for column_id in sorted({source_column.id, target_column.id}):
            await self.columns.lock(column_id)

        target_siblings = [
            sibling
            for sibling in await self.cards.list_by_column(target_column.id, for_update=True)
            if sibling.id != card.id
        ]

        position = max(0, min(target_position, len(target_siblings)))
        target_siblings.insert(position, card)

        card.column_id = target_column.id
        for index, sibling in enumerate(target_siblings):
            sibling.position = index

        if source_column.id != target_column.id:
            source_siblings = await self.cards.list_by_column(source_column.id, for_update=True)
            for index, sibling in enumerate(source_siblings):
                sibling.position = index

        return await self.cards.save(card)
