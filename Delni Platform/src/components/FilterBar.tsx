import { useState, type ReactNode } from "react";
import { ChevronDown, Loader2, LocateFixed, Search, X, type LucideIcon } from "lucide-react";
import { LIBYA_CITIES, type NearbyState } from "@/lib/nearby";

/*
 * One filter panel for every list page (restaurants, hotels, malls, beaches, crafts, guides, vehicles, events, landmarks).
 * Top row: labelled fields (search, city, order…), each a soft tile with an icon. Middle: the kinds, as pills under
 * their own label. Foot: on/off switches, where distances come from, the result count and «مسح الفلاتر».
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
  search?: { value: string; onChange: (v: string) => void; placeholder: string; label?: string };
  searchSlot?: ReactNode;
  selects?: FilterSelect[];
  chips?: {
    label: string;
    value: string;
    onChange: (id: string) => void;
    items: FilterChip[];
    hideEmpty?: boolean;
  };
  toggles?: FilterToggle[];
  count?: number;
  /** e.g. ["نتيجة", "نتائج"] */
  countWord?: [string, string];
  /** Shown only when something is filtered */
  onClear?: (() => void) | null;
  /** One small line at the foot of the panel (where the distances come from…) */
  status?: ReactNode;
  className?: string;
  isAr?: boolean;
}) {
  const word = countWord ?? (isAr ? ["نتيجة", "نتائج"] : ["result", "results"]);
  const shownChips = chips
    ? chips.items.filter((c) => !(chips.hideEmpty && c.count === 0 && chips.value !== c.id))
    : [];
  // Long lists (mall services…) show the first few, plus the chosen one, and «+N» opens the rest
  const LIMIT = 6;
  const [more, setMore] = useState(false);
  const visibleChips =
    !more && shownChips.length > LIMIT ? shownChips.filter((c, i) => i < LIMIT || c.id === chips?.value) : shownChips;
  const hiddenCount = shownChips.length - visibleChips.length;
  const hasTop = !!(searchSlot || search) || selects.length > 0;
  // With no switches and no status line, the count sits at the end of the kinds row instead of a row of its own
  const countInline = toggles.length === 0 && !status && shownChips.length > 0;
  const hasFoot = toggles.length > 0 || !!status || (count !== undefined && !countInline);
  const countEl =
    count !== undefined ? (
      <span className="ms-auto inline-flex items-center gap-2">
        <span
          className="h-8 px-3 inline-flex items-center rounded-full bg-[#00736F]/10 text-[#00736F] text-xs font-black tabular-nums"
          aria-live="polite"
        >
          {count}{" "}
          {isAr ? (count >= 3 && count <= 10 ? word[1] : word[0]) : count === 1 ? word[0] : word[1]}
        </span>
        {onClear && (
          <button
            type="button"
            onClick={onClear}
            className="h-8 ps-2.5 pe-3 inline-flex items-center gap-1 rounded-full text-xs font-black text-slate-600 bg-slate-100 hover:bg-[#FEE2E2] hover:text-[#B91C1C] cursor-pointer transition"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            {isAr ? "مسح الفلاتر" : "Clear filters"}
          </button>
        )}
      </span>
    ) : null;
  return (
    <div
      className={`fb-panel text-[#0F172A] bg-white rounded-[28px] p-3 sm:p-4 shadow-[0_24px_50px_-30px_rgba(11,20,36,0.5)] ring-1 ring-slate-200/70 ${className}`}
    >
      {hasTop && (
        <div className="flex flex-col lg:flex-row gap-2.5">
          {searchSlot ? (
            <div className="lg:flex-[1.6] min-w-0">{searchSlot}</div>
          ) : (
            search && (
              <label className="fb-field lg:flex-[1.6] min-w-0">
                <span className="fb-ico bg-[#00736F]/10 text-[#00736F]">
                  <Search className="w-[18px] h-[18px]" aria-hidden="true" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="fb-lbl">{search.label ?? (isAr ? "بحث" : "Search")}</span>
                  <input
                    type="search"
                    value={search.value}
                    onChange={(e) => search.onChange(e.target.value)}
                    placeholder={search.placeholder}
                    aria-label={search.placeholder}
                    className="w-full h-6 bg-transparent outline-none text-[13.5px] font-bold placeholder:text-slate-400 placeholder:font-semibold [&::-webkit-search-cancel-button]:hidden"
                  />
                </span>
                {search.value && (
                  <button
                    type="button"
                    onClick={() => search.onChange("")}
                    aria-label={isAr ? "مسح البحث" : "Clear search"}
                    className="w-8 h-8 shrink-0 grid place-items-center rounded-full text-slate-400 hover:bg-white hover:text-slate-700 cursor-pointer transition"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </label>
            )
          )}
          {selects.length > 0 && (
            <div
              className={`grid gap-2.5 ${selects.length === 1 ? "grid-cols-1" : "grid-cols-2"} ${selects.length === 3 ? "lg:grid-cols-3" : ""} lg:flex-1 ${selects.length > 1 ? "lg:flex-[1.4]" : ""}`}
            >
              {selects.map((s, i) => {
                const picked = s.options[0] && s.value !== s.options[0].value;
                return (
                  <label
                    key={s.label}
                    className={`fb-field ${picked ? "fb-on" : ""} ${i === 2 && selects.length === 3 ? "col-span-2 lg:col-span-1" : ""}`}
                  >
                    <span
                      className={`fb-ico ${picked ? "bg-[#00736F] text-white" : `bg-slate-900/[0.05] ${s.tone ?? "text-[#00736F]"}`}`}
                    >
                      <s.icon className="w-[18px] h-[18px]" aria-hidden="true" />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="fb-lbl">{s.label}</span>
                      <select
                        value={s.value}
                        onChange={(e) => s.onChange(e.target.value)}
                        aria-label={s.label}
                        className="w-full h-6 min-w-0 text-[13.5px] font-black outline-none bg-transparent cursor-pointer truncate appearance-none"
                      >
                        {s.options.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </span>
                    <ChevronDown
                      className="w-4 h-4 shrink-0 text-slate-400 pointer-events-none"
                      aria-hidden="true"
                    />
                  </label>
                );
              })}
            </div>
          )}
        </div>
      )}

      {shownChips.length > 0 && chips && (
        <div className={`${hasTop ? "mt-3.5" : ""} flex flex-col sm:flex-row sm:items-start gap-2`}>
          <span className="shrink-0 sm:pt-2 text-[11.5px] font-black text-slate-500 sm:w-24">
            {chips.label}
          </span>
          <div
            className="flex-1 min-w-0 flex gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap sm:overflow-visible py-1 -my-1"
            role="group"
            aria-label={chips.label}
          >
            {visibleChips.map((c) => {
              const on = chips.value === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => chips.onChange(c.id)}
                  className={`shrink-0 h-9 ps-3 ${c.count !== undefined ? "pe-1.5" : "pe-3"} rounded-full text-[12.5px] font-black inline-flex items-center gap-1.5 transition-all duration-200 cursor-pointer active:scale-[0.96] ${on ? "bg-[#0B1424] text-white shadow-[0_10px_22px_-12px_rgba(11,20,36,.95)]" : "bg-[#F3F5F7] text-slate-600 hover:bg-[#E7F2F1] hover:text-[#0F172A]"}`}
                >
                  {c.icon && (
                    <c.icon
                      className={`w-3.5 h-3.5 ${on ? "text-[#F2C46D]" : "text-[#00736F]"}`}
                      aria-hidden="true"
                    />
                  )}
                  {c.label}
                  {c.count !== undefined && (
                    <span
                      className={`min-w-6 h-6 px-1.5 grid place-items-center rounded-full text-[10.5px] tabular-nums ${on ? "bg-white/15 text-white" : "bg-white text-slate-500"}`}
                    >
                      {c.count}
                    </span>
                  )}
                </button>
              );
            })}
            {shownChips.length > LIMIT && (
              <button
                type="button"
                onClick={() => setMore(!more)}
                aria-expanded={more}
                className="shrink-0 h-9 px-3 rounded-full text-[12px] font-black inline-flex items-center gap-1 text-[#00736F] ring-1 ring-[#00736F]/25 hover:bg-[#00736F]/5 cursor-pointer transition"
              >
                {more
                  ? isAr
                    ? "أقل"
                    : "Less"
                  : isAr
                    ? `+${hiddenCount} المزيد`
                    : `+${hiddenCount} more`}
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${more ? "rotate-180" : ""}`}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>
          {countInline && <div className="shrink-0 flex sm:pt-0.5">{countEl}</div>}
        </div>
      )}

      {hasFoot && (
        <div
          className={`${hasTop || shownChips.length ? "mt-3.5 pt-3 border-t border-dashed border-slate-200" : ""} flex flex-wrap items-center gap-2`}
        >
          {toggles.map((t) => (
            <button
              key={t.label}
              type="button"
              role="switch"
              aria-checked={t.on}
              onClick={t.onToggle}
              className={`h-9 ps-1.5 pe-3 rounded-full text-[12.5px] font-black inline-flex items-center gap-2 transition-colors cursor-pointer active:scale-[0.97] ${t.on ? "bg-[#FFF4EC] text-[#B4541A] ring-1 ring-[#D96B27]/50" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-slate-300"}`}
            >
              <span
                className={`relative w-8 h-[18px] rounded-full transition-colors ${t.on ? "bg-[#D96B27]" : "bg-slate-200"}`}
                aria-hidden="true"
              >
                <span
                  className={`absolute top-[2px] w-[14px] h-[14px] rounded-full bg-white shadow transition-all duration-200 ${t.on ? "start-[16px]" : "start-[2px]"}`}
                />
              </span>
              <t.icon className="w-3.5 h-3.5" aria-hidden="true" />
              {t.label}
            </button>
          ))}
          {status && (
            <div className={toggles.length ? "basis-full sm:basis-auto sm:ms-2" : ""}>{status}</div>
          )}
          {countEl}
        </div>
      )}
    </div>
  );
}

/** The small line under the filters that says where the distances are measured from (or asks for the city). */
export function LocationLine({ nearby, isAr = true }: { nearby: NearbyState; isAr?: boolean }) {
  const failed = nearby.status === "denied" || nearby.status === "unsupported";
  return (
    <div
      role="status"
      className={`text-[11.5px] font-bold flex flex-wrap items-center gap-2 ${failed ? "text-amber-800" : "text-slate-500"}`}
    >
      {nearby.status === "idle" || nearby.status === "locating" ? (
        <span className="inline-flex items-center gap-1.5">
          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          {isAr ? "نحدد موقعك…" : "Finding your location…"}
        </span>
      ) : nearby.status === "ready" ? (
        <>
          <span className="inline-flex items-center gap-1.5">
            <LocateFixed className="w-3.5 h-3.5 text-[#00736F]" aria-hidden="true" />
            {nearby.source?.kind === "city"
              ? isAr
                ? `المسافات من مدينة ${nearby.source.name}`
                : `Distances from ${nearby.source.name}`
              : isAr
                ? "المسافات من موقعك الحالي"
                : "Distances from where you are"}
          </span>
          <button
            type="button"
            onClick={nearby.locate}
            className="text-[#00736F] underline underline-offset-2 cursor-pointer"
          >
            {isAr ? "تحديث" : "Update"}
          </button>
        </>
      ) : (
        <>
          <span>{isAr ? "لم نعرف موقعك. أنت في:" : "Location unknown. You are in:"}</span>
          <select
            value=""
            onChange={(e) => e.target.value && nearby.chooseCity(e.target.value)}
            className="h-7 px-2 rounded-full ring-1 ring-amber-200 bg-white text-[11.5px] font-bold cursor-pointer outline-none"
          >
            <option value="">{isAr ? "اختر مدينتك" : "Choose your city"}</option>
            {LIBYA_CITIES.map((c) => (
              <option key={c.ar} value={c.ar}>
                {isAr ? c.ar : c.en}
              </option>
            ))}
          </select>
        </>
      )}
    </div>
  );
}
