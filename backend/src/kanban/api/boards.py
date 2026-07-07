from fastapi import APIRouter, status

from kanban.core.dependencies import BoardServiceDep, CurrentUser
from kanban.schemas.board import BoardCreate, BoardDetail, BoardRead

router = APIRouter(prefix="/boards", tags=["boards"])


@router.post("", response_model=BoardRead, status_code=status.HTTP_201_CREATED)
async def create_board(
    payload: BoardCreate, current_user: CurrentUser, service: BoardServiceDep
) -> BoardRead:
    board = await service.create_board(current_user.id, payload.name)
    return BoardRead.model_validate(board)


@router.get("", response_model=list[BoardRead])
async def list_boards(current_user: CurrentUser, service: BoardServiceDep) -> list[BoardRead]:
    boards = await service.list_boards(current_user.id)
    return [BoardRead.model_validate(board) for board in boards]


@router.get("/{board_id}", response_model=BoardDetail)
async def get_board(
    board_id: int, current_user: CurrentUser, service: BoardServiceDep
) -> BoardDetail:
    board = await service.get_board(current_user.id, board_id)
    return BoardDetail.model_validate(board)


@router.delete("/{board_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_board(board_id: int, current_user: CurrentUser, service: BoardServiceDep) -> None:
    await service.delete_board(current_user.id, board_id)
