import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { searchItems } from "@/lib/store";
import { cleanText } from "@/lib/validate";
import ViewBoard from "../components/ViewBoard";

export const metadata = { title: "Search" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q: raw } = await searchParams;
  const q = cleanText(raw).slice(0, 100);
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/lists/search?q=${q}`)}`);
  if (q.length < 2) redirect("/lists/views/all");
  const items = await searchItems(user.id, q);
  return <ViewBoard key={q} kind="search" query={q} items={JSON.parse(JSON.stringify(items))} />;
}
