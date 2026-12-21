import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getView, type View } from "@/lib/store";
import ViewBoard from "../../components/ViewBoard";

const TITLES: Record<View, string> = { all: "All tasks", important: "Important", planned: "Planned" };

export async function generateMetadata({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;
  return { title: TITLES[view as View] ?? "Tickoff" };
}

export default async function ViewPage({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/lists/views/${encodeURIComponent(view)}`);
  if (!(view in TITLES)) notFound();
  const items = await getView(user.id, view as View);
  return <ViewBoard key={view} kind={view as View} items={JSON.parse(JSON.stringify(items))} />;
}
