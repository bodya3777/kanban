from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from kanban.database.models.card import Card, Priority


class CardRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def create(
        self,
        column_id: int,
        title: str,
        description: str | None,
        priority: Priority,
        position: int,
    ) -> Card:
        card = Card(
            column_id=column_id,
            title=title,
            description=description,
            priority=priority,
            position=position,
        )
        self.session.add(card)
        await self.session.flush()
        await self.session.refresh(card)
        return card

    async def get_by_id(self, card_id: int) -> Card | None:
        return await self.session.get(Card, card_id)

    async def list_by_column(self, column_id: int, *, for_update: bool = False) -> list[Card]:
        query = select(Card).where(Card.column_id == column_id).order_by(Card.position)
        if for_update:
            query = query.with_for_update()
        result = await self.session.execute(query)
        return list(result.scalars().all())

    async def save(self, card: Card) -> Card:
        await self.session.flush()
        await self.session.refresh(card)
        return card

    async def delete(self, card: Card) -> None:
        await self.session.delete(card)
        await self.session.flush()
