# Code Review: Kanban Board MVP

Date: 2026-07-08
Scope: full codebase (`backend/`, `frontend/`) as of commit `221041a`. The repository has no uncommitted changes and no upstream branch to diff against, so this review covers the whole project rather than a single PR.
Criteria: rules from `AGENTS.md` (architecture, MVP scope, testing requirements) plus a search for logic bugs, security issues, duplication, and test gaps.

## How to read this report

Findings are grouped by severity: correctness/security bugs first, then test coverage gaps, then cleanup/duplication. Each entry includes the file, line, a description of the problem, and a concrete scenario where it manifests.

---

## Backend

### 1. Moving a card does not verify the target column belongs to the same board
**File:** `backend/src/kanban/services/card_service.py:70-95` (`move_card`)

`_owned_column` only checks that the target column belongs to a board owned by the current user, not that it belongs to the **same board** the card is being moved from. Since one user can own multiple boards, a card can be moved from board A into a column of board B belonging to the same user, even though the business model (three fixed columns per board) implies cards should stay within their own board.

**Scenario:** a user has boards "Work" and "Personal". A `POST /cards/{id}/move` call using a column id from "Personal" on a card that belongs to "Work" successfully transfers the card between boards, breaking the "board with three fixed columns" model the UI assumes.

### 2. `CardUpdate` provides no way to clear a card's description
**File:** `backend/src/kanban/schemas/card.py:14-17`, `backend/src/kanban/services/card_service.py:58-61`

`CardUpdate.description: str | None = None` uses `None` both as "field not supplied" and as "clear the description". In `update_card`, the check `if description is not None` means sending `description: null` to erase the description is silently ignored.

**Scenario:** a user creates a card with a description, then tries to remove it via the edit form (sends `description: null`). The backend ignores this, the old description remains stored, while the UI shows an empty field, a mismatch between what the user sees and the actual database state.

### 3. Password hashing (Argon2) blocks the event loop
**File:** `backend/src/kanban/core/security.py:14-22`

`hash_password` / `verify_password` run synchronous, CPU-heavy Argon2 hashing directly on the async path (`auth_service`), with no `run_in_executor`/`asyncio.to_thread`. During hashing, the process blocks the single event loop.

**Scenario:** several concurrent register/login requests: every other request (including unrelated boards/cards endpoints) is delayed for the duration of the Argon2 hashing, defeating the benefit of async FastAPI under load.

### 4. `verify_password` only catches one argon2 exception type
**File:** `backend/src/kanban/core/security.py:18-22`

Only `VerifyMismatchError` is handled. Other argon2 library exceptions (e.g. `InvalidHash`, if the stored hash is corrupted or in an old format) are not caught and surface as an unhandled 500 instead of the expected 401.

**Scenario:** a corrupted or legacy-format password hash in the database: a login attempt fails with a 500 Internal Server Error instead of a clean "invalid credentials" response.

### 5. No length limits on string fields at the Pydantic schema level
**File:** `backend/src/kanban/schemas/board.py:8` (`BoardCreate.name`), the card `title` field

In the database, `name`/`title` are `String(255)` (`database/models/board.py:18`, `database/models/card.py:25`), but the Pydantic schemas have no `max_length`. An overly long string is not rejected by validation (422); it reaches MySQL and fails there.

**Scenario:** a client sends a 10,000-character board name: instead of a clean 422 validation error, the user gets an opaque 500 from the backend due to a database error (`Data too long for column`).

### 6. `jwt_secret` defaults to `"change-me"` with no startup guard
**File:** `backend/src/kanban/core/settings.py:12`

If the `KANBAN_JWT_SECRET` environment variable is forgotten in production/staging, the application silently starts up with a publicly known secret and issues tokens that are trivial to forge.

**Scenario:** a deployment without a `.env` file or without the environment variable set: the service starts without errors, signing JWTs with `"change-me"`; anyone aware of the default (it is in the public repository) can forge an auth token.

### 7. No protection against races on concurrent card create/move
**File:** `backend/src/kanban/services/card_service.py:37-47, 70-95`

Card `position` is computed in Python (`len(siblings)` / re-indexing a list) with no unique database constraint or row locking. Two concurrent requests can read the same "siblings" list before either has written its changes.

**Scenario:** two cards created concurrently in the same column (or two concurrent moves) can end up with the same `position`, breaking sort order within the column. This does not show up in single-threaded tests but is a real risk under load.

### 8. Duplicated ownership-check logic
**File:** `backend/src/kanban/services/card_service.py:17-24` vs. the equivalent check in `board_service.py` / column-level logic

The pattern "load the board by id, check `board.owner_id == owner_id`, otherwise raise `NotFoundError`" is repeated across several services instead of living in one shared helper in the `database` module or a base service.

**Cost:** changing the authorization rule (e.g. adding soft-delete or shared boards later) requires a synchronized edit in multiple places, easy to miss one.

---

## Backend: test coverage gaps (explicit AGENTS.md requirements)

AGENTS.md explicitly requires: "api: integration tests per endpoint (boards, columns, cards, auth) covering the success path plus key error cases (not found, validation error, unauthorized)".

### 9. No `test_columns_api.py` at all
**File:** `backend/tests/api/` (file missing)

`test_auth_api.py`, `test_boards_api.py`, and `test_cards_api.py` exist, but there is no test for the columns endpoint at all, zero coverage for an entire resource.

### 10. No "unauthorized/not owned" tests for update/delete/move on cards
**File:** `backend/tests/api/test_cards_api.py`

A "foreign resource" test exists only for `create`; there is no check that user B cannot update/delete/move a card owned by user A (403/404). This matters especially given finding #1 above.

### 11. No tests for `move_card` position-clamping edge cases
**File:** `backend/tests/services/test_card_service.py`

`position = max(0, min(target_position, len(target_siblings)))` has no test passing a negative position or a position beyond the list bounds to confirm the clamping is correct.

---

## Frontend

### 12. Mutation errors (create/update/delete/move card) are never surfaced to the user
**Files:** `frontend/src/components/Column.tsx:36-43`, `frontend/src/features/cards/hooks.ts`, `frontend/src/features/boards/BoardPage.tsx`

`Column.handleSubmit` closes the modal immediately after calling `onUpdateCard`/`onCreateCard`, without waiting for the mutation result. None of the hooks in `cards/hooks.ts` has an `onError`, and `BoardPage.tsx` never renders a mutation error anywhere.

**Scenario:** a user edits a card's title and clicks "Save"; the request fails (network, 401, validation), the modal still closes as if the change was saved, but the data was actually lost with no error message shown.

### 13. The API client does not handle 401: an expired token is never cleared and no redirect to login happens
**File:** `frontend/src/api/client.ts:36-39`

`apiRequest` throws an `ApiError` the same way for any non-2xx status, with no special branch for 401. Combined with finding #12, a user with an expired token gets silent failures on every action, stuck on a non-functional page with no indication they need to log in again.

### 14. `CardModal`'s `submitting` prop is never passed, so double-click is not blocked
**File:** `frontend/src/components/CardModal.tsx:18,72`, called from `frontend/src/components/Column.tsx:75-81`

`CardModal` accepts `submitting?: boolean` and disables the submit button with it, but its only caller (`Column.tsx`) never passes this prop, so it is always `undefined`.

**Scenario:** a quick double-click on "Create" in the new-card modal fires `onCreateCard` twice before the first request completes, resulting in a duplicate card.

### 15. `logout()` does not clear the React Query cache
**File:** `frontend/src/features/auth/AuthProvider.tsx:16-19`

`logout` clears the token and the `token` state, but never calls `queryClient.clear()`/`removeQueries()`. Cached queries (`['boards']`, `['boards', id]`) remain in memory.

**Scenario:** user A logs out, user B logs in in the same tab without a full page reload: until the background refetch completes (or longer, if it fails), user B briefly sees user A's cached board data.

### 16. `BoardListPage` does not handle the board-loading error state
**File:** `frontend/src/features/boards/BoardListPage.tsx:9,43`

Only `isLoading` is destructured from `useBoards()`, not `isError`. If the request fails (401/500), `isLoading` becomes `false`, `boards` stays `undefined`, and the list simply looks empty, indistinguishable from "the user genuinely has no boards".

### 17. `BoardPage` does not validate `boardId` from the URL
**File:** `frontend/src/features/boards/BoardPage.tsx:8-9`

`Number(params.boardId)` is used with no validation: an invalid or missing route parameter silently becomes `NaN`, and `useBoard(NaN)` still fires a request (`/boards/NaN`) instead of immediately showing an error.

### 18. No optimistic update for drag-and-drop, the card visually snaps back and forth
**File:** `frontend/src/features/cards/hooks.ts:38-54` (`useMoveCard`)

State only updates via `invalidateQueries` after the server responds; during network latency the card visually reverts to its old position, then jumps to the new one.

---

## Frontend: test coverage gaps (explicit AGENTS.md requirements)

AGENTS.md: "api client modules: tests with mocked fetch calls, covering success and error responses" and "drag-and-drop/move logic: test that moving a card updates state and triggers the correct API call".

### 19. `boards.test.ts` and `cards.test.ts` only test success responses
Only `api/auth.test.ts` has an error-path test; the boards and cards client modules have no such coverage.

### 20. No test simulating a completed drag-and-drop in `Board.test.tsx`
There is a unit test for the pure function `resolveCardDrop.test.ts`, but no test that checks `Board.tsx`/`handleDragEnd` itself, i.e. that it calls `onMoveCard(cardId, columnId, position)` with the correct argument order.

---

## Cleanup / duplication

### 21. The `mockFetch` helper is copy-pasted across four test files
**Files:** `frontend/src/api/client.test.ts`, `auth.test.ts`, `boards.test.ts`, `cards.test.ts`

A nearly identical fetch mock is duplicated across four files instead of living in a shared test utility module, contrary to the AGENTS.md rule "Split all code into small, focused, reusable modules... extract shared code into a common module instead of copy-pasting" (this rule explicitly extends to test code as well).

---

## Priority summary

| # | Priority | What |
|---|---|---|
| 1, 2 | High (business logic bug) | Move across boards owned by the same user; description cannot be cleared |
| 3, 4, 6 | High (security/reliability) | Blocking password hashing, incomplete exception handling, default JWT secret |
| 12, 13 | High (UX/data) | Silent loss of edits on mutation failure, no 401 handling |
| 9, 10 | Medium (tests) | Missing columns API coverage and unauthorized-access test cases |
| 5, 7, 14-18 | Medium | Length validation, position races, double submit, stale cache on logout, load-error handling, NaN boardId, drag-and-drop flicker |
| 8, 11, 19, 20, 21 | Low | Duplication, edge-case tests, API client error-path test coverage |

Overall, the architecture and module layout (`api/services/schemas/database` on the backend, `components/features/api` on the frontend) match what's described in AGENTS.md. The most important issues to fix first are the missing same-board check on card move (#1) and the complete lack of mutation-error feedback on the frontend (#12, #13).
