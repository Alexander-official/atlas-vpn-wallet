export type Ordered = { id: string };

/**
 * Move one row one step up (-1) or down (+1) in the list.
 * Returns the list unchanged when the row is already at the edge.
 */
export function reorderBanners<T extends Ordered>(list: T[], id: string, dir: -1 | 1): T[] {
  const i = list.findIndex((x) => x.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j] as T, next[i] as T];
  return next;
}

/** Position numbers written back to the database: 10, 20, 30 … so a new row can be inserted between two. */
export function sortValues<T extends Ordered>(list: T[]): Record<string, number> {
  return Object.fromEntries(list.map((x, i) => [x.id, (i + 1) * 10]));
}
