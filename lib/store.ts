import "server-only";
import { generateKeyBetween } from "fractional-indexing";
import { query } from "./db";

export const LIST_COLORS = ["green", "blue", "purple", "pink", "red", "orange", "teal", "slate"] as const;
export type ListColor = (typeof LIST_COLORS)[number];

export type List = {
  id: string;
  name: string;
  icon: string | null;
  color: ListColor;
  open_count: number;
  item_count: number;
  is_owner: boolean;
  shared: boolean;
  owner_email: string;
  created_at: string;
};

export type Item = {
  id: string;
  list_id: string;
  text: string;
  done: boolean;
  important: boolean;
  due_date: string | null;
  due_time: string | null;
  note: string | null;
  position: string;
  completed_at: string | null;
  deleted_at: string | null;
  subtask_count: number;
  subtask_done_count: number;
  created_at: string;
};

export type ViewItem = Item & { list_name: string; list_icon: string | null; list_color: ListColor; list_shared: boolean };

export type Subtask = {
  id: string;
  item_id: string;
  text: string;
  done: boolean;
  position: string;
  created_at: string;
};

export type Member = { user_id: string; email: string; role: "owner" | "member" };

export type View = "all" | "important" | "planned";

/** True when the user owns list `l` or is a member of it. $USER is replaced with the parameter. */
function canAccess(listAlias: string, userParam: string): string {
  return `(${listAlias}.user_id = ${userParam} OR EXISTS (
    SELECT 1 FROM list_members m WHERE m.list_id = ${listAlias}.id AND m.user_id = ${userParam}))`;
}

const LIST_COLUMNS = `l.id, l.name, l.icon, l.color, l.created_at,
  (count(i.id) FILTER (WHERE NOT i.done))::int AS open_count,
  count(i.id)::int AS item_count,
  (l.user_id = $1) AS is_owner,
  (l.user_id <> $1 OR EXISTS (SELECT 1 FROM list_members m WHERE m.list_id = l.id)) AS shared,
  (SELECT u.email FROM users u WHERE u.id = l.user_id) AS owner_email`;

const ITEM_COLUMNS = `i.id, i.list_id, i.text, i.done, i.important, i.due_date::text AS due_date, to_char(i.due_time, 'HH24:MI') AS due_time, i.note,
  i.position, i.completed_at, i.deleted_at, i.created_at,
  (SELECT count(*)::int FROM subtasks s WHERE s.item_id = i.id) AS subtask_count,
  (SELECT count(*)::int FROM subtasks s WHERE s.item_id = i.id AND s.done) AS subtask_done_count`;

/* ---------- Lists ---------- */

export function getLists(userId: string): Promise<List[]> {
  return query<List>(
    `SELECT ${LIST_COLUMNS}
       FROM lists l
       LEFT JOIN items i ON i.list_id = l.id AND i.deleted_at IS NULL
      WHERE ${canAccess("l", "$1")}
      GROUP BY l.id
      ORDER BY l.created_at, l.id`,
    [userId],
  );
}

export async function getList(userId: string, listId: string): Promise<List | null> {
  const [list] = await query<List>(
    `SELECT ${LIST_COLUMNS}
       FROM lists l
       LEFT JOIN items i ON i.list_id = l.id AND i.deleted_at IS NULL
      WHERE l.id = $2 AND ${canAccess("l", "$1")}
      GROUP BY l.id`,
    [userId, listId],
  );
  return list ?? null;
}

/** New lists take the next of the eight colours unless one is given. */
export async function createList(
  userId: string,
  name: string,
  style: { icon?: string | null; color?: ListColor } = {},
): Promise<List> {
  const [list] = await query<List>(
    `INSERT INTO lists (user_id, name, icon, color)
     VALUES ($1, $2, $3, COALESCE($4, (ARRAY['green','blue','purple','pink','red','orange','teal','slate'])
       [((SELECT count(*) FROM lists WHERE user_id = $1) % 8) + 1]))
     RETURNING id, name, icon, color, created_at, 0 AS open_count, 0 AS item_count,
               true AS is_owner, false AS shared,
               (SELECT email FROM users WHERE id = $1) AS owner_email`,
    [userId, name, style.icon ?? null, style.color ?? null],
  );
  return list;
}

export type ListChanges = { name?: string; icon?: string | null; color?: ListColor };

export async function updateList(userId: string, listId: string, changes: ListChanges): Promise<boolean> {
  const sets: string[] = [];
  const params: unknown[] = [userId, listId];
  for (const key of ["name", "icon", "color"] as const) {
    if (changes[key] !== undefined) {
      params.push(changes[key]);
      sets.push(`${key} = $${params.length}`);
    }
  }
  if (sets.length === 0) return Boolean(await getList(userId, listId));
  const rows = await query(
    `UPDATE lists l SET ${sets.join(", ")} WHERE l.id = $2 AND ${canAccess("l", "$1")} RETURNING l.id`,
    params,
  );
  return rows.length > 0;
}

export function renameList(userId: string, listId: string, name: string): Promise<boolean> {
  return updateList(userId, listId, { name });
}

/** Only the owner can delete a list. Returns "forbidden" when a member tries. */
export async function deleteList(userId: string, listId: string): Promise<"deleted" | "forbidden" | "missing"> {
  const list = await getList(userId, listId);
  if (!list) return "missing";
  if (!list.is_owner) return "forbidden";
  await query("DELETE FROM lists WHERE id = $1 AND user_id = $2", [listId, userId]);
  return "deleted";
}

/* ---------- Sharing ---------- */

export async function getMembers(userId: string, listId: string): Promise<Member[] | null> {
  if (!(await getList(userId, listId))) return null;
  return query<Member>(
    `SELECT u.id AS user_id, u.email, 'owner' AS role
       FROM lists l JOIN users u ON u.id = l.user_id
      WHERE l.id = $1
     UNION ALL
     SELECT u.id, u.email, 'member'
       FROM list_members m JOIN users u ON u.id = m.user_id
      WHERE m.list_id = $1
     ORDER BY role DESC, email`,
    [listId],
  );
}

export type AddMemberResult =
  | { ok: true; member: Member }
  | { ok: false; reason: "missing" | "forbidden" | "no_account" | "self" | "already" };

export async function addMember(userId: string, listId: string, email: string): Promise<AddMemberResult> {
  const list = await getList(userId, listId);
  if (!list) return { ok: false, reason: "missing" };
  if (!list.is_owner) return { ok: false, reason: "forbidden" };

  const [invitee] = await query<{ id: string; email: string }>("SELECT id, email FROM users WHERE email = $1", [email]);
  if (!invitee) return { ok: false, reason: "no_account" };
  if (invitee.id === userId) return { ok: false, reason: "self" };

  const rows = await query(
    `INSERT INTO list_members (list_id, user_id, invited_by) VALUES ($1, $2, $3)
     ON CONFLICT (list_id, user_id) DO NOTHING RETURNING user_id`,
    [listId, invitee.id, userId],
  );
  if (rows.length === 0) return { ok: false, reason: "already" };
  return { ok: true, member: { user_id: invitee.id, email: invitee.email, role: "member" } };
}

/** The owner can remove anyone; a member can remove only themselves. */
export async function removeMember(userId: string, listId: string, memberId: string): Promise<"removed" | "forbidden" | "missing"> {
  const list = await getList(userId, listId);
  if (!list) return "missing";
  if (!list.is_owner && memberId !== userId) return "forbidden";
  const rows = await query("DELETE FROM list_members WHERE list_id = $1 AND user_id = $2 RETURNING user_id", [
    listId,
    memberId,
  ]);
  return rows.length > 0 ? "removed" : "missing";
}

/* ---------- Items ---------- */

export async function getItems(userId: string, listId: string): Promise<Item[] | null> {
  if (!(await getList(userId, listId))) return null;
  return query<Item>(
    `SELECT ${ITEM_COLUMNS}
       FROM items i
      WHERE i.list_id = $1 AND i.deleted_at IS NULL
      ORDER BY i.position COLLATE "C" ASC, i.created_at ASC, i.id ASC`,
    [listId],
  );
}

export async function getView(userId: string, view: View): Promise<ViewItem[]> {
  const filter =
    view === "important" ? "AND i.important" : view === "planned" ? "AND i.due_date IS NOT NULL" : "";
  const order =
    view === "planned"
      ? `i.done ASC, i.due_date ASC, i.due_time ASC NULLS LAST, l.created_at, i.position COLLATE "C"`
      : view === "important"
        ? `i.done ASC, l.created_at, i.position COLLATE "C"`
        : `l.created_at, l.id, i.position COLLATE "C", i.created_at`;
  return query<ViewItem>(
    `SELECT ${ITEM_COLUMNS}, l.name AS list_name, l.icon AS list_icon, l.color AS list_color,
            (l.user_id <> $1 OR EXISTS (SELECT 1 FROM list_members m WHERE m.list_id = l.id)) AS list_shared
       FROM items i JOIN lists l ON l.id = i.list_id
      WHERE i.deleted_at IS NULL AND ${canAccess("l", "$1")} ${filter}
      ORDER BY ${order}, i.id`,
    [userId],
  );
}

export async function searchItems(userId: string, text: string): Promise<ViewItem[]> {
  const pattern = `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  return query<ViewItem>(
    `SELECT ${ITEM_COLUMNS}, l.name AS list_name, l.icon AS list_icon, l.color AS list_color,
            (l.user_id <> $1 OR EXISTS (SELECT 1 FROM list_members m WHERE m.list_id = l.id)) AS list_shared
       FROM items i JOIN lists l ON l.id = i.list_id
      WHERE i.deleted_at IS NULL AND ${canAccess("l", "$1")}
        AND (i.text ILIKE $2 OR i.note ILIKE $2)
      ORDER BY i.done ASC, l.created_at, i.position COLLATE "C", i.id
      LIMIT 50`,
    [userId, pattern],
  );
}

async function accessibleItem(userId: string, itemId: string, deleted: boolean): Promise<boolean> {
  const rows = await query(
    `SELECT i.id FROM items i JOIN lists l ON l.id = i.list_id
      WHERE i.id = $2 AND i.deleted_at IS ${deleted ? "NOT NULL" : "NULL"} AND ${canAccess("l", "$1")}`,
    [userId, itemId],
  );
  return rows.length > 0;
}

async function itemById(itemId: string): Promise<Item | null> {
  const [item] = await query<Item>(`SELECT ${ITEM_COLUMNS} FROM items i WHERE i.id = $1`, [itemId]);
  return item ?? null;
}

export async function addItem(
  userId: string,
  listId: string,
  text: string,
  options: { important?: boolean; due_date?: string | null; due_time?: string | null; note?: string | null } = {},
): Promise<Item | null> {
  if (!(await getList(userId, listId))) return null;

  const [last] = await query<{ position: string }>(
    `SELECT position FROM items
      WHERE list_id = $1 AND deleted_at IS NULL
      ORDER BY position COLLATE "C" DESC, created_at DESC
      LIMIT 1`,
    [listId],
  );
  const position = generateKeyBetween(last?.position ?? null, null);

  const [row] = await query<{ id: string }>(
    `INSERT INTO items (list_id, text, important, due_date, due_time, note, position)
     VALUES ($1, $2, $3, $4, CASE WHEN $4::date IS NULL THEN NULL ELSE $5::time END, $6, $7) RETURNING id`,
    [listId, text, options.important ?? false, options.due_date ?? null, options.due_time ?? null, options.note ?? null, position],
  );
  return itemById(row.id);
}

export async function updateItem(
  userId: string,
  itemId: string,
  changes: {
    text?: string;
    done?: boolean;
    important?: boolean;
    due_date?: string | null;
    due_time?: string | null;
    note?: string | null;
    position?: string;
  },
): Promise<Item | null> {
  if (!(await accessibleItem(userId, itemId, false))) return null;
  const hasDueDate = Object.prototype.hasOwnProperty.call(changes, "due_date");
  const hasNote = Object.prototype.hasOwnProperty.call(changes, "note");
  const hasDueTime = Object.prototype.hasOwnProperty.call(changes, "due_time");

  await query(
    `UPDATE items i
        SET text = COALESCE($2::text, i.text),
            done = COALESCE($3::boolean, i.done),
            important = COALESCE($4::boolean, i.important),
            due_date = CASE WHEN $5::boolean THEN $6::date ELSE i.due_date END,
            due_time = CASE
              WHEN (CASE WHEN $5::boolean THEN $6::date ELSE i.due_date END) IS NULL THEN NULL
              WHEN $10::boolean THEN $11::time
              ELSE i.due_time
            END,
            note = CASE WHEN $7::boolean THEN $8::text ELSE i.note END,
            position = COALESCE($9::text, i.position),
            completed_at = CASE
              WHEN $3::boolean IS NULL THEN i.completed_at
              WHEN $3::boolean = true AND NOT i.done THEN now()
              WHEN $3::boolean = false THEN NULL
              ELSE i.completed_at
            END,
            updated_at = now()
      WHERE i.id = $1`,
    [
      itemId,
      changes.text ?? null,
      changes.done ?? null,
      changes.important ?? null,
      hasDueDate,
      changes.due_date ?? null,
      hasNote,
      changes.note ?? null,
      changes.position ?? null,
      hasDueTime,
      changes.due_time ?? null,
    ],
  );
  return itemById(itemId);
}

export async function deleteItem(userId: string, itemId: string): Promise<boolean> {
  if (!(await accessibleItem(userId, itemId, false))) return false;
  await query("UPDATE items SET deleted_at = now(), updated_at = now() WHERE id = $1", [itemId]);
  return true;
}

export async function restoreItem(userId: string, itemId: string): Promise<Item | null> {
  if (!(await accessibleItem(userId, itemId, true))) return null;
  await query("UPDATE items SET deleted_at = NULL, updated_at = now() WHERE id = $1", [itemId]);
  return itemById(itemId);
}

/** Soft-deletes every done item in a list and returns their ids, so the screen can offer Undo. */
export async function clearDone(userId: string, listId: string): Promise<string[] | null> {
  if (!(await getList(userId, listId))) return null;
  const rows = await query<{ id: string }>(
    `UPDATE items
        SET deleted_at = now(), updated_at = now()
      WHERE list_id = $1 AND done AND deleted_at IS NULL
     RETURNING id`,
    [listId],
  );
  return rows.map((row) => row.id);
}

/* ---------- Subtasks ---------- */

async function subtaskItemAccessible(userId: string, subtaskId: string): Promise<boolean> {
  const rows = await query(
    `SELECT s.id FROM subtasks s
       JOIN items i ON i.id = s.item_id AND i.deleted_at IS NULL
       JOIN lists l ON l.id = i.list_id
      WHERE s.id = $2 AND ${canAccess("l", "$1")}`,
    [userId, subtaskId],
  );
  return rows.length > 0;
}

export async function getSubtasks(userId: string, itemId: string): Promise<Subtask[] | null> {
  if (!(await accessibleItem(userId, itemId, false))) return null;
  return query<Subtask>(
    `SELECT id, item_id, text, done, position, created_at
       FROM subtasks
      WHERE item_id = $1
      ORDER BY position COLLATE "C" ASC, created_at ASC, id ASC`,
    [itemId],
  );
}

export async function addSubtask(userId: string, itemId: string, text: string): Promise<Subtask | null> {
  if (!(await accessibleItem(userId, itemId, false))) return null;

  const [last] = await query<{ position: string }>(
    `SELECT position FROM subtasks
      WHERE item_id = $1
      ORDER BY position COLLATE "C" DESC, created_at DESC
      LIMIT 1`,
    [itemId],
  );
  const position = generateKeyBetween(last?.position ?? null, null);

  const [subtask] = await query<Subtask>(
    `INSERT INTO subtasks (item_id, text, position)
     VALUES ($1, $2, $3)
     RETURNING id, item_id, text, done, position, created_at`,
    [itemId, text, position],
  );
  return subtask ?? null;
}

export async function updateSubtask(
  userId: string,
  subtaskId: string,
  changes: { text?: string; done?: boolean; position?: string },
): Promise<Subtask | null> {
  if (!(await subtaskItemAccessible(userId, subtaskId))) return null;
  const [subtask] = await query<Subtask>(
    `UPDATE subtasks s
        SET text = COALESCE($2::text, s.text),
            done = COALESCE($3::boolean, s.done),
            position = COALESCE($4::text, s.position)
      WHERE s.id = $1
     RETURNING s.id, s.item_id, s.text, s.done, s.position, s.created_at`,
    [subtaskId, changes.text ?? null, changes.done ?? null, changes.position ?? null],
  );
  return subtask ?? null;
}

export async function deleteSubtask(userId: string, subtaskId: string): Promise<boolean> {
  if (!(await subtaskItemAccessible(userId, subtaskId))) return false;
  await query("DELETE FROM subtasks WHERE id = $1", [subtaskId]);
  return true;
}
