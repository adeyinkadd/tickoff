import { ListTodo, Users } from "lucide-react";
import { colorClass } from "@/lib/listStyle";

/** A list's emoji on a tile in its colour, or a plain list glyph when it has no emoji. */
export default function ListBadge({
  icon,
  color,
  shared,
  size = "md",
}: {
  icon: string | null;
  color: string;
  shared?: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const glyph = size === "lg" ? 22 : size === "md" ? 16 : 14;
  return (
    <span className={`list-badge ${size} ${colorClass(color)}`} aria-hidden="true">
      {icon ? <span className="list-badge-emoji">{icon}</span> : shared ? <Users size={glyph} /> : <ListTodo size={glyph} />}
    </span>
  );
}
