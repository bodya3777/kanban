from httpx2 import AsyncClient


async def test_list_columns_requires_authentication(client: AsyncClient) -> None:
    response = await client.get("/boards/1/columns")

    assert response.status_code == 401


async def test_list_columns_returns_three_fixed_columns_with_cards(
    client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    create_response = await client.post("/boards", json={"name": "My Board"}, headers=auth_headers)
    board_id = create_response.json()["id"]

    response = await client.get(f"/boards/{board_id}/columns", headers=auth_headers)

    assert response.status_code == 200
    columns = response.json()
    assert [column["name"] for column in columns] == ["todo", "in_progress", "done"]
    assert all(column["cards"] == [] for column in columns)


async def test_list_columns_for_missing_board_returns_404(
    client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    response = await client.get("/boards/999/columns", headers=auth_headers)

    assert response.status_code == 404


async def test_list_columns_for_board_not_owned_returns_404(client: AsyncClient) -> None:
    owner_register = await client.post(
        "/auth/register", json={"email": "owner@example.com", "password": "supersecret1"}
    )
    assert owner_register.status_code == 201
    owner_login = await client.post(
        "/auth/login", json={"email": "owner@example.com", "password": "supersecret1"}
    )
    owner_headers = {"Authorization": f"Bearer {owner_login.json()['access_token']}"}
    board_response = await client.post(
        "/boards", json={"name": "My Board"}, headers=owner_headers
    )
    board_id = board_response.json()["id"]

    await client.post(
        "/auth/register", json={"email": "intruder@example.com", "password": "supersecret1"}
    )
    intruder_login = await client.post(
        "/auth/login", json={"email": "intruder@example.com", "password": "supersecret1"}
    )
    intruder_headers = {"Authorization": f"Bearer {intruder_login.json()['access_token']}"}

    response = await client.get(f"/boards/{board_id}/columns", headers=intruder_headers)

    assert response.status_code == 404
