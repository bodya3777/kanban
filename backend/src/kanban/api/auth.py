from fastapi import APIRouter, status

from kanban.core.dependencies import SessionDep
from kanban.schemas.auth import Token, UserLogin, UserRead, UserRegister
from kanban.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserRead, status_code=status.HTTP_201_CREATED)
async def register(payload: UserRegister, session: SessionDep) -> UserRead:
    service = AuthService(session)
    user = await service.register(payload.email, payload.password)
    return UserRead.model_validate(user)


@router.post("/login", response_model=Token)
async def login(payload: UserLogin, session: SessionDep) -> Token:
    service = AuthService(session)
    user = await service.authenticate(payload.email, payload.password)
    token = service.issue_token(user)
    return Token(access_token=token)
