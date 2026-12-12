import type { ReactNode } from "react";
import { LocateFixed, MapPin, Loader2 } from "lucide-react";
import { LIBYA_CITIES, type NearbyState } from "@/lib/nearby";

/**
 * The "near me" row under the filters of the hotels and restaurants pages: says where the list is measured from,
 * lets the tourist turn it off, change the place, or pick their city when the browser cannot locate them.
 */
export function NearbyBar({
  nearby,
  isAr,
  shown,
  widened,
  radiusKm,
  limited,
  what,
}: {
  nearby: NearbyState;
  isAr: boolean;
  shown: number; // places listed
  widened: boolean; // nothing within the radius: everything is listed, nearest first
  radiusKm: number;
  limited: boolean; // the radius applies (no city chosen, no search)
  what: { ar: string; en: string }; // "الفنادق" / "المطاعم"
}) {
  const { status, source, enabled, origin } = nearby;

  const cityPicker = (label: string) => (
    <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
      <span>{label}</span>
      <select
        value={source?.kind === "city" ? source.name : ""}
        onChange={(e) => e.target.value && nearby.chooseCity(e.target.value)}
        className="h-8 px-2 rounded-lg border border-slate-200 bg-white text-xs font-bold cursor-pointer"
      >
        <option value="">{isAr ? "اختر مدينتك…" : "Choose your city…"}</option>
        {LIBYA_CITIES.map((c) => (
          <option key={c.ar} value={c.ar}>
            {isAr ? c.ar : c.en}
          </option>
        ))}
      </select>
    </label>
  );

  let tone = "bg-teal-50 border-teal-200 text-teal-950";
  let body: ReactNode;

  if (status === "idle" || status === "locating") {
    body = (
      <span className="inline-flex items-center gap-2 font-bold">
        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
        {isAr ? `نحدد موقعك لنعرض لك ${what.ar} الأقرب إليك…` : `Finding your location to show the nearest ${what.en.toLowerCase()}…`}
      </span>
    );
  } else if (status === "denied" || status === "unsupported" || !origin) {
    tone = "bg-amber-50 border-amber-200 text-amber-950";
    body = (
      <>
        <span className="font-bold">
          {status === "denied"
            ? isAr ? "لم تسمح بمعرفة موقعك." : "Location permission was refused."
            : isAr ? "تعذر تحديد موقعك من المتصفح." : "Your browser could not share your location."}
        </span>
        {cityPicker(isAr ? `لنعرض ${what.ar} الأقرب إليك، اختر مدينتك:` : `To see the nearest ${what.en.toLowerCase()}, pick your city:`)}
        {status === "denied" ? null : (
          <button type="button" onClick={nearby.locate} className="text-xs font-black underline cursor-pointer">
            {isAr ? "حاول مجدداً" : "Try again"}
          </button>
        )}
      </>
    );
  } else if (!enabled) {
    tone = "bg-slate-50 border-slate-200 text-slate-800";
    body = (
      <>
        <span className="font-bold">{isAr ? `تُعرض ${what.ar} دون ترتيب حسب موقعك.` : `${what.en} are not ordered by your location.`}</span>
        <button
          type="button"
          onClick={() => nearby.setEnabled(true)}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#00736F] text-white text-xs font-black cursor-pointer"
        >
          <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
          {isAr ? "عرض الأقرب إليّ" : "Show nearest to me"}
        </button>
      </>
    );
  } else {
    const from = source?.kind === "city"
      ? isAr ? `من مدينة ${source.name}` : `from ${LIBYA_CITIES.find((c) => c.ar === source.name)?.en || source.name}`
      : isAr ? "من موقعك الحالي" : "from your current location";
    const summary = widened
      ? isAr
        ? `لا توجد ${what.ar} ضمن ${radiusKm} كم ${from}، فنعرض الأقرب فالأبعد.`
        : `No ${what.en.toLowerCase()} within ${radiusKm} km ${from}; showing the nearest first.`
      : limited
        ? isAr
          ? `${shown} ضمن ${radiusKm} كم ${from}، مرتبة من الأقرب.`
          : `${shown} within ${radiusKm} km ${from}, nearest first.`
        : isAr
          ? `مرتبة من الأقرب إليك (${from}).`
          : `Ordered nearest first (${from}).`;
    body = (
      <>
        <span className="inline-flex items-center gap-1.5 font-bold">
          <MapPin className="w-4 h-4 text-[#00736F]" aria-hidden="true" />
          {summary}
        </span>
        <span className="inline-flex flex-wrap items-center gap-2">
          {cityPicker(isAr ? "تغيير:" : "Change:")}
          {source?.kind === "city" && (
            <button type="button" onClick={nearby.locate} className="text-xs font-black underline cursor-pointer">
              {isAr ? "استخدم موقعي الحالي" : "Use my location"}
            </button>
          )}
          <button
            type="button"
            onClick={() => nearby.setEnabled(false)}
            className="h-8 px-3 rounded-lg bg-white border border-slate-200 text-xs font-black text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {isAr ? `عرض كل ${what.ar}` : `Show all ${what.en.toLowerCase()}`}
          </button>
        </span>
      </>
    );
  }

  return (
    <div role="status" className={`mt-2.5 px-3.5 py-2.5 rounded-2xl border text-xs flex flex-wrap items-center justify-between gap-2.5 ${tone}`}>
      {body}
    </div>
  );
}
