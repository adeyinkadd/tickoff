import { error, json, readBody, withUser } from "@/lib/http";
import { createList, getLists } from "@/lib/store";
import { cleanText, nameError } from "@/lib/validate";

export const GET = withUser(async (_request, user) => json({ lists: await getLists(user.id) }));

export const POST = withUser(async (request, user) => {
  const body = await readBody(request);
  const name = cleanText(body?.name);
  const problem = nameError(name);
  if (problem) return error(problem, 400);
  return json({ list: await createList(user.id, name) }, 201);
});
