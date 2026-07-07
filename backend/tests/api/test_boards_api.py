from httpx2 import AsyncClient


async def test_create_board_requires_authentication(client: AsyncClient) -> None:
    response = await client.post("/boards", json={"name": "My Board"})

    assert response.status_code == 401


async def test_create_board_success(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    response = await client.post("/boards", json={"name": "My Board"}, headers=auth_headers)

    assert response.status_code == 201
    body = response.json()
    assert body["name"] == "My Board"


async def test_create_board_validation_error(
    client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    response = await client.post("/boards", json={}, headers=auth_headers)

    assert response.status_code == 422


async def test_list_boards_only_returns_own_boards(
    client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    await client.post("/boards", json={"name": "Mine"}, headers=auth_headers)

    other_register = await client.post(
        "/auth/register", json={"email": "other@example.com", "password": "supersecret1"}
    )
    other_login = await client.post(
        "/auth/login", json={"email": "other@example.com", "password": "supersecret1"}
    )
    assert other_register.status_code == 201
    other_headers = {"Authorization": f"Bearer {other_login.json()['access_token']}"}
    await client.post("/boards", json={"name": "Not mine"}, headers=other_headers)

    response = await client.get("/boards", headers=auth_headers)

    assert response.status_code == 200
    names = [board["name"] for board in response.json()]
    assert names == ["Mine"]


async def test_get_board_returns_fixed_columns(
    client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    create_response = await client.post("/boards", json={"name": "My Board"}, headers=auth_headers)
    board_id = create_response.json()["id"]

    response = await client.get(f"/boards/{board_id}", headers=auth_headers)

    assert response.status_code == 200
    columns = response.json()["columns"]
    assert [column["name"] for column in columns] == ["todo", "in_progress", "done"]


async def test_get_board_not_found(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    response = await client.get("/boards/999", headers=auth_headers)

    assert response.status_code == 404


async def test_delete_board_success_and_then_not_found(
    client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    create_response = await client.post("/boards", json={"name": "My Board"}, headers=auth_headers)
    board_id = create_response.json()["id"]

    delete_response = await client.delete(f"/boards/{board_id}", headers=auth_headers)
    assert delete_response.status_code == 204

    get_response = await client.get(f"/boards/{board_id}", headers=auth_headers)
    assert get_response.status_code == 404
