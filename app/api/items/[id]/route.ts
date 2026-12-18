import { error, json, readBody, withUser } from "@/lib/http";
import { deleteItem, updateItem } from "@/lib/store";
import { cleanText, isUuid, itemError } from "@/lib/validate";

type Context = { params: Promise<{ id: string }> };
const NOT_FOUND = "Item not found.";

export const PATCH = withUser<Context>(async (request, user, { params }) => {
  const { id } = await params;
  if (!isUuid(id)) return error(NOT_FOUND, 404);
  const body = await readBody(request);
  if (!body) return error("Nothing to change.", 400);

  const changes: { text?: string; done?: boolean } = {};
  if ("text" in body) {
    const text = cleanText(body.text);
    const problem = itemError(text);
    if (problem) return error(problem, 400);
    changes.text = text;
  }
  if ("done" in body) {
    if (typeof body.done !== "boolean") return error("Done must be true or false.", 400);
    changes.done = body.done;
  }
  if (changes.text === undefined && changes.done === undefined) return error("Nothing to change.", 400);

  const item = await updateItem(user.id, id, changes);
  return item ? json({ item }) : error(NOT_FOUND, 404);
});

export const DELETE = withUser<Context>(async (_request, user, { params }) => {
  const { id } = await params;
  if (!isUuid(id) || !(await deleteItem(user.id, id))) return error(NOT_FOUND, 404);
  return json({ ok: true });
});
