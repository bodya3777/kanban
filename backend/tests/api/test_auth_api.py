from httpx2 import AsyncClient


async def test_register_success(client: AsyncClient) -> None:
    response = await client.post(
        "/auth/register", json={"email": "new@example.com", "password": "supersecret1"}
    )

    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "new@example.com"
    assert "id" in body
    assert "hashed_password" not in body


async def test_register_duplicate_email_returns_409(client: AsyncClient) -> None:
    payload = {"email": "dup@example.com", "password": "supersecret1"}
    await client.post("/auth/register", json=payload)

    response = await client.post("/auth/register", json=payload)

    assert response.status_code == 409


async def test_register_short_password_returns_422(client: AsyncClient) -> None:
    response = await client.post(
        "/auth/register", json={"email": "weak@example.com", "password": "short"}
    )

    assert response.status_code == 422


async def test_login_success(client: AsyncClient) -> None:
    await client.post(
        "/auth/register", json={"email": "login@example.com", "password": "supersecret1"}
    )

    response = await client.post(
        "/auth/login", json={"email": "login@example.com", "password": "supersecret1"}
    )

    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]


async def test_login_wrong_password_returns_401(client: AsyncClient) -> None:
    await client.post(
        "/auth/register", json={"email": "login@example.com", "password": "supersecret1"}
    )

    response = await client.post(
        "/auth/login", json={"email": "login@example.com", "password": "wrongpassword"}
    )

    assert response.status_code == 401


async def test_login_unknown_email_returns_401(client: AsyncClient) -> None:
    response = await client.post(
        "/auth/login", json={"email": "nobody@example.com", "password": "whatever1"}
    )

    assert response.status_code == 401
