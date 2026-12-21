import { error, json, readBody, withUser } from "@/lib/http";
import { addItem, clearDone, getItems } from "@/lib/store";
import { cleanNote, cleanText, isClockTime, isIsoDate, isUuid, itemError, noteError } from "@/lib/validate";

type Context = { params: Promise<{ id: string }> };
const NOT_FOUND = "List not found.";

export const GET = withUser<Context>(async (_request, user, { params }) => {
  const { id } = await params;
  const items = isUuid(id) ? await getItems(user.id, id) : null;
  return items ? json({ items }) : error(NOT_FOUND, 404);
});

export const POST = withUser<Context>(async (request, user, { params }) => {
  const { id } = await params;
  if (!isUuid(id)) return error(NOT_FOUND, 404);

  const body = await readBody(request);
  const text = cleanText(body?.text);
  const problem = itemError(text);
  if (problem) return error(problem, 400);

  const important = body?.important === true;
  const rawDueDate = body?.due_date;
  if (rawDueDate !== undefined && rawDueDate !== null && !isIsoDate(rawDueDate)) {
    return error("Use YYYY-MM-DD for due_date.", 400);
  }
  const rawDueTime = body?.due_time;
  if (rawDueTime !== undefined && rawDueTime !== null && !isClockTime(rawDueTime)) {
    return error("Use HH:MM for due_time.", 400);
  }

  const note = body?.note === undefined ? null : cleanNote(body.note);
  const noteProblem = noteError(note);
  if (noteProblem) return error(noteProblem, 400);

  const item = await addItem(user.id, id, text, {
    important,
    due_date: (rawDueDate as string | null | undefined) ?? null,
    due_time: (rawDueTime as string | null | undefined) ?? null,
    note,
  });
  return item ? json({ item }, 201) : error(NOT_FOUND, 404);
});

export const DELETE = withUser<Context>(async (request, user, { params }) => {
  const { id } = await params;
  if (!isUuid(id) || new URL(request.url).searchParams.get("done") !== "true") {
    return error(NOT_FOUND, 404);
  }
  const ids = await clearDone(user.id, id);
  return ids === null ? error(NOT_FOUND, 404) : json({ removed: ids.length, ids });
});
