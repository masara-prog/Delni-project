import type { ReactNode } from "react";
import { Loader2, LocateFixed, Search, X, type LucideIcon } from "lucide-react";
import { LIBYA_CITIES, type NearbyState } from "@/lib/nearby";

/*
 * One filter bar for every list page (restaurants, hotels, malls, beaches, crafts, guides, vehicles, events, landmarks):
 * a slim white bar with the search and up to two drop-downs, then one line of small pills that scrolls sideways on a
 * phone, with the result count and «مسح» at its end. Pages pass only what they filter by.
 */

export type FilterSelect = {
  icon: LucideIcon;
  /** Tailwind text colour of the icon */
  tone?: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
};

export type FilterChip = { id: string; label: string; count?: number; icon?: LucideIcon };

export type FilterToggle = { icon: LucideIcon; label: string; on: boolean; onToggle: () => void };

export function FilterBar({
  search,
  searchSlot,
  selects = [],
  chips,
  toggles = [],
  count,
  countWord,
  onClear,
  status,
  className = "",
  isAr = true,
}: {
  /** A plain search input; ignored when searchSlot is given (a search with suggestions) */
  search?: { value: string; onChange: (v: string) => void; placeholder: string };
  searchSlot?: ReactNode;
  selects?: FilterSelect[];
  chips?: { label: string; value: string; onChange: (id: string) => void; items: FilterChip[]; hideEmpty?: boolean };
  toggles?: FilterToggle[];
  count?: number;
  /** e.g. ["نتيجة", "نتائج"] */
  countWord?: [string, string];
  /** Shown only when something is filtered */
  onClear?: (() => void) | null;
  /** One small line under the pills (where the distances come from…) */
  status?: ReactNode;
  className?: string;
  isAr?: boolean;
}) {
  const word = countWord ?? (isAr ? ["نتيجة", "نتائج"] : ["result", "results"]);
  const hasPills = (chips && chips.items.length > 0) || toggles.length > 0;
  return (
    <div className={`text-[#0F172A] ${className}`}>
      <div className="bg-white rounded-[26px] sm:rounded-full p-1.5 shadow-[0_20px_44px_-26px_rgba(11,20,36,0.55)] ring-1 ring-slate-200/70 flex flex-col sm:flex-row sm:items-center">
        {searchSlot ?? (search && (
          <label className="flex-1 min-w-0 h-12 ps-4 pe-2 flex items-center gap-2.5 rounded-full focus-within:bg-slate-50 transition cursor-text">
            <Search className="w-[18px] h-[18px] shrink-0 text-[#00736F]" aria-hidden="true" />
            <input
              type="search"
              value={search.value}
              onChange={(e) => search.onChange(e.target.value)}
              placeholder={search.placeholder}
              aria-label={search.placeholder}
              className="flex-1 min-w-0 h-full bg-transparent outline-none text-[13.5px] font-bold placeholder:text-slate-400 placeholder:font-semibold [&::-webkit-search-cancel-button]:hidden"
            />
            {search.value && (
              <button type="button" onClick={() => search.onChange("")} aria-label={isAr ? "مسح البحث" : "Clear search"} className="w-8 h-8 shrink-0 grid place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer transition">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </label>
        ))}
        {selects.length > 0 && (
          <div className={`grid ${selects.length > 1 ? "grid-cols-2" : "grid-cols-1"} sm:flex sm:items-center border-t sm:border-t-0 border-slate-100`}>
            {selects.map((s, i) => (
              <div key={s.label} className="contents">
                <span className="hidden sm:block w-px h-7 bg-slate-200" aria-hidden="true" />
                <label className={`h-12 px-3.5 flex items-center gap-2 rounded-full hover:bg-slate-50 cursor-pointer transition min-w-0 ${selects.length > 2 ? "sm:w-40" : "sm:w-44"} ${i % 2 === 1 ? "border-s sm:border-s-0 border-slate-100" : ""} ${i === 2 && selects.length === 3 ? "col-span-2 sm:col-span-1 border-t sm:border-t-0 border-slate-100" : ""}`}>
                  <s.icon className={`w-4 h-4 shrink-0 ${s.tone ?? "text-[#00736F]"}`} aria-hidden="true" />
                  <select value={s.value} onChange={(e) => s.onChange(e.target.value)} aria-label={s.label} className="w-full min-w-0 text-[13px] font-black outline-none bg-transparent cursor-pointer truncate">
                    {s.options.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </label>
              </div>
            ))}
          </div>
        )}
      </div>

      {(hasPills || count !== undefined) && (
        <div className="mt-3 flex items-center gap-2">
          <div className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 -my-1" role="group" aria-label={chips?.label}>
            {chips?.items.map((c) => {
              const on = chips.value === c.id;
              if (chips.hideEmpty && c.count === 0 && !on) return null;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => chips.onChange(c.id)}
                  className={`shrink-0 h-9 px-3.5 rounded-full text-[12.5px] font-black inline-flex items-center gap-1.5 transition-all duration-200 cursor-pointer active:scale-[0.96] ${on ? "bg-[#0B1424] text-white shadow-[0_8px_18px_-10px_rgba(11,20,36,.9)]" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-slate-300 hover:text-slate-900"}`}
                >
                  {c.icon && <c.icon className="w-3.5 h-3.5" aria-hidden="true" />}
                  {c.label}
                  {c.count !== undefined && <span className={`text-[10.5px] tabular-nums ${on ? "text-white/60" : "text-slate-400"}`}>{c.count}</span>}
                </button>
              );
            })}
            {chips && toggles.length > 0 && <span className="shrink-0 w-px h-5 bg-slate-200 mx-0.5" aria-hidden="true" />}
            {toggles.map((t) => (
              <button
                key={t.label}
                type="button"
                aria-pressed={t.on}
                onClick={t.onToggle}
                className={`shrink-0 h-9 px-3 rounded-full text-[12.5px] font-black inline-flex items-center gap-1.5 transition cursor-pointer active:scale-[0.96] ${t.on ? "bg-[#FFF4EC] text-[#B4541A] ring-1 ring-[#D96B27]" : "text-slate-600 ring-1 ring-dashed ring-slate-300 hover:ring-[#D96B27]/60"}`}
              >
                <t.icon className="w-3.5 h-3.5" aria-hidden="true" />
                {t.label}
              </button>
            ))}
          </div>
          {count !== undefined && (
            <span className="shrink-0 inline-flex items-center gap-2 text-xs font-black">
              <span className="text-[#00736F] tabular-nums">{count} {isAr ? (count >= 3 && count <= 10 ? word[1] : word[0]) : count === 1 ? word[0] : word[1]}</span>
              {onClear && (
                <button type="button" onClick={onClear} className="text-slate-500 hover:text-[#B91C1C] underline underline-offset-2 cursor-pointer">
                  {isAr ? "مسح" : "Clear"}
                </button>
              )}
            </span>
          )}
        </div>
      )}
      {status && <div className="mt-2">{status}</div>}
    </div>
  );
}

/** The small line under the filters that says where the distances are measured from (or asks for the city). */
export function LocationLine({ nearby, isAr = true }: { nearby: NearbyState; isAr?: boolean }) {
  const failed = nearby.status === "denied" || nearby.status === "unsupported";
  return (
    <div role="status" className={`text-[11.5px] font-bold flex flex-wrap items-center gap-2 ${failed ? "text-amber-800" : "text-slate-500"}`}>
      {nearby.status === "idle" || nearby.status === "locating" ? (
        <span className="inline-flex items-center gap-1.5"><Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />{isAr ? "نحدد موقعك…" : "Finding your location…"}</span>
      ) : nearby.status === "ready" ? (
        <>
          <span className="inline-flex items-center gap-1.5">
            <LocateFixed className="w-3.5 h-3.5 text-[#00736F]" aria-hidden="true" />
            {nearby.source?.kind === "city"
              ? isAr ? `المسافات من مدينة ${nearby.source.name}` : `Distances from ${nearby.source.name}`
              : isAr ? "المسافات من موقعك الحالي" : "Distances from where you are"}
          </span>
          <button type="button" onClick={nearby.locate} className="text-[#00736F] underline underline-offset-2 cursor-pointer">{isAr ? "تحديث" : "Update"}</button>
        </>
      ) : (
        <>
          <span>{isAr ? "لم نعرف موقعك. أنت في:" : "Location unknown. You are in:"}</span>
          <select value="" onChange={(e) => e.target.value && nearby.chooseCity(e.target.value)} className="h-7 px-2 rounded-full ring-1 ring-amber-200 bg-white text-[11.5px] font-bold cursor-pointer outline-none">
            <option value="">{isAr ? "اختر مدينتك" : "Choose your city"}</option>
            {LIBYA_CITIES.map((c) => (
              <option key={c.ar} value={c.ar}>{isAr ? c.ar : c.en}</option>
            ))}
          </select>
        </>
      )}
    </div>
  );
}
