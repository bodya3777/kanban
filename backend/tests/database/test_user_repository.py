from sqlalchemy.ext.asyncio import AsyncSession

from kanban.database.repositories.user_repository import UserRepository


async def test_create_and_get_by_id(session: AsyncSession) -> None:
    repo = UserRepository(session)
    user = await repo.create("alice@example.com", "hashed-password")

    fetched = await repo.get_by_id(user.id)

    assert fetched is not None
    assert fetched.email == "alice@example.com"
    assert fetched.hashed_password == "hashed-password"


async def test_get_by_email_found_and_not_found(session: AsyncSession) -> None:
    repo = UserRepository(session)
    await repo.create("bob@example.com", "hashed-password")

    found = await repo.get_by_email("bob@example.com")
    missing = await repo.get_by_email("nobody@example.com")

    assert found is not None
    assert missing is None


async def test_get_by_id_not_found(session: AsyncSession) -> None:
    repo = UserRepository(session)

    assert await repo.get_by_id(999) is None
