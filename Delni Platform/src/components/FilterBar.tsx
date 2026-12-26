import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Loader2, LocateFixed, RotateCcw, Search, X, type LucideIcon } from "lucide-react";
import { LIBYA_CITIES, type NearbyState } from "@/lib/nearby";

/*
 * One filter panel for every list page (restaurants, hotels, malls, beaches, crafts, guides, vehicles, events, landmarks).
 * Row 1: the search box, then each list (city, order…) as a small pill that opens its own menu.
 * Row 2: the kinds as one sliding segmented strip (the first few, «المزيد» holds the rest), then the switches as small
 * pills, the result count and «مسح». The status line (where distances come from) sits under the panel, not inside it.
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

/** How many kinds stay in the strip before the rest move into «المزيد» */
const LIMIT = 5;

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
  /** One small line under the panel (where the distances come from…) */
  status?: ReactNode;
  className?: string;
  isAr?: boolean;
}) {
  const word = countWord ?? (isAr ? ["نتيجة", "نتائج"] : ["result", "results"]);
  const shownChips = chips ? chips.items.filter((c) => !(chips.hideEmpty && c.count === 0 && chips.value !== c.id)) : [];
  // The strip keeps the first few; a chosen kind from the rest takes the last place so it is always visible
  let inStrip = shownChips.slice(0, LIMIT);
  const picked = shownChips.find((c) => c.id === chips?.value);
  if (picked && !inStrip.includes(picked)) inStrip = [...inStrip.slice(0, LIMIT - 1), picked];
  const inMenu = shownChips.filter((c) => !inStrip.includes(c));
  const hasTop = !!(searchSlot || search) || selects.length > 0;
  const hasBottom = shownChips.length > 0 || toggles.length > 0 || count !== undefined;

  return (
    <div className={className}>
      <div className="fb-panel text-[#0F172A] bg-white/95 backdrop-blur rounded-[26px] p-2.5 sm:p-3 shadow-[0_22px_48px_-30px_rgba(11,20,36,0.45)] ring-1 ring-slate-200/70">
        {hasTop && (
          <div className="flex flex-col md:flex-row gap-2">
            <div className="flex-1 min-w-0">
              {searchSlot ??
                (search && (
                  <label className="h-11 px-3.5 flex items-center gap-2.5 rounded-2xl bg-[#F4F6F8] ring-1 ring-transparent hover:bg-[#EEF2F4] focus-within:bg-white focus-within:ring-[#00736F]/35 transition cursor-text">
                    <Search className="w-[18px] h-[18px] shrink-0 text-[#00736F]" aria-hidden="true" />
                    <input
                      type="search"
                      value={search.value}
                      onChange={(e) => search.onChange(e.target.value)}
                      placeholder={search.placeholder}
                      aria-label={search.label ?? search.placeholder}
                      className="flex-1 min-w-0 h-full bg-transparent outline-none text-[13.5px] font-bold placeholder:text-slate-400 placeholder:font-semibold [&::-webkit-search-cancel-button]:hidden"
                    />
                    {search.value && (
                      <button
                        type="button"
                        onClick={() => search.onChange("")}
                        aria-label={isAr ? "مسح البحث" : "Clear search"}
                        className="w-7 h-7 shrink-0 grid place-items-center rounded-full text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer transition"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </label>
                ))}
            </div>
            {selects.length > 0 && (
              <div className="flex gap-2 overflow-x-auto no-scrollbar md:overflow-visible">
                {selects.map((s) => (
                  <SelectPill key={s.label} s={s} />
                ))}
              </div>
            )}
          </div>
        )}

        {hasBottom && (
          <div className={`${hasTop ? "mt-2.5 pt-2.5 border-t border-slate-100" : ""} flex flex-col lg:flex-row lg:items-center gap-2.5`}>
            {shownChips.length > 0 && chips && (
              <div className="flex-1 min-w-0 flex items-center gap-2">
                <div
                  role="radiogroup"
                  aria-label={chips.label}
                  className="min-w-0 flex items-center gap-0.5 p-1 rounded-2xl bg-[#F4F6F8] overflow-x-auto no-scrollbar"
                >
                  {inStrip.map((c) => {
                    const on = chips.value === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => chips.onChange(c.id)}
                        className={`shrink-0 h-8 px-3 rounded-xl text-[12.5px] font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap transition-all duration-200 cursor-pointer active:scale-[0.97] ${on ? "bg-white text-[#0F172A] shadow-[0_4px_12px_-4px_rgba(15,23,42,0.25)] ring-1 ring-slate-200/80" : "text-slate-500 hover:text-[#0F172A]"}`}
                      >
                        {c.icon && <c.icon className={`w-3.5 h-3.5 ${on ? "text-[#D96B27]" : "text-slate-400"}`} aria-hidden="true" />}
                        {c.label}
                        {c.count !== undefined && (
                          <span className={`text-[10.5px] tabular-nums font-bold ${on ? "text-[#00736F]" : "text-slate-400"}`}>{c.count}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
                {inMenu.length > 0 && <MoreMenu items={inMenu} value={chips.value} onPick={chips.onChange} label={chips.label} isAr={isAr} />}
              </div>
            )}

            {(toggles.length > 0 || count !== undefined) && (
              <div className={`flex items-center gap-1.5 flex-wrap ${shownChips.length ? "lg:ms-auto" : "w-full"}`}>
                {toggles.map((t) => (
                  <button
                    key={t.label}
                    type="button"
                    role="switch"
                    aria-checked={t.on}
                    onClick={t.onToggle}
                    className={`h-9 px-3 rounded-xl text-[12px] font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap transition-all duration-200 cursor-pointer active:scale-[0.97] ${t.on ? "bg-[#FFF4EC] text-[#B4541A] ring-1 ring-[#D96B27]/40" : "text-slate-600 ring-1 ring-slate-200 hover:ring-slate-300 hover:bg-slate-50"}`}
                  >
                    {t.on ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <t.icon className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />}
                    {t.label}
                  </button>
                ))}
                {count !== undefined && (
                  <span className="ms-auto lg:ms-1 inline-flex items-center gap-1">
                    <span className="h-9 px-3 inline-flex items-center gap-1 rounded-xl text-[12px] font-bold text-slate-500 tabular-nums" aria-live="polite">
                      <b className="text-[14px] font-black text-[#0F172A]">{count}</b>
                      {isAr ? (count >= 3 && count <= 10 ? word[1] : word[0]) : count === 1 ? word[0] : word[1]}
                    </span>
                    {onClear && (
                      <button
                        type="button"
                        onClick={onClear}
                        title={isAr ? "مسح الفلاتر" : "Clear filters"}
                        className="h-9 px-2.5 inline-flex items-center gap-1 rounded-xl text-[12px] font-extrabold text-rose-600 hover:bg-rose-50 cursor-pointer transition animate-in fade-in zoom-in-95 duration-200"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        {isAr ? "مسح" : "Clear"}
                      </button>
                    )}
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </div>
      {status && <div className="mt-2 px-4">{status}</div>}
    </div>
  );
}

/** A floating menu under its button, drawn on <body> so no card clips it; closes on outside click, Esc or scroll. */
function useFloatingMenu() {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number; minWidth: number } | null>(null);
  useLayoutEffect(() => {
    if (!open || !btn.current) return;
    const r = btn.current.getBoundingClientRect();
    const w = Math.max(r.width, 220);
    const rtl = getComputedStyle(btn.current).direction === "rtl";
    let left = rtl ? r.right - w : r.left;
    left = Math.min(Math.max(8, left), window.innerWidth - w - 8);
    setPos({ top: r.bottom + 6, left, minWidth: w });
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      const t = e.target as Node;
      if (menu.current?.contains(t) || btn.current?.contains(t)) return;
      setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && (setOpen(false), btn.current?.focus());
    const away = (e: Event) => !menu.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    window.addEventListener("scroll", away, true);
    window.addEventListener("resize", away);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", esc);
      window.removeEventListener("scroll", away, true);
      window.removeEventListener("resize", away);
    };
  }, [open]);
  return { open, setOpen, btn, menu, pos };
}

function MenuBox({ m, title, children }: { m: ReturnType<typeof useFloatingMenu>; title: string; children: ReactNode }) {
  if (!m.open || !m.pos || typeof document === "undefined") return null;
  return createPortal(
    <div
      ref={m.menu}
      role="listbox"
      aria-label={title}
      style={{ position: "fixed", top: m.pos.top, left: m.pos.left, minWidth: m.pos.minWidth }}
      className="z-[90] max-w-[300px] max-h-[320px] overflow-y-auto p-1.5 rounded-2xl bg-white ring-1 ring-slate-200 shadow-[0_20px_44px_-14px_rgba(15,23,42,0.3)] text-right animate-in fade-in slide-in-from-top-1 duration-150"
      dir={document.documentElement.dir || "rtl"}
    >
      <div className="px-2.5 pt-1 pb-1.5 text-[10.5px] font-black text-slate-400">{title}</div>
      {children}
    </div>,
    document.body,
  );
}

function MenuRow({ on, onClick, children, count }: { on: boolean; onClick: () => void; children: ReactNode; count?: number }) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={on}
      onClick={onClick}
      className={`w-full h-10 px-2.5 rounded-xl flex items-center gap-2 text-[13px] font-bold cursor-pointer transition ${on ? "bg-[#00736F]/[0.08] text-[#00736F]" : "text-slate-700 hover:bg-slate-50"}`}
    >
      <span className="flex-1 min-w-0 text-start truncate">{children}</span>
      {count !== undefined && <span className="text-[11px] tabular-nums text-slate-400">{count}</span>}
      <Check className={`w-4 h-4 shrink-0 ${on ? "opacity-100" : "opacity-0"}`} aria-hidden="true" />
    </button>
  );
}

function SelectPill({ s }: { s: FilterSelect }) {
  const m = useFloatingMenu();
  const current = s.options.find((o) => o.value === s.value) ?? s.options[0];
  const picked = !!s.options[0] && s.value !== s.options[0].value;
  return (
    <>
      <button
        ref={m.btn}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={m.open}
        aria-label={`${s.label}: ${current?.label ?? ""}`}
        onClick={() => m.setOpen(!m.open)}
        className={`shrink-0 h-11 ps-3 pe-2.5 rounded-2xl inline-flex items-center gap-2 text-[13px] font-extrabold whitespace-nowrap transition-all duration-200 cursor-pointer active:scale-[0.98] ${picked ? "bg-[#00736F] text-white shadow-[0_8px_18px_-10px_rgba(0,115,111,0.8)]" : m.open ? "bg-white ring-1 ring-[#00736F]/35 text-[#0F172A]" : "bg-[#F4F6F8] text-[#0F172A] hover:bg-[#EEF2F4]"}`}
      >
        <s.icon className={`w-4 h-4 ${picked ? "text-white" : (s.tone ?? "text-[#00736F]")}`} aria-hidden="true" />
        <span className="max-w-[150px] truncate">{current?.label}</span>
        <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${picked ? "text-white/80" : "text-slate-400"} ${m.open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      <MenuBox m={m} title={s.label}>
        {s.options.map((o) => (
          <MenuRow
            key={o.value}
            on={o.value === s.value}
            onClick={() => {
              s.onChange(o.value);
              m.setOpen(false);
            }}
          >
            {o.label}
          </MenuRow>
        ))}
      </MenuBox>
    </>
  );
}

function MoreMenu({ items, value, onPick, label, isAr }: { items: FilterChip[]; value: string; onPick: (id: string) => void; label: string; isAr: boolean }) {
  const m = useFloatingMenu();
  return (
    <>
      <button
        ref={m.btn}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={m.open}
        onClick={() => m.setOpen(!m.open)}
        className={`shrink-0 h-10 px-3 rounded-2xl inline-flex items-center gap-1 text-[12.5px] font-extrabold whitespace-nowrap cursor-pointer transition ${m.open ? "bg-[#0F172A] text-white" : "text-[#00736F] ring-1 ring-[#00736F]/25 hover:bg-[#00736F]/5"}`}
      >
        {isAr ? `المزيد` : "More"}
        <span className={`text-[10.5px] tabular-nums ${m.open ? "text-white/70" : "text-[#00736F]/70"}`}>+{items.length}</span>
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${m.open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      <MenuBox m={m} title={label}>
        {items.map((c) => (
          <MenuRow
            key={c.id}
            on={value === c.id}
            count={c.count}
            onClick={() => {
              onPick(c.id);
              m.setOpen(false);
            }}
          >
            <span className="inline-flex items-center gap-2">
              {c.icon && <c.icon className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />}
              {c.label}
            </span>
          </MenuRow>
        ))}
      </MenuBox>
    </>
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
