import type { Item, List, Subtask } from "@/lib/store";

export type BoardItem = Item & { list_name?: string; list_icon?: string | null; list_color?: string };
export type { Item, List, Subtask };
