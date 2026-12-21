import { useMemo, useState, type ReactNode } from "react";

/**
 * Classification chips for admin lists: one row per group (type, city, status, ...), each value with its count.
 * Pressing a chip keeps only the items with that value; pressing it again (or «الكل») clears the group.
 * Groups combine: «منتجع» + «طرابلس» shows the resorts in Tripoli. A group with fewer than two values is not shown.
 */
export type ChipGroup<T> = {
  key: string;
  label: string;
  /** The item's value(s) in this group; an empty string means "not set" and is not offered as a chip */
  of: (item: T) => string | string[] | null | undefined;
  /** Order of the chips: by count (default) or alphabetical */
  order?: "count" | "alpha";
  /** Optional fixed display order of known values (others follow by count) */
  known?: string[];
};

function valuesOf<T>(group: ChipGroup<T>, item: T): string[] {
  const v = group.of(item);
  const list = Array.isArray(v) ? v : [v];
  return list.map((x) => String(x ?? "").trim()).filter(Boolean);
}

export function ChipFiltered<T>({
  items,
  groups,
  children,
}: {
  items: T[];
  groups: ChipGroup<T>[];
  children: (filtered: T[]) => ReactNode;
}) {
  const [picked, setPicked] = useState<Record<string, string>>({});

  // Each group's chips count the items that pass the other groups, so the numbers always match what pressing shows
  const filtered = useMemo(
    () => items.filter((item) => groups.every((g) => !picked[g.key] || valuesOf(g, item).includes(picked[g.key]))),
    [items, groups, picked],
  );

  const rows = groups
    .map((g) => {
      const base = items.filter((item) => groups.every((o) => o.key === g.key || !picked[o.key] || valuesOf(o, item).includes(picked[o.key])));
      const counts = new Map<string, number>();
      for (const item of base) for (const v of new Set(valuesOf(g, item))) counts.set(v, (counts.get(v) ?? 0) + 1);
      // a value picked earlier stays visible even if the other groups leave it with 0
      if (picked[g.key] && !counts.has(picked[g.key])) counts.set(picked[g.key], 0);
      const known = g.known ?? [];
      const chips = [...counts.entries()].sort((a, b) => {
        const ka = known.indexOf(a[0]);
        const kb = known.indexOf(b[0]);
        if (ka !== -1 || kb !== -1) return (ka === -1 ? 99 : ka) - (kb === -1 ? 99 : kb);
        return g.order === "alpha" ? a[0].localeCompare(b[0], "ar") : b[1] - a[1] || a[0].localeCompare(b[0], "ar");
      });
      const allValues = new Set(items.flatMap((item) => valuesOf(g, item)));
      return { g, chips, total: base.length, show: allValues.size >= 2 };
    })
    .filter((r) => r.show);

  const active = Object.values(picked).filter(Boolean).length;
  const toggle = (key: string, value: string) => setPicked((p) => ({ ...p, [key]: p[key] === value ? "" : value }));

  return (
    <>
      {rows.length > 0 && (
        <div className="mb-4 p-3 rounded-2xl bg-slate-50/70 border border-slate-100 space-y-2" role="group" aria-label="تصنيف القائمة">
          {rows.map(({ g, chips, total }) => (
            <div key={g.key} className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-black text-slate-500 min-w-[64px]">{g.label}:</span>
              <button
                type="button"
                onClick={() => setPicked((p) => ({ ...p, [g.key]: "" }))}
                aria-pressed={!picked[g.key]}
                className={`px-2.5 py-1 rounded-full text-[11px] font-black border transition cursor-pointer ${!picked[g.key] ? "bg-[#00736F] text-white border-[#00736F]" : "bg-white text-slate-600 border-slate-200 hover:border-[#00736F]/40"}`}
              >
                الكل <span className="opacity-75">({total})</span>
              </button>
              {chips.map(([value, count]) => {
                const on = picked[g.key] === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => toggle(g.key, value)}
                    aria-pressed={on}
                    disabled={count === 0 && !on}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-black border transition ${on ? "bg-[#00736F] text-white border-[#00736F] shadow-sm" : count === 0 ? "bg-white text-slate-300 border-slate-100 cursor-default" : "bg-white text-slate-700 border-slate-200 hover:border-[#00736F]/50 hover:text-[#00736F] cursor-pointer"}`}
                  >
                    {value} <span className={on ? "opacity-80" : "text-slate-400"}>({count})</span>
                  </button>
                );
              })}
            </div>
          ))}
          {active > 0 && (
            <div className="flex items-center justify-between pt-1 border-t border-slate-200/70 text-[11px] font-bold">
              <span className="text-slate-500">يظهر {filtered.length} من {items.length}</span>
              <button type="button" onClick={() => setPicked({})} className="text-[#00736F] hover:underline cursor-pointer">مسح التصنيف</button>
            </div>
          )}
        </div>
      )}
      {children(filtered)}
    </>
  );
}
