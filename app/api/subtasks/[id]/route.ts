import { error, json, readBody, withUser } from "@/lib/http";
import { deleteSubtask, updateSubtask } from "@/lib/store";
import { cleanText, isPositionKey, isUuid, subtaskError } from "@/lib/validate";

type Context = { params: Promise<{ id: string }> };
const NOT_FOUND = "Subtask not found.";

export const PATCH = withUser<Context>(async (request, user, { params }) => {
  const { id } = await params;
  if (!isUuid(id)) return error(NOT_FOUND, 404);

  const body = await readBody(request);
  if (!body || typeof body !== "object") return error("Invalid request body.", 400);

  const changes: Parameters<typeof updateSubtask>[2] = {};

  if (Object.prototype.hasOwnProperty.call(body, "text")) {
    const text = cleanText(body.text);
    const problem = subtaskError(text);
    if (problem) return error(problem, 400);
    changes.text = text;
  }

  if (Object.prototype.hasOwnProperty.call(body, "done")) {
    if (typeof body.done !== "boolean") return error("done must be a boolean.", 400);
    changes.done = body.done;
  }

  if (Object.prototype.hasOwnProperty.call(body, "position")) {
    if (!isPositionKey(body.position)) return error("Invalid position key.", 400);
    changes.position = body.position;
  }

  const subtask = await updateSubtask(user.id, id, changes);
  return subtask ? json({ subtask }) : error(NOT_FOUND, 404);
});

export const DELETE = withUser<Context>(async (_request, user, { params }) => {
  const { id } = await params;
  if (!isUuid(id)) return error(NOT_FOUND, 404);
  const deleted = await deleteSubtask(user.id, id);
  return deleted ? json({ deleted: true }) : error(NOT_FOUND, 404);
});
