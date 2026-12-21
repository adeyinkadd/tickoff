import { error, json, readBody, withUser } from "@/lib/http";
import { addMember, getMembers } from "@/lib/store";
import { isUuid, normaliseEmail } from "@/lib/validate";

type Context = { params: Promise<{ id: string }> };
const NOT_FOUND = "List not found.";

export const GET = withUser<Context>(async (_request, user, { params }) => {
  const { id } = await params;
  const members = isUuid(id) ? await getMembers(user.id, id) : null;
  return members ? json({ members }) : error(NOT_FOUND, 404);
});

export const POST = withUser<Context>(async (request, user, { params }) => {
  const { id } = await params;
  if (!isUuid(id)) return error(NOT_FOUND, 404);
  const body = await readBody(request);
  const email = normaliseEmail(body?.email);
  if (!email) return error("Enter the email of the person to share with.", 400);

  const result = await addMember(user.id, id, email);
  if (result.ok) return json({ member: result.member }, 201);
  switch (result.reason) {
    case "missing":
      return error(NOT_FOUND, 404);
    case "forbidden":
      return error("Only the list's owner can share it.", 403);
    case "no_account":
      return error("No Tickoff account uses that email. Ask them to sign up first.", 404);
    case "self":
      return error("You already own this list.", 400);
    case "already":
      return error("This list is already shared with them.", 409);
  }
});
