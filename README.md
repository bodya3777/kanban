# Kanban Board

A single-user-per-board Kanban tool: create boards, each with three fixed columns
(To Do, In Progress, Done), and manage cards with drag-and-drop reordering.

## Tech stack

- Backend: Python 3.12, FastAPI, SQLAlchemy (async), Alembic, MySQL, Poetry
- Frontend: React, TypeScript, Vite, Tailwind CSS, TanStack Query, dnd-kit, react-router
- Containers: Docker, Docker Compose
- CI/CD: GitHub Actions

## Repository structure

```
/backend    FastAPI application (see backend/src/kanban)
/frontend   React application (see frontend/src)
docker-compose.yml
```

## Environment variables

Copy `.env.example` to `.env` at the repo root before running Docker Compose:

| Variable | Used by | Description |
|---|---|---|
| `MYSQL_ROOT_PASSWORD` | mysql | Root password for the MySQL container |
| `MYSQL_DATABASE` | mysql, backend | Database name |
| `MYSQL_USER` | mysql, backend | Application database user |
| `MYSQL_PASSWORD` | mysql, backend | Application database user's password |
| `JWT_SECRET` | backend | Secret used to sign JWT access tokens |

The backend also reads its own settings via `KANBAN_`-prefixed environment
variables (see `backend/src/kanban/core/settings.py`), the most relevant being
`KANBAN_DATABASE_URL` and `KANBAN_JWT_SECRET`. When running via Docker Compose
these are derived automatically from the variables above.

The frontend reads `VITE_API_BASE_URL` at build time (see
`frontend/.env.example`), the URL of the backend API as reached from the
browser.

## Running via Docker Compose

```
cp .env.example .env
docker compose up --build
```

This starts MySQL, the backend (applying Alembic migrations on startup) on
`http://localhost:8000`, and the frontend on `http://localhost:5173`.

## Running locally without Docker

### Backend

Requires Python 3.12+, Poetry, and a running MySQL instance.

```
cd backend
poetry install
export KANBAN_DATABASE_URL="mysql+asyncmy://kanban:kanban@localhost:3306/kanban"
export KANBAN_JWT_SECRET="a-long-random-secret"
poetry run alembic upgrade head
poetry run uvicorn kanban.main:app --reload
```

The API is served at `http://localhost:8000`, with interactive docs at
`http://localhost:8000/docs`.

### Frontend

Requires Node.js 22+.

```
cd frontend
cp .env.example .env
npm install
npm run dev
```

The app is served at `http://localhost:5173`.

## Running tests

Backend tests need a real, disposable MySQL database (they reset the schema
before every test):

```
cd backend
export KANBAN_DATABASE_URL="mysql+asyncmy://kanban:kanban@localhost:3306/kanban"
export KANBAN_JWT_SECRET="a-long-random-secret"
poetry run pytest
```

Frontend tests:

```
cd frontend
npm run test
```

## Linting and type checking

```
cd backend && poetry run ruff check . && poetry run mypy src tests
cd frontend && npm run lint && npx tsc -b --noEmit
```
