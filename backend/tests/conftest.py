from collections.abc import AsyncIterator

import pytest
import pytest_asyncio
from httpx2 import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from kanban.core.security import create_access_token, hash_password
from kanban.database.base import Base
from kanban.database.models.user import User
from kanban.database.repositories.user_repository import UserRepository
from kanban.database.session import engine
from kanban.main import create_app


@pytest_asyncio.fixture(autouse=True)
async def _reset_database() -> AsyncIterator[None]:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    yield


@pytest_asyncio.fixture
async def session() -> AsyncIterator[AsyncSession]:
    factory = async_sessionmaker(engine, expire_on_commit=False)
    async with factory() as db_session:
        yield db_session


@pytest_asyncio.fixture
async def client() -> AsyncIterator[AsyncClient]:
    app = create_app()
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as async_client:
        yield async_client


@pytest_asyncio.fixture
async def registered_user(session: AsyncSession) -> User:
    user = await UserRepository(session).create("user@example.com", hash_password("supersecret1"))
    await session.commit()
    return user


@pytest.fixture
def auth_headers(registered_user: User) -> dict[str, str]:
    token = create_access_token(registered_user.id)
    return {"Authorization": f"Bearer {token}"}
