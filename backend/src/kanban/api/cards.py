from typing import cast

from fastapi import APIRouter, status

from kanban.core.dependencies import CardServiceDep, CurrentUser
from kanban.schemas.card import CardCreate, CardMove, CardRead, CardUpdate
from kanban.services.card_service import CardUpdateFields

router = APIRouter(tags=["cards"])


@router.post(
    "/columns/{column_id}/cards", response_model=CardRead, status_code=status.HTTP_201_CREATED
)
async def create_card(
    column_id: int, payload: CardCreate, current_user: CurrentUser, service: CardServiceDep
) -> CardRead:
    card = await service.create_card(
        current_user.id, column_id, payload.title, payload.description, payload.priority
    )
    return CardRead.model_validate(card)


@router.get("/columns/{column_id}/cards", response_model=list[CardRead])
async def list_cards(
    column_id: int, current_user: CurrentUser, service: CardServiceDep
) -> list[CardRead]:
    cards = await service.list_cards(current_user.id, column_id)
    return [CardRead.model_validate(card) for card in cards]


@router.patch("/cards/{card_id}", response_model=CardRead)
async def update_card(
    card_id: int, payload: CardUpdate, current_user: CurrentUser, service: CardServiceDep
) -> CardRead:
    updates = cast(CardUpdateFields, payload.model_dump(exclude_unset=True))
    card = await service.update_card(current_user.id, card_id, updates)
    return CardRead.model_validate(card)


@router.delete("/cards/{card_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_card(card_id: int, current_user: CurrentUser, service: CardServiceDep) -> None:
    await service.delete_card(current_user.id, card_id)


@router.post("/cards/{card_id}/move", response_model=CardRead)
async def move_card(
    card_id: int, payload: CardMove, current_user: CurrentUser, service: CardServiceDep
) -> CardRead:
    card = await service.move_card(
        current_user.id, card_id, payload.column_id, payload.position
    )
    return CardRead.model_validate(card)
