from fastapi import APIRouter

from kanban.core.dependencies import BoardServiceDep, CurrentUser
from kanban.schemas.column import ColumnDetail

router = APIRouter(prefix="/boards/{board_id}/columns", tags=["columns"])


@router.get("", response_model=list[ColumnDetail])
async def list_columns(
    board_id: int, current_user: CurrentUser, service: BoardServiceDep
) -> list[ColumnDetail]:
    board = await service.get_board(current_user.id, board_id)
    return [ColumnDetail.model_validate(column) for column in board.columns]
