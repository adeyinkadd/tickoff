import { error, json, withUser } from "@/lib/http";
import { removeMember } from "@/lib/store";
import { isUuid } from "@/lib/validate";

type Context = { params: Promise<{ id: string; userId: string }> };
const NOT_FOUND = "Member not found.";

export const DELETE = withUser<Context>(async (_request, user, { params }) => {
  const { id, userId: rawUserId } = await params;
  // "me" lets a member leave without knowing their own id.
  const userId = rawUserId === "me" ? user.id : rawUserId;
  if (!isUuid(id) || !isUuid(userId)) return error(NOT_FOUND, 404);
  const result = await removeMember(user.id, id, userId);
  if (result === "forbidden") return error("Only the list's owner can remove other people.", 403);
  return result === "removed" ? json({ ok: true }) : error(NOT_FOUND, 404);
});
