import type { Item, List, Subtask } from "@/lib/store";

export type BoardItem = Item & { list_name?: string };
export type { Item, List, Subtask };
