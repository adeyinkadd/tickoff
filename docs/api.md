# Tickoff API

## Conventions
- JSON request and response bodies.
- Errors: `{"error": "plain message"}` with the matching status code.
- Guards on every route except signup, login, forgot and reset:
  1. Writes from another site's page -> `403`
  2. No valid session cookie -> `401`
  3. Not the list's owner or a member -> `404`, so a list's existence never leaks
- No live sync: each device loads fresh data when a page opens.
- Dates are `YYYY-MM-DD`. Positions are fractional-indexing keys, sorted byte-wise.

## Auth
- `POST /api/auth/signup` `{email, password}` -> `201` and a session cookie
- `POST /api/auth/login` `{email, password}` -> `200` and a session cookie. After 5 failed tries for an email, or 20 from one network, within 15 minutes -> `429` with `retryAfter` in seconds
- `POST /api/auth/logout` -> `200`, ends this session
- `POST /api/auth/forgot` `{email}` -> `200` with the same message whether or not the account exists; emails a reset link through Resend. 3 per email and 10 per network every 15 minutes
- `POST /api/auth/reset` `{token, password}` -> `200`. The link works once, for 30 minutes; a newer link replaces older ones; every session for the account ends

## Lists and sharing
- `GET /api/lists` -> owned and shared lists, each with `open_count`, `item_count`, `is_owner`, `shared` and `owner_email`
- `POST /api/lists` `{name}` -> `201`
- `GET /api/lists/:id` -> one list
- `PATCH /api/lists/:id` `{name}` -> `200` (owner or member)
- `DELETE /api/lists/:id` -> `200` (owner only; a member gets `403`)
- `GET /api/lists/:id/members` -> owner first, then members
- `POST /api/lists/:id/members` `{email}` -> `201` (owner only). `404` when no account uses the email, `409` when already shared
- `DELETE /api/lists/:id/members/:userId` -> `200`. The owner removes anyone; a member can remove themselves. A removed member gets `404` everywhere at once

## Tasks
- `GET /api/lists/:id/items` -> tasks in position order, each with `subtask_count` and `subtask_done_count`
- `POST /api/lists/:id/items` `{text, important?, due_date?, note?}` -> `201`
- `PATCH /api/items/:id` any of `{text, done, important, due_date, note, position}` -> `200`. Ticking sets `completed_at`, unticking clears it
- `DELETE /api/items/:id` -> `200`, soft delete
- `POST /api/items/:id/restore` -> `200`, brings a deleted task back with its subtasks
- `DELETE /api/lists/:id/items?done=true` -> `{removed, ids}`, soft-deletes every done task so Undo can restore each id

## Subtasks
- `GET /api/items/:id/subtasks` -> in position order
- `POST /api/items/:id/subtasks` `{text}` -> `201`
- `PATCH /api/subtasks/:id` any of `{text, done, position}` -> `200`
- `DELETE /api/subtasks/:id` -> `200`

## Views and search
- `GET /api/views/all` -> every task across the user's lists, in list order, each with `list_name`
- `GET /api/views/important` -> starred tasks, open first
- `GET /api/views/planned` -> tasks with a due date, open first, earliest date first
- `GET /api/search?q=` -> up to 50 tasks whose text or note contains the words, across owned and shared lists. Needs 2 or more characters
