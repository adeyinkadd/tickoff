# Tickoff API Contract

## Conventions
- Content-Type: `application/json` for request/response bodies.
- Error format: `{"error": "plain message", "code": "short_code"}`
- Auth & guards (all routes except `signup`, `login`, `forgot`, `reset`):
  1. Same-site write check -> `403` (`forbidden_origin`)
  2. Valid `HttpOnly` session cookie -> `401` (`unauthorized`)
  3. List owner or `list_members` row -> `404` (`not_found`) if unauthorized (never leak existence)
- No live cross-device sync; clients fetch fresh state on navigation.

## Auth
- `POST /api/auth/signup` — `{email, password}` -> `201` (rate-limited)
- `POST /api/auth/login` — `{email, password}` -> `200` + session cookie; 5 failures / 15 min per email or IP hash -> `429` with `retryAfter`
- `POST /api/auth/logout` — revokes current session -> `200`
- `POST /api/auth/forgot` [NEW] — `{email}` -> `200` uniform response; rate-limited; sends Resend reset link
- `POST /api/auth/reset` [NEW] — `{token, password}` -> `200`; single-use, 30-min TTL, revokes all sessions

## Lists & Sharing
- `GET /api/lists` — owned + shared lists with open counts and `shared` flag
- `POST /api/lists` — `{name}` -> `201`
- `PATCH /api/lists/:id` — `{name}` -> `200` (owner or member)
- `DELETE /api/lists/:id` — `200` (owner only; cascades items)
- `POST /api/lists/:id/members` [NEW] — `{email}` -> `201` (owner only)
- `DELETE /api/lists/:id/members/:userId` [NEW] — `200` (owner removes member, or member removes self; removed user immediately gets `404`)

## Views, Tasks & Subtasks
- `GET /api/views/:view` [NEW] — `all` (grouped by list in list order), `important`, or `planned` (due dates ascending, overdue first)
- `GET /api/lists/:id/items` — items in `position` order with `subtask_count` (excludes `deleted_at IS NOT NULL`)
- `POST /api/lists/:id/items` — `{text, due_date?, important?}` -> `201`
- `PATCH /api/items/:id` — any of `{text, done, important, due_date, note, position}` -> `200` (sets/clears `completed_at`)
- `DELETE /api/items/:id` — soft delete (`deleted_at = now()`) -> `200`
- `POST /api/items/:id/restore` [NEW] — clears `deleted_at`, preserves `position` & subtasks -> `200`
- `GET /api/items/:id/subtasks` [NEW] — ordered subtasks -> `200`
- `POST /api/items/:id/subtasks` [NEW] — `{text}` -> `201`
- `PATCH /api/subtasks/:id` [NEW] — `{text?, done?, position?}` -> `200`
- `DELETE /api/subtasks/:id` [NEW] — `200`

## Search
- `GET /api/search?q=` [NEW] — requires 2+ chars; returns matching non-deleted items across owned/shared lists with `list_name`
