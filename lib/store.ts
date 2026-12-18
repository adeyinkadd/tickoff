import "server-only";
import { query } from "./db";

export type List = { id: string; name: string; open_count: number; item_count: number; created_at: string };
export type Item = { id: string; list_id: string; text: string; done: boolean; created_at: string };

const LIST_COLUMNS = `l.id, l.name, l.created_at,
  (count(i.id) FILTER (WHERE NOT i.done))::int AS open_count,
  count(i.id)::int AS item_count`;

export function getLists(userId: string): Promise<List[]> {
  return query<List>(
    `SELECT ${LIST_COLUMNS}
       FROM lists l LEFT JOIN items i ON i.list_id = l.id
      WHERE l.user_id = $1
      GROUP BY l.id
      ORDER BY l.created_at, l.id`,
    [userId],
  );
}

export async function getList(userId: string, listId: string): Promise<List | null> {
  const [list] = await query<List>(
    `SELECT ${LIST_COLUMNS}
       FROM lists l LEFT JOIN items i ON i.list_id = l.id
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
    `SELECT id, list_id, text, done, created_at FROM items
      WHERE list_id = $1
      ORDER BY created_at, id`,
    [listId],
  );
}

export async function addItem(userId: string, listId: string, text: string): Promise<Item | null> {
  const [item] = await query<Item>(
    `INSERT INTO items (list_id, text)
     SELECT l.id, $3 FROM lists l WHERE l.id = $1 AND l.user_id = $2
     RETURNING id, list_id, text, done, created_at`,
    [listId, userId, text],
  );
  return item ?? null;
}

export async function updateItem(
  userId: string,
  itemId: string,
  changes: { text?: string; done?: boolean },
): Promise<Item | null> {
  const [item] = await query<Item>(
    `UPDATE items i
        SET text = COALESCE($3::text, i.text),
            done = COALESCE($4::boolean, i.done),
            updated_at = now()
       FROM lists l
      WHERE i.id = $1 AND i.list_id = l.id AND l.user_id = $2
     RETURNING i.id, i.list_id, i.text, i.done, i.created_at`,
    [itemId, userId, changes.text ?? null, changes.done ?? null],
  );
  return item ?? null;
}

export async function deleteItem(userId: string, itemId: string): Promise<boolean> {
  const rows = await query(
    `DELETE FROM items i USING lists l
      WHERE i.id = $1 AND i.list_id = l.id AND l.user_id = $2
     RETURNING i.id`,
    [itemId, userId],
  );
  return rows.length > 0;
}

export async function clearDone(userId: string, listId: string): Promise<number | null> {
  if (!(await getList(userId, listId))) return null;
  const rows = await query("DELETE FROM items WHERE list_id = $1 AND done RETURNING id", [listId]);
  return rows.length;
}
