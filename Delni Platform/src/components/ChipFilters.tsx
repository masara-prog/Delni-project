import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  Activity,
  BadgePercent,
  Building2,
  CalendarClock,
  Check,
  ChevronDown,
  Eye,
  FileSignature,
  GitBranch,
  Layers,
  MapPin,
  RotateCcw,
  SlidersHorizontal,
  Star,
  Ticket,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";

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
  const pick = (key: string, value: string) => setPicked((p) => ({ ...p, [key]: value }));

  return (
    <>
      {rows.length > 0 && (
        <div className="mb-4 rounded-2xl bg-white ring-1 ring-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]" role="group" aria-label="تصنيف القائمة">
          <div className="flex flex-wrap items-center gap-2 p-2.5">
            <span className="inline-flex items-center gap-1.5 h-9 ps-1 pe-2 text-[11.5px] font-black text-slate-500">
              <span className="w-7 h-7 rounded-lg bg-[#00736F]/10 text-[#00736F] grid place-items-center"><SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" /></span>
              تصنيف
            </span>
            {rows.map(({ g, chips, total }) => (
              <FilterMenu key={g.key} group={g} chips={chips} total={total} value={picked[g.key] || ""} onPick={(v) => pick(g.key, v)} />
            ))}
            <span className="ms-auto inline-flex items-center gap-2 text-[11px] font-bold text-slate-500" role="status">
              <span className="tabular-nums">
                {active > 0 ? <><b className="text-slate-900">{filtered.length}</b> من {items.length}</> : <>{items.length} عنصر</>}
              </span>
              {active > 0 && (
                <button type="button" onClick={() => setPicked({})} className="h-8 px-2.5 rounded-lg text-[11px] font-black text-rose-600 hover:bg-rose-50 inline-flex items-center gap-1 cursor-pointer transition">
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" /> مسح الكل
                </button>
              )}
            </span>
          </div>
          {active > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 border-t border-slate-100 bg-slate-50/60 rounded-b-2xl">
              {rows.filter(({ g }) => picked[g.key]).map(({ g }) => (
                <span key={g.key} className="inline-flex items-center gap-1 h-7 ps-2.5 pe-1 rounded-full bg-[#00736F] text-white text-[11px] font-black animate-in fade-in zoom-in-95 duration-150">
                  <span className="opacity-70">{g.label}:</span> {picked[g.key]}
                  <button type="button" onClick={() => pick(g.key, "")} aria-label={`إزالة ${g.label}`} className="w-5 h-5 rounded-full hover:bg-white/20 grid place-items-center cursor-pointer">
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
      {children(filtered)}
    </>
  );
}

// An icon per kind of group, so each menu is recognised at a glance
const GROUP_ICONS: Record<string, LucideIcon> = {
  type: Layers, category: Layers, city: MapPin, region: MapPin, status: Activity, contract: FileSignature, discount: BadgePercent,
  branches: GitBranch, stars: Star, period: CalendarClock, time: CalendarClock, org: Building2, company: Building2, home: Eye,
  fee: Ticket, gender: Users,
};

// A coloured dot for values that carry a meaning (active, stopped, ending ...)
function toneOf(value: string): string {
  if (/موقوف|منته|مرفوض|ملغ|مقيّد|مخفي/.test(value)) return "bg-rose-500";
  if (/ينتهي|بانتظار|قيد|لم يبدأ|بلا تاريخ/.test(value)) return "bg-amber-500";
  if (/نشط|ساري|سار|ظاهر|موثق|مؤكد|بخصم|له فروع|مجاني/.test(value)) return "bg-emerald-500";
  return "bg-slate-300";
}

/** One group as a menu button: «المدينة: الكل ▾»; the menu lists each value with its count and share. */
function FilterMenu<T>({ group, chips, total, value, onPick }: { group: ChipGroup<T>; chips: [string, number][]; total: number; value: string; onPick: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const Icon = GROUP_ICONS[group.key] ?? SlidersHorizontal;
  useEffect(() => {
    if (!open) return;
    // The menu floats above the page (cards clip their content), under the button, aligned to its right edge
    const place = () => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const right = Math.max(8, Math.min(window.innerWidth - r.right, window.innerWidth - 264));
      setPos({ top: r.bottom + 6, right });
    };
    place();
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!ref.current?.contains(t) && !menuRef.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onMove = () => setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
    };
  }, [open]);
  const choose = (v: string) => {
    onPick(v);
    setOpen(false);
  };
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`h-9 ps-2.5 pe-2 rounded-xl text-[12px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer ring-1 ${
          value ? "bg-[#00736F]/[0.08] ring-[#00736F]/30 text-[#00736F]" : open ? "bg-slate-50 ring-slate-300 text-slate-800" : "bg-white ring-slate-200 text-slate-600 hover:ring-slate-300 hover:text-slate-900"
        }`}
      >
        <Icon className="w-3.5 h-3.5 opacity-70" aria-hidden="true" />
        <span className={value ? "opacity-70" : ""}>{group.label}</span>
        {value && (
          <>
            <span className="w-px h-3.5 bg-current opacity-20" aria-hidden="true" />
            <span className="font-black max-w-[140px] truncate">{value}</span>
          </>
        )}
        <ChevronDown className={`w-3.5 h-3.5 opacity-60 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && pos && createPortal(
        <div ref={menuRef} role="listbox" aria-label={group.label} dir="rtl" style={{ position: "fixed", top: pos.top, right: pos.right }}
          className="z-[80] w-64 max-h-80 overflow-y-auto p-1.5 rounded-2xl bg-white ring-1 ring-slate-200 shadow-[0_18px_40px_-12px_rgba(15,23,42,0.25)] text-right animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="px-2.5 pt-1.5 pb-2 text-[10.5px] font-black text-slate-400">{group.label}</div>
          <MenuItem selected={!value} onClick={() => choose("")} label="الكل" count={total} share={100} dot="bg-slate-800" />
          {chips.map(([v, n]) => (
            <MenuItem key={v} selected={value === v} disabled={n === 0 && value !== v} onClick={() => choose(value === v ? "" : v)} label={v} count={n} share={(100 * n) / Math.max(1, total)} dot={toneOf(v)} />
          ))}
        </div>,
        document.body,
      )}
    </div>
  );
}

function MenuItem({ selected, disabled, onClick, label, count, share, dot }: { selected: boolean; disabled?: boolean; onClick: () => void; label: string; count: number; share: number; dot: string }) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      disabled={disabled}
      onClick={onClick}
      className={`w-full text-right px-2.5 py-2 rounded-xl flex items-center gap-2.5 transition ${disabled ? "opacity-40 cursor-default" : "cursor-pointer hover:bg-slate-50"} ${selected ? "bg-[#00736F]/[0.07]" : ""}`}
    >
      <span className={`w-2 h-2 rounded-full shrink-0 ${dot}`} aria-hidden="true" />
      <span className="flex-1 min-w-0">
        <span className={`block text-[12px] truncate ${selected ? "font-black text-[#00736F]" : "font-bold text-slate-700"}`}>{label}</span>
        <span className="block mt-1 h-1 rounded-full bg-slate-100 overflow-hidden">
          <span className="block h-full rounded-full bg-[#00736F]/40" style={{ width: `${share}%` }} />
        </span>
      </span>
      <span className="text-[11px] font-black tabular-nums text-slate-400">{count}</span>
      <span className={`w-4 h-4 grid place-items-center ${selected ? "text-[#00736F]" : "text-transparent"}`}><Check className="w-3.5 h-3.5" aria-hidden="true" /></span>
    </button>
  );
}
