import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getItems, getList } from "@/lib/store";
import { isUuid } from "@/lib/validate";
import ListView from "./ListView";

export const metadata = { title: "List · Tickoff" };

export default async function ListPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/lists/${encodeURIComponent(id)}`);
  if (!isUuid(id)) notFound();
  const list = await getList(user.id, id);
  if (!list) notFound();
  const items = (await getItems(user.id, id)) ?? [];
  return <ListView list={JSON.parse(JSON.stringify(list))} initialItems={JSON.parse(JSON.stringify(items))} />;
}
