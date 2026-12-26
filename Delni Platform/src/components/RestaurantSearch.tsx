import { useEffect, useMemo, useRef, useState } from "react";
import { BadgePercent, ChevronLeft, MapPin, Search, SearchX, X } from "lucide-react";
import { CATEGORY_LOOK } from "@/components/RestaurantCards";

type Item = { id: string; name: string; city: string; type?: string; category: string; photos: string[]; discountPct?: number };

/** Arabic text without diacritics, tatweel and the different forms of alef / yaa / taa marbuta, for a forgiving search. */
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .trim();

/**
 * The restaurants page search box with instant suggestions: while the tourist types, the matching restaurants show
 * under the box (photo, city, kind, discount) and choosing one opens it straight away. The arrows move through the
 * list, Enter opens the highlighted one, Escape closes the list. The typed text still filters the page as before.
 */
export function RestaurantSearch<T extends Item>({
  value,
  onChange,
  items,
  onPick,
  isAr,
  compact = false,
}: {
  compact?: boolean;
  value: string;
  onChange: (v: string) => void;
  items: T[];
  onPick: (item: T) => void;
  isAr: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  // Names that start with the words come first, then names that contain them, then a match on the city or the kind
  const suggestions = useMemo(() => {
    const q = norm(value);
    if (!q) return [];
    const scored = items
      .map((it) => {
        const n = norm(it.name);
        const score = n.startsWith(q) ? 0 : n.split(/[\s–-]+/).some((w) => w.startsWith(q)) ? 1 : n.includes(q) ? 2 : norm(it.city).includes(q) || norm(it.type || "").includes(q) ? 3 : -1;
        return { it, score };
      })
      .filter((x) => x.score >= 0)
      .sort((a, b) => a.score - b.score || a.it.name.localeCompare(b.it.name, "ar"));
    return scored.slice(0, 7).map((x) => x.it);
  }, [items, value]);

  useEffect(() => setActive(0), [value]);

  // A click outside closes the list
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const pick = (it: T) => {
    setOpen(false);
    input.current?.blur();
    onPick(it);
  };

  const show = open && value.trim().length > 0;

  // The corner ads step aside while the list is open, so they never cover it
  useEffect(() => {
    if (!show) return;
    document.body.setAttribute("data-suggest", "");
    return () => document.body.removeAttribute("data-suggest");
  }, [show]);

  // The matched part of the name in bold
  const mark = (name: string) => {
    const q = value.trim();
    const i = q ? name.toLowerCase().indexOf(q.toLowerCase()) : -1;
    if (i < 0) return name;
    return (
      <>
        {name.slice(0, i)}
        <mark className="bg-transparent text-[#00736F]">{name.slice(i, i + q.length)}</mark>
        {name.slice(i + q.length)}
      </>
    );
  };

  return (
    <div ref={box} className={compact ? "relative flex-1 min-w-0" : "relative sm:col-span-2 lg:col-span-6"}>
      <label className={compact
        ? "h-11 px-3.5 flex items-center gap-2.5 cursor-text rounded-2xl bg-[#F4F6F8] ring-1 ring-transparent transition hover:bg-[#EEF2F4] focus-within:bg-white focus-within:ring-[#00736F]/35"
        : `bg-[#F4F6F8] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#00736F]/30 transition p-3 flex items-center gap-2.5 cursor-text ${show ? "rounded-t-2xl" : "rounded-2xl"}`}>
        {compact ? <Search className="w-[18px] h-[18px] shrink-0 text-[#00736F]" aria-hidden="true" /> : <span className="w-10 h-10 shrink-0 rounded-xl bg-[#00736F]/10 text-[#00736F] grid place-items-center"><Search className="w-5 h-5" aria-hidden="true" /></span>}
        <span className="flex-1 min-w-0">
          {!compact && <span className="text-xs font-bold text-slate-600 block mb-0.5">{isAr ? "ابحث عن مطعم معيّن" : "Find a restaurant"}</span>}
          <input
            ref={input}
            type="text"
            enterKeyHint="search"
            role="combobox"
            aria-expanded={show}
            aria-controls="rest-suggest"
            aria-autocomplete="list"
            aria-label={isAr ? "ابحث عن مطعم أو مقهى" : "Find a restaurant"}
            aria-activedescendant={show && suggestions[active] ? `rest-opt-${suggestions[active].id}` : undefined}
            autoComplete="off"
            value={value}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              onChange(e.target.value);
              setOpen(true);
            }}
            onKeyDown={(e) => {
              if (!show || !suggestions.length) return;
              if (e.key === "ArrowDown") (e.preventDefault(), setActive((a) => (a + 1) % suggestions.length));
              else if (e.key === "ArrowUp") (e.preventDefault(), setActive((a) => (a - 1 + suggestions.length) % suggestions.length));
              else if (e.key === "Enter") (e.preventDefault(), pick(suggestions[active]));
              else if (e.key === "Escape") setOpen(false);
            }}
            placeholder={compact ? (isAr ? "ابحث عن مطعم أو مقهى…" : "Find a restaurant or café…") : isAr ? "اكتب اسم المطعم أو جزءاً منه..." : "Type the restaurant's name..."}
            className="w-full h-7 text-sm font-bold text-[#0F172A] outline-none bg-transparent"
          />
        </span>
        {value && (
          <button
            type="button"
            onClick={() => {
              onChange("");
              input.current?.focus();
            }}
            aria-label={isAr ? "مسح البحث" : "Clear search"}
            className="w-8 h-8 shrink-0 grid place-items-center rounded-full text-slate-500 hover:bg-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </label>

      {show && (
        <div
          id="rest-suggest"
          role="listbox"
          className={`absolute z-40 inset-x-0 top-full bg-white ${compact ? "mt-2 rounded-2xl" : "rounded-b-2xl"} shadow-[0_24px_48px_-20px_rgba(11,20,36,0.45)] ring-1 ring-slate-200 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150`}
        >
          {suggestions.length ? (
            <>
              <div className="px-4 pt-2.5 pb-1 text-[11px] font-black text-slate-400">
                {isAr ? `${suggestions.length === 7 ? "أول " : ""}${suggestions.length} ${suggestions.length <= 10 && suggestions.length > 2 ? "مطاعم" : "مطعم"} مطابقة` : `${suggestions.length} matching`}
              </div>
              <ul className="max-h-[340px] overflow-y-auto pb-1.5">
                {suggestions.map((it, i) => {
                  const look = CATEGORY_LOOK[it.category] ?? CATEGORY_LOOK.traditional;
                  return (
                    <li key={it.id} id={`rest-opt-${it.id}`} role="option" aria-selected={i === active}>
                      <button
                        type="button"
                        onPointerEnter={() => setActive(i)}
                        onClick={() => pick(it)}
                        className={`w-full flex items-center gap-3 px-3 py-2 text-start cursor-pointer transition-colors ${i === active ? "bg-[#EAF4F3]" : "hover:bg-slate-50"}`}
                      >
                        <img loading="lazy" decoding="async" src={it.photos[0]} alt="" className="w-11 h-11 rounded-xl object-cover shrink-0 bg-slate-100" />
                        <span className="flex-1 min-w-0">
                          <span className="block text-[13.5px] font-black text-[#0F172A] truncate">{mark(it.name)}</span>
                          <span className="flex items-center gap-2 text-[11.5px] font-bold text-slate-500">
                            <span className="inline-flex items-center gap-0.5"><MapPin className="w-3 h-3" aria-hidden="true" />{it.city}</span>
                            <span className={`px-1.5 rounded-full text-white text-[10px] font-black ${look.tone}`}>{isAr ? look.ar : look.en}</span>
                          </span>
                        </span>
                        {(it.discountPct ?? 0) > 0 && (
                          <span className="shrink-0 inline-flex items-center gap-0.5 text-[11px] font-black px-2 py-0.5 rounded-full bg-[#F2C46D] text-[#3B2A06]">
                            <BadgePercent className="w-3 h-3" aria-hidden="true" />{it.discountPct}%
                          </span>
                        )}
                        <ChevronLeft className={`w-4 h-4 shrink-0 text-slate-300 ${isAr ? "" : "rotate-180"}`} aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <div className="px-4 py-4 flex items-center gap-2.5 text-[13px] font-bold text-slate-500">
              <SearchX className="w-4 h-4 shrink-0" aria-hidden="true" />
              {isAr ? `لا يوجد مطعم باسم «${value.trim()}». جرّب جزءاً من الاسم.` : `No restaurant named "${value.trim()}".`}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
