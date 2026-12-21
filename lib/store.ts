import "server-only";
import { generateKeyBetween } from "fractional-indexing";
import { query } from "./db";

export type List = {
  id: string;
  name: string;
  open_count: number;
  item_count: number;
  created_at: string;
};

export type Item = {
  id: string;
  list_id: string;
  text: string;
  done: boolean;
  important: boolean;
  due_date: string | null;
  note: string | null;
  position: string;
  completed_at: string | null;
  deleted_at: string | null;
  subtask_count: number;
  created_at: string;
};

export type Subtask = {
  id: string;
  item_id: string;
  text: string;
  done: boolean;
  position: string;
  created_at: string;
};

const LIST_COLUMNS = `l.id, l.name, l.created_at,
  (count(i.id) FILTER (WHERE NOT i.done))::int AS open_count,
  count(i.id)::int AS item_count`;

const ITEM_COLUMNS = `i.id, i.list_id, i.text, i.done, i.important, i.due_date::text AS due_date, i.note,
  i.position, i.completed_at, i.deleted_at, i.created_at,
  (SELECT count(*)::int FROM subtasks s WHERE s.item_id = i.id) AS subtask_count`;

export function getLists(userId: string): Promise<List[]> {
  return query<List>(
    `SELECT ${LIST_COLUMNS}
       FROM lists l
       LEFT JOIN items i ON i.list_id = l.id AND i.deleted_at IS NULL
      WHERE l.user_id = $1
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
      WHERE l.id = $1 AND l.user_id = $2
      GROUP BY l.id`,
    [listId, userId],
  );
  return list ?? null;
}

export async function createList(userId: string, name: string): Promise<List> {
  const [list] = await query<List>(
    `INSERT INTO lists (user_id, name) VALUES ($1, $2)
     RETURNING id, name, created_at, 0 AS open_count, 0 AS item_count`,
    [userId, name],
  );
  return list;
}

export async function renameList(userId: string, listId: string, name: string): Promise<boolean> {
  const rows = await query("UPDATE lists SET name = $3 WHERE id = $1 AND user_id = $2 RETURNING id", [
    listId,
    userId,
    name,
  ]);
  return rows.length > 0;
}

export async function deleteList(userId: string, listId: string): Promise<boolean> {
  const rows = await query("DELETE FROM lists WHERE id = $1 AND user_id = $2 RETURNING id", [listId, userId]);
  return rows.length > 0;
}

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

export async function addItem(
  userId: string,
  listId: string,
  text: string,
  options: { important?: boolean; due_date?: string | null; note?: string | null } = {},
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

  const [item] = await query<Item>(
    `INSERT INTO items (list_id, text, important, due_date, note, position)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, list_id, text, done, important, due_date::text AS due_date, note, position,
               completed_at, deleted_at, created_at, 0 AS subtask_count`,
    [
      listId,
      text,
      options.important ?? false,
      options.due_date ?? null,
      options.note ?? null,
      position,
    ],
  );
  return item ?? null;
}

export async function updateItem(
  userId: string,
  itemId: string,
  changes: {
    text?: string;
    done?: boolean;
    important?: boolean;
    due_date?: string | null;
    note?: string | null;
    position?: string;
  },
): Promise<Item | null> {
  const hasDueDate = Object.prototype.hasOwnProperty.call(changes, "due_date");
  const hasNote = Object.prototype.hasOwnProperty.call(changes, "note");

  const [item] = await query<Item>(
    `UPDATE items i
        SET text = COALESCE($3::text, i.text),
            done = COALESCE($4::boolean, i.done),
            important = COALESCE($5::boolean, i.important),
            due_date = CASE WHEN $6::boolean THEN $7::date ELSE i.due_date END,
            note = CASE WHEN $8::boolean THEN $9::text ELSE i.note END,
            position = COALESCE($10::text, i.position),
            completed_at = CASE
              WHEN $4::boolean IS NULL THEN i.completed_at
              WHEN $4::boolean = true AND NOT i.done THEN now()
              WHEN $4::boolean = false THEN NULL
              ELSE i.completed_at
            END,
            updated_at = now()
       FROM lists l
      WHERE i.id = $1 AND i.list_id = l.id AND l.user_id = $2 AND i.deleted_at IS NULL
     RETURNING i.id, i.list_id, i.text, i.done, i.important, i.due_date::text AS due_date, i.note,
               i.position, i.completed_at, i.deleted_at, i.created_at,
               (SELECT count(*)::int FROM subtasks s WHERE s.item_id = i.id) AS subtask_count`,
    [
      itemId,
      userId,
      changes.text ?? null,
      changes.done ?? null,
      changes.important ?? null,
      hasDueDate,
      changes.due_date ?? null,
      hasNote,
      changes.note ?? null,
      changes.position ?? null,
    ],
  );
  return item ?? null;
}

export async function deleteItem(userId: string, itemId: string): Promise<boolean> {
  const rows = await query(
    `UPDATE items i
        SET deleted_at = now(), updated_at = now()
       FROM lists l
      WHERE i.id = $1 AND i.list_id = l.id AND l.user_id = $2 AND i.deleted_at IS NULL
     RETURNING i.id`,
    [itemId, userId],
  );
  return rows.length > 0;
}

export async function restoreItem(userId: string, itemId: string): Promise<Item | null> {
  const [item] = await query<Item>(
    `UPDATE items i
        SET deleted_at = NULL, updated_at = now()
       FROM lists l
      WHERE i.id = $1 AND i.list_id = l.id AND l.user_id = $2 AND i.deleted_at IS NOT NULL
     RETURNING i.id, i.list_id, i.text, i.done, i.important, i.due_date::text AS due_date, i.note,
               i.position, i.completed_at, i.deleted_at, i.created_at,
               (SELECT count(*)::int FROM subtasks s WHERE s.item_id = i.id) AS subtask_count`,
    [itemId, userId],
  );
  return item ?? null;
}

export async function clearDone(userId: string, listId: string): Promise<number | null> {
  if (!(await getList(userId, listId))) return null;
  const rows = await query(
    `UPDATE items
        SET deleted_at = now(), updated_at = now()
      WHERE list_id = $1 AND done AND deleted_at IS NULL
     RETURNING id`,
    [listId],
  );
  return rows.length;
}

export async function getSubtasks(userId: string, itemId: string): Promise<Subtask[] | null> {
  const [owner] = await query<{ id: string }>(
    `SELECT i.id FROM items i
       JOIN lists l ON l.id = i.list_id
      WHERE i.id = $1 AND l.user_id = $2 AND i.deleted_at IS NULL`,
    [itemId, userId],
  );
  if (!owner) return null;

  return query<Subtask>(
    `SELECT id, item_id, text, done, position, created_at
       FROM subtasks
      WHERE item_id = $1
      ORDER BY position COLLATE "C" ASC, created_at ASC, id ASC`,
    [itemId],
  );
}

export async function addSubtask(userId: string, itemId: string, text: string): Promise<Subtask | null> {
  const [owner] = await query<{ id: string }>(
    `SELECT i.id FROM items i
       JOIN lists l ON l.id = i.list_id
      WHERE i.id = $1 AND l.user_id = $2 AND i.deleted_at IS NULL`,
    [itemId, userId],
  );
  if (!owner) return null;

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
  const [subtask] = await query<Subtask>(
    `UPDATE subtasks s
        SET text = COALESCE($3::text, s.text),
            done = COALESCE($4::boolean, s.done),
            position = COALESCE($5::text, s.position)
       FROM items i
       JOIN lists l ON l.id = i.list_id
      WHERE s.id = $1 AND s.item_id = i.id AND l.user_id = $2 AND i.deleted_at IS NULL
     RETURNING s.id, s.item_id, s.text, s.done, s.position, s.created_at`,
    [subtaskId, userId, changes.text ?? null, changes.done ?? null, changes.position ?? null],
  );
  return subtask ?? null;
}

export async function deleteSubtask(userId: string, subtaskId: string): Promise<boolean> {
  const rows = await query(
    `DELETE FROM subtasks s
       USING items i, lists l
      WHERE s.id = $1 AND s.item_id = i.id AND i.list_id = l.id AND l.user_id = $2 AND i.deleted_at IS NULL
     RETURNING s.id`,
    [subtaskId, userId],
  );
  return rows.length > 0;
}
