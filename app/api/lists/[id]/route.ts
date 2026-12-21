import { error, json, readBody, withUser } from "@/lib/http";
import { deleteList, getList, updateList, type ListChanges } from "@/lib/store";
import { cleanText, iconError, isListColor, isUuid, nameError } from "@/lib/validate";

type Context = { params: Promise<{ id: string }> };
const NOT_FOUND = "List not found.";

export const GET = withUser<Context>(async (_request, user, { params }) => {
  const { id } = await params;
  const list = isUuid(id) ? await getList(user.id, id) : null;
  return list ? json({ list }) : error(NOT_FOUND, 404);
});

export const PATCH = withUser<Context>(async (request, user, { params }) => {
  const { id } = await params;
  if (!isUuid(id)) return error(NOT_FOUND, 404);
  const body = await readBody(request);
  const changes: ListChanges = {};
  if (body?.name !== undefined) {
    const name = cleanText(body.name);
    const problem = nameError(name);
    if (problem) return error(problem, 400);
    changes.name = name;
  }
  if (body?.icon !== undefined) {
    const problem = iconError(body.icon);
    if (problem) return error(problem, 400);
    changes.icon = body.icon === null ? null : String(body.icon).trim();
  }
  if (body?.color !== undefined) {
    if (!isListColor(body.color)) return error("Pick one of the eight list colours.", 400);
    changes.color = body.color;
  }
  if (Object.keys(changes).length === 0) return error("Send a name, icon or colour to change.", 400);
  if (!(await updateList(user.id, id, changes))) return error(NOT_FOUND, 404);
  return json({ list: await getList(user.id, id) });
});

export const DELETE = withUser<Context>(async (_request, user, { params }) => {
  const { id } = await params;
  if (!isUuid(id)) return error(NOT_FOUND, 404);
  const result = await deleteList(user.id, id);
  if (result === "missing") return error(NOT_FOUND, 404);
  if (result === "forbidden") return error("Only the list's owner can delete it. You can leave it instead.", 403);
  return json({ ok: true });
});
