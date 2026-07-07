import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from kanban.core.exceptions import ConflictError, InvalidCredentialsError
from kanban.core.security import decode_access_token
from kanban.services.auth_service import AuthService


async def test_register_creates_user_with_hashed_password(session: AsyncSession) -> None:
    service = AuthService(session)

    user = await service.register("new@example.com", "supersecret1")

    assert user.email == "new@example.com"
    assert user.hashed_password != "supersecret1"


async def test_register_duplicate_email_raises_conflict(session: AsyncSession) -> None:
    service = AuthService(session)
    await service.register("dup@example.com", "supersecret1")

    with pytest.raises(ConflictError):
        await service.register("dup@example.com", "anotherpass1")


async def test_authenticate_with_correct_password(session: AsyncSession) -> None:
    service = AuthService(session)
    await service.register("login@example.com", "supersecret1")

    user = await service.authenticate("login@example.com", "supersecret1")

    assert user.email == "login@example.com"


async def test_authenticate_with_wrong_password_raises(session: AsyncSession) -> None:
    service = AuthService(session)
    await service.register("login@example.com", "supersecret1")

    with pytest.raises(InvalidCredentialsError):
        await service.authenticate("login@example.com", "wrongpassword")


async def test_authenticate_unknown_email_raises(session: AsyncSession) -> None:
    service = AuthService(session)

    with pytest.raises(InvalidCredentialsError):
        await service.authenticate("nobody@example.com", "whatever1")


async def test_issue_token_encodes_user_id(session: AsyncSession) -> None:
    service = AuthService(session)
    user = await service.register("token@example.com", "supersecret1")

    token = service.issue_token(user)

    assert decode_access_token(token) == user.id
