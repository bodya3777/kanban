# AGENTS.md: Kanban Board MVP

Instructions and implementation plan for any agent (human or AI) working in this repository.

## Ground rules

- Do not use emojis anywhere: code, comments, commit messages, UI copy, README, CI logs.
- Do not use em dashes (—) anywhere: code, comments, commit messages, UI copy, README. Use a comma, colon, period, or parentheses instead.
- Use the latest stable version of every library/framework listed below at the time of implementation. Do not pin to old majors.
- Split all code into small, focused, reusable modules. Avoid duplicating logic across files, extract shared code into a common module instead of copy-pasting.
- No commented-out code, no dead code, no placeholder/TODO stubs left in committed code.
- Commit every change (each completed step/task gets its own commit) with a short, plain description of what changed. Do not add any authorship/co-author markers (no "Co-Authored-By", no AI/tool signature) to commit messages.

## Tech stack

- Backend language: Python 3 (latest stable 3.x)
- Backend framework: FastAPI
- Dependency management: Poetry
- ORM: SQLAlchemy (2.x style, async)
- Migrations: Alembic
- Database: MySQL
- Frontend: React (latest, with TypeScript)
- Styling: Tailwind CSS
- Containers: Docker + Docker Compose
- CI/CD: GitHub Actions, build and push Docker images for both backend and frontend on every push/PR

## Repository structure

Two top-level application folders, each independently containerized:

```
/backend
/frontend
```

### backend/ layout

```
backend/
  src/
    kanban/
      api/            # FastAPI routers, one module per resource (boards, columns, cards, users)
      core/            # settings, security, dependency wiring, exception handlers
      schemas/         # Pydantic request/response models
      services/        # business logic, one module per domain concept
      database/        # isolated persistence module (see below)
      main.py          # FastAPI app factory / entrypoint
  tests/
  alembic.ini
  pyproject.toml
  Dockerfile
```

### database module (backend/src/kanban/database/)

Persistence is fully isolated behind this module so the rest of the backend never talks to SQLAlchemy directly:

```
database/
  models/            # SQLAlchemy ORM models, one file per entity
  repositories/       # repository classes exposing domain-level methods (BoardRepository, CardRepository, ...)
  migrations/          # Alembic migration scripts
  session.py           # engine + session factory
  base.py              # declarative base
```

Rules:
- Services call repositories, never raw SQLAlchemy sessions.
- Every entity gets its own model file and its own repository file.
- Every schema change ships as an Alembic migration in the same commit.

### frontend/ layout

```
frontend/
  src/
    components/       # reusable, presentational components (Board, Column, Card, Modal, Button, ...)
    features/          # feature-scoped logic (boards, cards, auth), each with its own hooks/api calls
    api/               # typed API client, one module per backend resource
    styles/            # Tailwind config, design tokens
    App.tsx
  public/
  package.json
  tailwind.config.ts
  Dockerfile
```

## Color palette (Tailwind design tokens)

Neutral, low-saturation base with distinct status colors so columns and priority tags stay readable and accessible (WCAG AA contrast) in both light and dark mode.

| Token | Usage | Light | Dark |
|---|---|---|---|
| `background` | app background | `#F8FAFC` (slate-50) | `#0F172A` (slate-900) |
| `surface` | cards, panels | `#FFFFFF` | `#1E293B` (slate-800) |
| `border` | dividers, card borders | `#E2E8F0` (slate-200) | `#334155` (slate-700) |
| `text-primary` | main text | `#0F172A` (slate-900) | `#F1F5F9` (slate-100) |
| `text-secondary` | muted text | `#64748B` (slate-500) | `#94A3B8` (slate-400) |
| `primary` | primary actions, links, focus ring | `#4F46E5` (indigo-600) | `#6366F1` (indigo-500) |
| `column-todo` | "To Do" column accent | `#94A3B8` (slate-400) | `#94A3B8` (slate-400) |
| `column-in-progress` | "In Progress" column accent | `#F59E0B` (amber-500) | `#FBBF24` (amber-400) |
| `column-done` | "Done" column accent | `#10B981` (emerald-500) | `#34D399` (emerald-400) |
| `priority-low` | low priority tag | `#22C55E` (green-500) | `#4ADE80` (green-400) |
| `priority-medium` | medium priority tag | `#F59E0B` (amber-500) | `#FBBF24` (amber-400) |
| `priority-high` | high priority tag | `#EF4444` (red-500) | `#F87171` (red-400) |
| `danger` | destructive actions | `#DC2626` (red-600) | `#EF4444` (red-500) |

Define these as CSS variables / Tailwind theme extensions in `frontend/src/styles`, never hardcode hex values in components.

## Docker

- `backend/Dockerfile`: multi-stage build, Poetry installs dependencies in a builder stage, final stage runs Uvicorn with no build tools.
- `frontend/Dockerfile`: multi-stage build, `npm run build` in a builder stage, final stage serves the static bundle (nginx).
- `docker-compose.yml` at repo root: `backend`, `frontend`, and `mysql` services for local development, with a named volume for MySQL data and health checks gating startup order.

## CI/CD (GitHub Actions)

Workflow(s) under `.github/workflows/`:
- Lint and test backend (ruff/mypy/pytest) and frontend (eslint/tsc/tests) on every push and PR.
- Build the backend Docker image and the frontend Docker image on every push to main and on tags.
- Push built images to the configured container registry.
- Run Alembic migration check (`alembic check` / autogenerate diff) in CI to catch missing migrations.

## What the board does (MVP)

A single-user-per-board Kanban tool with the bare minimum to organize work:

- A board has three fixed columns: To Do, In Progress, Done (no custom columns in MVP).
- A card is just a title, an optional description, and a priority (low/medium/high).
- Cards can be created, edited, and deleted.
- Cards move between columns via drag and drop (or a simple "move" action as a fallback).
- One user owns their boards; simple login/register, no roles, no sharing, no permissions.
- No comments, no attachments, no due dates, no notifications, no activity log, no search/filter in MVP: these are explicitly out of scope for v1.

## MVP feature scope

- Users can create boards.
- Boards contain the three fixed columns above (not reorderable, not renameable in MVP).
- Cards can be created, edited, deleted, and moved between columns (drag and drop) and reordered within a column.
- Cards support: title, description, priority (low/medium/high).
- Basic authentication (register/login) to scope boards per user.

## Keep it simple

This is an MVP. Prefer the simplest implementation that works over the "correct" enterprise pattern:

- Do not add abstractions, interfaces, or config options for things the MVP doesn't need (no plugin systems, no multi-tenancy, no feature flags, no generic/configurable column sets).
- Keep the module split described above (api/services/schemas/database), but keep each module small and flat — do not add extra layers on top of it.
- Prefer one straightforward way of doing something over multiple configurable strategies.
- Only build what is listed in "What the board does (MVP)" above; anything else is a later iteration, not part of this plan.

## Testing

Every feature in the MVP scope ships with automated tests in the same commit. No feature is done without tests.

Backend (pytest):
- database module: repository tests for each entity (create, read, update, delete) run against a real disposable test database, not mocks.
- services: unit tests for business logic, in particular card move/reorder between columns and ordering within a column.
- api: integration tests per endpoint (boards, columns, cards, auth) covering the success path plus key error cases (not found, validation error, unauthorized).
- auth: tests for register, login, password hashing, and rejecting invalid or missing credentials.

Frontend (Vitest and React Testing Library):
- components: render tests for Board, Column, Card, and the card create/edit modal.
- api client modules: tests with mocked fetch calls, covering success and error responses.
- drag-and-drop/move logic: test that moving a card updates state and triggers the correct API call.

CI runs both suites on every push and PR (see CI/CD above) and fails the build on any failing test.

## Implementation plan

1. Scaffold repository: `backend/` and `frontend/` folders, Poetry project, base FastAPI app, base React + Tailwind app, root `docker-compose.yml`.
2. Build the `database` module: declarative base, session management, entity models (User, Board, Column, Card), initial Alembic migration.
3. Implement repositories for each entity on top of the database module.
4. Implement backend services and FastAPI routers for boards, columns, and cards (CRUD + move/reorder endpoints), wired through Pydantic schemas.
5. Implement authentication (register/login, password hashing, JWT session).
6. Implement frontend API client modules matching backend resources.
7. Implement frontend components: Board view, Column, Card, Card modal (create/edit), drag-and-drop reordering, applying the color palette/design tokens above.
8. Wire up authentication screens (login/register) and route guarding on the frontend.
9. Write backend tests (pytest) for services/repositories/API, and frontend tests for core components.
10. Write Dockerfiles for backend and frontend; validate the full stack via `docker-compose up`.
11. Add GitHub Actions workflows: lint/test on PR, build and push Docker images on merge to main.
12. Write project README covering setup, environment variables, and how to run locally and via Docker.
