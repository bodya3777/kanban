from typing import Annotated

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from kanban.core.security import decode_access_token
from kanban.database.models.user import User
from kanban.database.repositories.user_repository import UserRepository
from kanban.database.session import get_session
from kanban.services.board_service import BoardService
from kanban.services.card_service import CardService

SessionDep = Annotated[AsyncSession, Depends(get_session)]

_bearer_scheme = HTTPBearer()


async def get_current_user(
    session: SessionDep,
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(_bearer_scheme)],
) -> User:
    try:
        user_id = decode_access_token(credentials.credentials)
    except jwt.InvalidTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="invalid token"
        ) from exc

    user = await UserRepository(session).get_by_id(user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="invalid token")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def get_board_service(session: SessionDep) -> BoardService:
    return BoardService(session)


def get_card_service(session: SessionDep) -> CardService:
    return CardService(session)


BoardServiceDep = Annotated[BoardService, Depends(get_board_service)]
CardServiceDep = Annotated[CardService, Depends(get_card_service)]
