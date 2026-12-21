import { error, json, readBody, withUser } from "@/lib/http";
import { createList, getLists } from "@/lib/store";
import { cleanText, iconError, isListColor, nameError } from "@/lib/validate";

export const GET = withUser(async (_request, user) => json({ lists: await getLists(user.id) }));

export const POST = withUser(async (request, user) => {
  const body = await readBody(request);
  const name = cleanText(body?.name);
  const problem = nameError(name);
  if (problem) return error(problem, 400);
  const icon = body?.icon === undefined || body?.icon === null ? null : body.icon;
  if (icon !== null) {
    const iconProblem = iconError(icon);
    if (iconProblem) return error(iconProblem, 400);
  }
  if (body?.color !== undefined && !isListColor(body.color)) return error("Pick one of the eight list colours.", 400);
  return json(
    { list: await createList(user.id, name, { icon: icon === null ? null : String(icon).trim(), color: body?.color }) },
    201,
  );
});
