import asyncio

from sqlalchemy.ext.asyncio import AsyncSession

from kanban.core.exceptions import ConflictError, InvalidCredentialsError
from kanban.core.security import create_access_token, hash_password, verify_password
from kanban.database.models.user import User
from kanban.database.repositories.user_repository import UserRepository


class AuthService:
    def __init__(self, session: AsyncSession) -> None:
        self.users = UserRepository(session)

    async def register(self, email: str, password: str) -> User:
        existing = await self.users.get_by_email(email)
        if existing is not None:
            raise ConflictError("email already registered")
        hashed_password = await asyncio.to_thread(hash_password, password)
        return await self.users.create(email, hashed_password)

    async def authenticate(self, email: str, password: str) -> User:
        user = await self.users.get_by_email(email)
        if user is None:
            raise InvalidCredentialsError("invalid email or password")
        if not await asyncio.to_thread(verify_password, password, user.hashed_password):
            raise InvalidCredentialsError("invalid email or password")
        return user

    def issue_token(self, user: User) -> str:
        return create_access_token(user.id)
