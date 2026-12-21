import { error, json, readBody, withUser } from "@/lib/http";
import { deleteItem, updateItem } from "@/lib/store";
import { cleanNote, cleanText, isClockTime, isIsoDate, isPositionKey, isUuid, itemError, noteError } from "@/lib/validate";

type Context = { params: Promise<{ id: string }> };
const NOT_FOUND = "Item not found.";

export const PATCH = withUser<Context>(async (request, user, { params }) => {
  const { id } = await params;
  if (!isUuid(id)) return error(NOT_FOUND, 404);

  const body = await readBody(request);
  if (!body || typeof body !== "object") return error("Invalid request body.", 400);

  const changes: Parameters<typeof updateItem>[2] = {};

  if (Object.prototype.hasOwnProperty.call(body, "text")) {
    const text = cleanText(body.text);
    const problem = itemError(text);
    if (problem) return error(problem, 400);
    changes.text = text;
  }

  if (Object.prototype.hasOwnProperty.call(body, "done")) {
    if (typeof body.done !== "boolean") return error("done must be a boolean.", 400);
    changes.done = body.done;
  }

  if (Object.prototype.hasOwnProperty.call(body, "important")) {
    if (typeof body.important !== "boolean") return error("important must be a boolean.", 400);
    changes.important = body.important;
  }

  if (Object.prototype.hasOwnProperty.call(body, "due_date")) {
    if (body.due_date !== null && !isIsoDate(body.due_date)) {
      return error("Use YYYY-MM-DD or null for due_date.", 400);
    }
    changes.due_date = body.due_date;
  }

  if (Object.prototype.hasOwnProperty.call(body, "due_time")) {
    if (body.due_time !== null && !isClockTime(body.due_time)) {
      return error("Use HH:MM or null for due_time.", 400);
    }
    changes.due_time = body.due_time;
  }

  if (Object.prototype.hasOwnProperty.call(body, "note")) {
    const note = body.note === null ? null : cleanNote(body.note);
    const problem = noteError(note);
    if (problem) return error(problem, 400);
    changes.note = note;
  }

  if (Object.prototype.hasOwnProperty.call(body, "position")) {
    if (!isPositionKey(body.position)) return error("Invalid position key.", 400);
    changes.position = body.position;
  }

  const item = await updateItem(user.id, id, changes);
  return item ? json({ item }) : error(NOT_FOUND, 404);
});

export const DELETE = withUser<Context>(async (_request, user, { params }) => {
  const { id } = await params;
  if (!isUuid(id)) return error(NOT_FOUND, 404);
  const deleted = await deleteItem(user.id, id);
  return deleted ? json({ deleted: true }) : error(NOT_FOUND, 404);
});
