from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from kanban.api.boards import router as boards_router
from kanban.api.cards import router as cards_router
from kanban.api.columns import router as columns_router
from kanban.core.exceptions import NotFoundError
from kanban.core.settings import get_settings


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(title=settings.app_name)

    @app.exception_handler(NotFoundError)
    def handle_not_found(request: Request, exc: NotFoundError) -> JSONResponse:
        return JSONResponse(status_code=404, content={"detail": str(exc)})

    @app.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    app.include_router(boards_router)
    app.include_router(columns_router)
    app.include_router(cards_router)

    return app


app = create_app()
