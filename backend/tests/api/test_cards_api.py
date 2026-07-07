from httpx2 import AsyncClient


async def _create_board_and_get_todo_column_id(
    client: AsyncClient, headers: dict[str, str]
) -> int:
    create_response = await client.post("/boards", json={"name": "My Board"}, headers=headers)
    board_id = create_response.json()["id"]
    board_response = await client.get(f"/boards/{board_id}", headers=headers)
    todo_column = next(
        column for column in board_response.json()["columns"] if column["name"] == "todo"
    )
    return int(todo_column["id"])


async def _register_and_login(client: AsyncClient, email: str) -> dict[str, str]:
    register = await client.post(
        "/auth/register", json={"email": email, "password": "supersecret1"}
    )
    assert register.status_code == 201
    login = await client.post("/auth/login", json={"email": email, "password": "supersecret1"})
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


async def test_create_card_requires_authentication(client: AsyncClient) -> None:
    response = await client.post("/columns/1/cards", json={"title": "Task"})

    assert response.status_code == 401


async def test_create_card_success(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    column_id = await _create_board_and_get_todo_column_id(client, auth_headers)

    response = await client.post(
        f"/columns/{column_id}/cards",
        json={"title": "Task 1", "priority": "high"},
        headers=auth_headers,
    )

    assert response.status_code == 201
    body = response.json()
    assert body["title"] == "Task 1"
    assert body["priority"] == "high"
    assert body["position"] == 0


async def test_create_card_validation_error(
    client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    column_id = await _create_board_and_get_todo_column_id(client, auth_headers)

    response = await client.post(f"/columns/{column_id}/cards", json={}, headers=auth_headers)

    assert response.status_code == 422


async def test_create_card_in_column_not_owned_returns_404(client: AsyncClient) -> None:
    owner_headers = await _register_and_login(client, "owner@example.com")
    column_id = await _create_board_and_get_todo_column_id(client, owner_headers)
    intruder_headers = await _register_and_login(client, "intruder@example.com")

    response = await client.post(
        f"/columns/{column_id}/cards", json={"title": "Task"}, headers=intruder_headers
    )

    assert response.status_code == 404


async def test_update_card(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    column_id = await _create_board_and_get_todo_column_id(client, auth_headers)
    create_response = await client.post(
        f"/columns/{column_id}/cards", json={"title": "Original"}, headers=auth_headers
    )
    card_id = create_response.json()["id"]

    response = await client.patch(
        f"/cards/{card_id}", json={"title": "Updated"}, headers=auth_headers
    )

    assert response.status_code == 200
    assert response.json()["title"] == "Updated"


async def test_update_card_can_clear_description(
    client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    column_id = await _create_board_and_get_todo_column_id(client, auth_headers)
    create_response = await client.post(
        f"/columns/{column_id}/cards",
        json={"title": "Task", "description": "Original desc"},
        headers=auth_headers,
    )
    card_id = create_response.json()["id"]

    response = await client.patch(
        f"/cards/{card_id}", json={"description": None}, headers=auth_headers
    )

    assert response.status_code == 200
    assert response.json()["description"] is None


async def test_update_card_not_owned_returns_404(client: AsyncClient) -> None:
    owner_headers = await _register_and_login(client, "owner@example.com")
    column_id = await _create_board_and_get_todo_column_id(client, owner_headers)
    create_response = await client.post(
        f"/columns/{column_id}/cards", json={"title": "Task"}, headers=owner_headers
    )
    card_id = create_response.json()["id"]
    intruder_headers = await _register_and_login(client, "intruder@example.com")

    response = await client.patch(
        f"/cards/{card_id}", json={"title": "Hijacked"}, headers=intruder_headers
    )

    assert response.status_code == 404


async def test_delete_card(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    column_id = await _create_board_and_get_todo_column_id(client, auth_headers)
    create_response = await client.post(
        f"/columns/{column_id}/cards", json={"title": "Task"}, headers=auth_headers
    )
    card_id = create_response.json()["id"]

    response = await client.delete(f"/cards/{card_id}", headers=auth_headers)

    assert response.status_code == 204


async def test_delete_card_not_owned_returns_404(client: AsyncClient) -> None:
    owner_headers = await _register_and_login(client, "owner@example.com")
    column_id = await _create_board_and_get_todo_column_id(client, owner_headers)
    create_response = await client.post(
        f"/columns/{column_id}/cards", json={"title": "Task"}, headers=owner_headers
    )
    card_id = create_response.json()["id"]
    intruder_headers = await _register_and_login(client, "intruder@example.com")

    response = await client.delete(f"/cards/{card_id}", headers=intruder_headers)

    assert response.status_code == 404


async def test_move_card(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    board_response = await client.post(
        "/boards", json={"name": "My Board"}, headers=auth_headers
    )
    board_id = board_response.json()["id"]
    board_detail = (await client.get(f"/boards/{board_id}", headers=auth_headers)).json()
    todo_id = next(c["id"] for c in board_detail["columns"] if c["name"] == "todo")
    in_progress_id = next(
        c["id"] for c in board_detail["columns"] if c["name"] == "in_progress"
    )

    create_response = await client.post(
        f"/columns/{todo_id}/cards", json={"title": "Task"}, headers=auth_headers
    )
    card_id = create_response.json()["id"]

    response = await client.post(
        f"/cards/{card_id}/move",
        json={"column_id": in_progress_id, "position": 0},
        headers=auth_headers,
    )

    assert response.status_code == 200
    body = response.json()
    assert body["column_id"] == in_progress_id
    assert body["position"] == 0


async def test_move_card_to_missing_column_returns_404(
    client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    column_id = await _create_board_and_get_todo_column_id(client, auth_headers)
    create_response = await client.post(
        f"/columns/{column_id}/cards", json={"title": "Task"}, headers=auth_headers
    )
    card_id = create_response.json()["id"]

    response = await client.post(
        f"/cards/{card_id}/move", json={"column_id": 999, "position": 0}, headers=auth_headers
    )

    assert response.status_code == 404


async def test_move_card_not_owned_returns_404(client: AsyncClient) -> None:
    owner_headers = await _register_and_login(client, "owner@example.com")
    column_id = await _create_board_and_get_todo_column_id(client, owner_headers)
    create_response = await client.post(
        f"/columns/{column_id}/cards", json={"title": "Task"}, headers=owner_headers
    )
    card_id = create_response.json()["id"]
    intruder_headers = await _register_and_login(client, "intruder@example.com")
    intruder_column_id = await _create_board_and_get_todo_column_id(client, intruder_headers)

    response = await client.post(
        f"/cards/{card_id}/move",
        json={"column_id": intruder_column_id, "position": 0},
        headers=intruder_headers,
    )

    assert response.status_code == 404


async def test_move_card_rejects_column_from_different_board(
    client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    work_board = await client.post("/boards", json={"name": "Work"}, headers=auth_headers)
    personal_board = await client.post(
        "/boards", json={"name": "Personal"}, headers=auth_headers
    )
    work_detail = (
        await client.get(f"/boards/{work_board.json()['id']}", headers=auth_headers)
    ).json()
    personal_detail = (
        await client.get(f"/boards/{personal_board.json()['id']}", headers=auth_headers)
    ).json()
    work_todo_id = next(c["id"] for c in work_detail["columns"] if c["name"] == "todo")
    personal_todo_id = next(c["id"] for c in personal_detail["columns"] if c["name"] == "todo")

    create_response = await client.post(
        f"/columns/{work_todo_id}/cards", json={"title": "Task"}, headers=auth_headers
    )
    card_id = create_response.json()["id"]

    response = await client.post(
        f"/cards/{card_id}/move",
        json={"column_id": personal_todo_id, "position": 0},
        headers=auth_headers,
    )

    assert response.status_code == 404
