import { useState, type KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp, MapPin, Plus, Route, X } from "lucide-react";

/** Cities from the API (route_cities), whatever shape they arrive in */
export function readRouteCities(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((c) => String(c ?? "").trim()).filter(Boolean);
  if (typeof value === "string" && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return readRouteCities(parsed);
    } catch {}
    return value.split(/\s*(?:,|،|←|→)\s*/).filter(Boolean);
  }
  return [];
}

/**
 * Admin field «خط سير الرحلة»: the cities the trip passes through, typed one by one in travel order.
 * Enter or «إضافة» adds the typed city (a comma-separated text adds several); each city can be moved or removed.
 */
export function RouteCitiesField({ value, onChange }: { value: string[]; onChange: (cities: string[]) => void }) {
  const [text, setText] = useState("");

  const add = () => {
    const typed = text
      .split(/\s*(?:,|،|←|→)\s*/)
      .map((c) => c.trim().replace(/\s+/g, " "))
      .filter(Boolean);
    if (!typed.length) return;
    const next = [...value];
    for (const c of typed) if (next[next.length - 1] !== c) next.push(c);
    onChange(next.slice(0, 30));
    setText("");
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      add();
    } else if (e.key === "Backspace" && !text && value.length) {
      onChange(value.slice(0, -1));
    }
  };
  const move = (i: number, step: number) => {
    const j = i + step;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 space-y-2.5">
      <div>
        <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
          <Route className="w-4 h-4 text-[#00736F]" aria-hidden="true" /> خط سير الرحلة (المدن بالترتيب)
        </label>
        <p className="text-[11px] text-slate-500 mt-0.5">اكتب اسم المدينة واضغط Enter أو «إضافة»، بالترتيب الذي تمر به الرحلة. تظهر للسائح تحت خريطة المسار.</p>
      </div>
      <div className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKey}
          placeholder={value.length ? "المدينة التالية..." : "مثال: طرابلس"}
          maxLength={100}
          className="flex-1 h-10 px-3 rounded-xl border border-slate-300 text-xs font-bold text-right bg-white"
        />
        <button
          type="button"
          onClick={add}
          disabled={!text.trim()}
          className="h-10 px-4 rounded-xl bg-[#00736F] hover:bg-[#005f5b] disabled:opacity-40 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer disabled:cursor-default"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" /> إضافة
        </button>
      </div>
      {value.length > 0 && (
        <ol className="flex flex-wrap items-center gap-1.5">
          {value.map((city, i) => (
            <li key={`${city}-${i}`} className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 h-8 ps-2.5 pe-1 rounded-full bg-white border border-[#00736F]/30 text-[12px] font-black text-[#0F172A]">
                <span className="w-5 h-5 rounded-full bg-[#00736F] text-white text-[10px] grid place-items-center tabular-nums">{i + 1}</span>
                {city}
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`تقديم ${city}`} title="قبلها" className="w-5 h-5 grid place-items-center rounded-full text-slate-400 hover:text-[#00736F] disabled:opacity-25 cursor-pointer disabled:cursor-default">
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label={`تأخير ${city}`} title="بعدها" className="w-5 h-5 grid place-items-center rounded-full text-slate-400 hover:text-[#00736F] disabled:opacity-25 cursor-pointer disabled:cursor-default">
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={`حذف ${city}`} className="w-5 h-5 grid place-items-center rounded-full text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer">
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </span>
              {i < value.length - 1 && <ArrowLeft className="w-4 h-4 text-[#D96B27]" aria-hidden="true" />}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** The trip page line under the route map: «طرابلس ← غريان ← غدامس», one city after the other */
export function RouteCitiesLine({ cities, isAr }: { cities: string[]; isAr: boolean }) {
  if (cities.length === 0) return null;
  const Arrow = isAr ? ArrowLeft : ArrowRight;
  return (
    <div className="mt-3 rounded-2xl border border-[#00736F]/15 bg-gradient-to-l from-[#00736F]/[0.06] to-white px-4 py-3">
      <p className="text-[11px] font-black text-[#00736F] flex items-center gap-1.5 mb-2">
        <Route className="w-3.5 h-3.5" aria-hidden="true" /> {isAr ? "خط سير الرحلة" : "Trip route"}
      </p>
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-2" aria-label={isAr ? "مدن الرحلة بالترتيب" : "Trip cities in order"}>
        {cities.map((city, i) => {
          const edge = i === 0 || i === cities.length - 1;
          return (
            <li key={`${city}-${i}`} className="flex items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 h-8 px-3 rounded-full text-[13px] font-black ${
                  edge ? "bg-[#00736F] text-white shadow-sm" : "bg-white text-[#0F172A] border border-slate-200"
                }`}
              >
                {edge && <MapPin className="w-3.5 h-3.5" aria-hidden="true" />}
                {city}
              </span>
              {i < cities.length - 1 && <Arrow className="w-4 h-4 text-[#D96B27] shrink-0" aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/**
 * Admin field under «خط سير الرحلة», shown once the route of a saved trip is changed: why it changed.
 * The text goes into the notice sent to the trip's guide, its driver and every tourist with a booking still to come.
 */
export function RouteChangeNoteField({ value, onChange }: { value: string; onChange: (note: string) => void }) {
  const short = value.trim().length > 0 && value.trim().length < 5;
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3 space-y-2 text-right">
      <label htmlFor="route-change-note" className="flex items-center gap-2 text-xs font-black text-amber-900">
        <Route className="w-4 h-4" aria-hidden="true" />
        سبب تغيير مسار الرحلة <span className="text-red-600">*</span>
      </label>
      <textarea
        id="route-change-note"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={2}
        maxLength={500}
        placeholder="مثال: إغلاق الطريق الساحلي للصيانة، فتمر الرحلة عبر غريان بدلاً من الخمس."
        className={`w-full rounded-xl border bg-white px-3 py-2 text-xs leading-relaxed outline-none focus:ring-2 focus:ring-amber-300 ${short ? "border-red-300" : "border-amber-200"}`}
      />
      <p className="text-[11px] text-amber-800 leading-relaxed">
        عند الحفظ يصل إشعار «تم تغيير مسار الرحلة» مع هذا السبب إلى مرشد الرحلة وسائقها وكل سائح لديه حجز قادم.
      </p>
    </div>
  );
}
