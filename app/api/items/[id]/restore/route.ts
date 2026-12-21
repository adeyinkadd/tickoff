import { error, json, withUser } from "@/lib/http";
import { restoreItem } from "@/lib/store";
import { isUuid } from "@/lib/validate";

type Context = { params: Promise<{ id: string }> };

export const POST = withUser<Context>(async (_request, user, { params }) => {
  const { id } = await params;
  if (!isUuid(id)) return error("Item not found.", 404);
  const item = await restoreItem(user.id, id);
  return item ? json({ item }) : error("Item not found.", 404);
});
