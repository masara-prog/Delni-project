/**
 * Registration order of every record: the first one registered is 1, the next 2, and so on.
 * Records without a date (saved before dates were kept) are counted as the oldest, in the order they are listed.
 * The number belongs to the record, so it stays the same when the table is searched, filtered or sorted.
 */
export function registrationRank<T>(
  items: T[],
  dateOf: (item: T) => string | null | undefined,
  idOf: (item: T) => string,
  /** Order of records with the same date (or both undated), oldest first; list order when left out */
  tie?: (a: T, b: T) => number,
): Map<string, number> {
  const withIndex = items.map((item, index) => ({ item, id: idOf(item), date: String(dateOf(item) || ""), index }));
  withIndex.sort((a, b) => {
    if (!a.date !== !b.date) return a.date ? 1 : -1; // undated first (oldest)
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    return (tie ? tie(a.item, b.item) : 0) || a.index - b.index;
  });
  const ranks = new Map<string, number>();
  withIndex.forEach((x, i) => ranks.set(x.id, i + 1));
  return ranks;
}

/** The list in the order the records were added: #1 on top, the newest last (the platform's order for every list) */
export function inAddedOrder<T>(items: T[], ranks: Map<string, number>, idOf: (item: T) => string): T[] {
  return [...items].sort((a, b) => (ranks.get(idOf(a)) ?? 0) - (ranks.get(idOf(b)) ?? 0));
}

/** The list in registration order, newest on top: its "#" numbers then run down neatly to 1 at the bottom */
export function newestFirst<T>(items: T[], ranks: Map<string, number>, idOf: (item: T) => string): T[] {
  return [...items].sort((a, b) => (ranks.get(idOf(b)) ?? 0) - (ranks.get(idOf(a)) ?? 0));
}

/**
 * Creation time hidden in a record id, for tables without a date column:
 * "DT-261101000658-1420" (yymmddhhmmss) -> "2026-11-01 00:06:58"; a 13-digit epoch in milliseconds -> its ISO time.
 */
export function dateFromId(id: unknown): string {
  const text = String(id ?? "");
  const stamp = text.match(/(?:^|\D)(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(?:\D|$)/);
  if (stamp) return `20${stamp[1]}-${stamp[2]}-${stamp[3]} ${stamp[4]}:${stamp[5]}:${stamp[6]}`;
  const epoch = text.match(/(?:^|\D)(1\d{12})(?:\D|$)/);
  if (epoch) return new Date(Number(epoch[1])).toISOString().replace("T", " ").slice(0, 19);
  return "";
}
