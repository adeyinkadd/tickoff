import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getLists } from "@/lib/store";
import ListsView from "./ListsView";

export const metadata = { title: "My lists · Tickoff" };

export default async function ListsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/lists");
  const lists = await getLists(user.id);
  return <ListsView initialLists={JSON.parse(JSON.stringify(lists))} />;
}
