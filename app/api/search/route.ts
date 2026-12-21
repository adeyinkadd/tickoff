import { error, json, withUser } from "@/lib/http";
import { searchItems } from "@/lib/store";
import { cleanText } from "@/lib/validate";

export const GET = withUser(async (request, user) => {
  const q = cleanText(new URL(request.url).searchParams.get("q")).slice(0, 100);
  if (q.length < 2) return error("Type at least 2 characters to search.", 400);
  return json({ items: await searchItems(user.id, q) });
});
