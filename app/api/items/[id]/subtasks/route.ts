import { error, json, readBody, withUser } from "@/lib/http";
import { addSubtask, getSubtasks } from "@/lib/store";
import { cleanText, isUuid, subtaskError } from "@/lib/validate";

type Context = { params: Promise<{ id: string }> };
const NOT_FOUND = "Item not found.";

export const GET = withUser<Context>(async (_request, user, { params }) => {
  const { id } = await params;
  const subtasks = isUuid(id) ? await getSubtasks(user.id, id) : null;
  return subtasks ? json({ subtasks }) : error(NOT_FOUND, 404);
});

export const POST = withUser<Context>(async (request, user, { params }) => {
  const { id } = await params;
  if (!isUuid(id)) return error(NOT_FOUND, 404);

  const body = await readBody(request);
  const text = cleanText(body?.text);
  const problem = subtaskError(text);
  if (problem) return error(problem, 400);

  const subtask = await addSubtask(user.id, id, text);
  return subtask ? json({ subtask }, 201) : error(NOT_FOUND, 404);
});
