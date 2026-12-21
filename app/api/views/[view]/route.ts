import { error, json, withUser } from "@/lib/http";
import { getView, type View } from "@/lib/store";

type Context = { params: Promise<{ view: string }> };
const VIEWS: View[] = ["all", "important", "planned"];

export const GET = withUser<Context>(async (_request, user, { params }) => {
  const { view } = await params;
  if (!VIEWS.includes(view as View)) return error("View not found.", 404);
  return json({ items: await getView(user.id, view as View) });
});
