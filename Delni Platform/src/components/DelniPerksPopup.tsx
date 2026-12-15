import { useEffect, useMemo, useState } from "react";
import { BadgePercent, ChevronLeft, Loader2, LocateFixed, MapPin, Receipt, Smartphone, Store, X } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { distanceKm, formatDistance, placePosition, useNearby } from "@/lib/nearby";

export type PerkPlace = { id: string; name: string; city: string; photo: string; discountPct: number; mapsUrl?: string };

type Kind = "hotel" | "restaurant";

const COPY: Record<Kind, { image: string; ar: { title: string; where: string }; en: { title: string; where: string } }> = {
  hotel: {
    image: "/assets/ai_hotel.jpg",
    ar: { title: "خصومات حصرية في الفنادق الشريكة", where: "الفندق" },
    en: { title: "Exclusive discounts at partner hotels", where: "the hotel" },
  },
  restaurant: {
    image: "/assets/restaurant-libya.jpg",
    ar: { title: "خصومات حصرية في المطاعم والمقاهي الشريكة", where: "المطعم أو المقهى" },
    en: { title: "Exclusive discounts at partner restaurants & cafés", where: "the restaurant or café" },
  },
};

/**
 * The welcome offer shown when the hotels or restaurants page opens: every partner gives Delni users a discount.
 * It lists the places nearest to the visitor (their location, or the city they pick), nearest first, to browse and
 * open; the photo side shows the places in turn (and the one under the pointer). It appears every time the page is
 * opened and closes with ✕, the backdrop or Escape.
 */
export function DelniPerksPopup({
  kind,
  places,
  ready,
  onOpenPlace,
}: {
  kind: Kind;
  places: PerkPlace[];
  ready: boolean;
  onOpenPlace: (id: string) => void;
  /** @deprecated kept so older callers still compile */
  onShowDiscounts?: () => void;
}) {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";
  const [open, setOpen] = useState(false);

  // Every time the page opens, once the list has loaded
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => setOpen(true), 500);
    return () => clearTimeout(t);
  }, [ready]);

  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // The visitor's position is asked for when the window opens; the places are then ordered nearest first
  const nearby = useNearby(open);
  const origin = nearby.status === "ready" ? nearby.origin : null;
  const list = useMemo(() => {
    const withKm = places.map((p) => {
      const pos = origin ? placePosition(p.mapsUrl, p.city) : null;
      return { ...p, km: pos && origin ? distanceKm(origin, pos.at) : null, approx: pos?.approx ?? false };
    });
    return origin ? withKm.sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity)) : withKm.sort((a, b) => b.discountPct - a.discountPct);
  }, [places, origin]);
  const best = places.reduce((m, p) => Math.max(m, p.discountPct), 0);
  const partners = places.filter((p) => p.discountPct > 0).length;

  // The photo side shows the listed places one after the other, or the one under the pointer
  const [shown, setShown] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const slides = list.slice(0, 6);
  useEffect(() => {
    if (!open || slides.length < 2 || hover !== null) return;
    const t = setInterval(() => setShown((i) => (i + 1) % slides.length), 3000);
    return () => clearInterval(t);
  }, [open, slides.length, hover]);
  const current = hover ?? (slides.length ? shown % slides.length : 0);

  if (!open) return null;
  const copy = COPY[kind];
  const text = isAr ? copy.ar : copy.en;
  const steps = isAr
    ? [
        { icon: Store, t: `اختر ${text.where} المشارك من القائمة` },
        { icon: Smartphone, t: "اعرض حسابك في دلّني أو تذكرة رحلتك عند الدفع" },
        { icon: Receipt, t: "تحصل على الخصم مباشرة من فاتورتك" },
      ]
    : [
        { icon: Store, t: `Pick a participating place from the list` },
        { icon: Smartphone, t: "Show your Delni account or trip ticket when paying" },
        { icon: Receipt, t: "The discount comes off your bill straight away" },
      ];

  return (
    <div
      className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center sm:p-4 bg-[#0B1424]/70 backdrop-blur-sm animate-in fade-in duration-300"
      onClick={close}
      dir={dir}
      role="dialog"
      aria-modal="true"
      aria-labelledby="perks-title"
    >
      <div
        className="relative w-full sm:max-w-3xl max-h-[94vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl shadow-[0_40px_90px_-30px_rgba(0,0,0,0.65)] grid sm:grid-cols-[0.9fr_1.1fr] animate-in slide-in-from-bottom-8 sm:zoom-in-95 duration-500"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={close}
          aria-label={isAr ? "إغلاق" : "Close"}
          className="absolute top-3 end-3 z-10 w-10 h-10 rounded-full bg-white/95 hover:bg-white text-slate-800 grid place-items-center shadow-md cursor-pointer transition active:scale-95"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        {/* Visual side */}
        <div className="relative h-48 sm:h-auto min-h-full overflow-hidden bg-[#0B1424]">
          {slides.length ? (
            slides.map((p, i) => (
              <img key={p.id} src={p.photo} alt="" className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${i === current ? "opacity-100" : "opacity-0"}`} />
            ))
          ) : (
            <img src={copy.image} alt="" className="absolute inset-0 w-full h-full object-cover animate-ken-burns-a" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1424]/90 via-[#0B1424]/40 to-[#00736F]/30" />
          <div className="relative h-full flex flex-col justify-end p-5 sm:p-7 text-white">
            <div className="w-fit rounded-3xl bg-[#D96B27] px-5 py-4 shadow-[0_18px_40px_-16px_rgba(217,107,39,0.9)] animate-in zoom-in-50 duration-700">
              <div className="text-[11px] font-black opacity-90">{best > 0 ? (isAr ? "خصم يصل إلى" : "Up to") : isAr ? "خصومات" : "Discounts"}</div>
              <div className="text-5xl font-black leading-none tabular-nums" dir="ltr">
                {best > 0 ? `${best}%` : <BadgePercent className="w-12 h-12" aria-hidden="true" />}
              </div>
            </div>
            {slides[current] && (
              <p className="mt-3 text-base font-black drop-shadow" aria-live="polite">{slides[current].name}<span className="block text-xs font-bold text-white/80">{slides[current].city}</span></p>
            )}
            <p className="mt-2 text-xs font-bold text-white/80">
              {partners > 0
                ? isAr
                  ? partners === 1
                    ? "شريك واحد يقدّم خصماً لرواد دلّني"
                    : partners === 2
                      ? "شريكان يقدّمان خصماً لرواد دلّني"
                      : `${partners} ${partners <= 10 ? "شركاء" : "شريكاً"} يقدّمون خصماً لرواد دلّني`
                  : `${partners} partner${partners === 1 ? "" : "s"} offer${partners === 1 ? "s" : ""} a Delni discount`
                : isAr ? "لدى الشركاء المعتمدين في منصة دلّني" : "At Delni's approved partners"}
            </p>
          </div>
        </div>

        {/* Content side */}
        <div className="p-5 sm:p-7">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-black text-[#B4541A] bg-[#FFF4EC] px-3 py-1 rounded-full">
            <BadgePercent className="w-3.5 h-3.5" aria-hidden="true" />
            {isAr ? "عرض خاص لرواد دلّني" : "A Delni member perk"}
          </span>
          <h2 id="perks-title" className="mt-3 text-2xl sm:text-[28px] font-black text-[#0F172A] leading-tight tracking-tight">
            {text.title}
          </h2>

          <ol className="mt-5 space-y-3">
            {steps.map((s, i) => (
              <li key={i} className="flex items-center gap-3 animate-fade-up" style={{ animationDelay: `${200 + i * 90}ms` }}>
                <span className="w-9 h-9 shrink-0 rounded-xl bg-[#00736F]/10 text-[#00736F] grid place-items-center">
                  <s.icon className="w-4.5 h-4.5" aria-hidden="true" />
                </span>
                <span className="text-sm font-bold text-slate-700">{s.t}</span>
              </li>
            ))}
          </ol>

          <div className="mt-5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-black text-slate-500">{origin ? (isAr ? "الأقرب إليك" : "Nearest to you") : isAr ? "الشركاء" : "Partners"}</span>
              <span className="text-[11px] font-bold text-slate-500 inline-flex items-center gap-1">
                {nearby.status === "locating" || nearby.status === "idle" ? (
                  <><Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />{isAr ? "نحدد موقعك…" : "Locating…"}</>
                ) : origin ? (
                  <><LocateFixed className="w-3 h-3 text-[#00736F]" aria-hidden="true" />{nearby.source?.kind === "city" ? (isAr ? `من ${nearby.source.name}` : `From ${nearby.source.name}`) : isAr ? "حسب موقعك" : "From your location"}</>
                ) : null}
              </span>
            </div>
            <ul className="space-y-1.5 max-h-60 overflow-y-auto pe-1" onMouseLeave={() => setHover(null)}>
              {list.map((p, i) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onMouseEnter={() => i < slides.length && setHover(i)}
                    onFocus={() => i < slides.length && setHover(i)}
                    onClick={() => {
                      close();
                      onOpenPlace(p.id);
                    }}
                    className={`w-full flex items-center gap-3 p-2 rounded-2xl border transition text-start cursor-pointer ${i === current && i < slides.length ? "border-[#00736F]/50 bg-[#00736F]/[0.04]" : "border-slate-200 hover:border-[#00736F]/40"}`}
                  >
                    <img src={p.photo} alt="" className="w-12 h-12 rounded-xl object-cover bg-slate-100 shrink-0" />
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-black text-slate-800 truncate">{p.name}</span>
                      <span className="text-[11px] font-bold text-slate-500 inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" aria-hidden="true" />
                        {p.city}
                        {p.km !== null && <span className="text-[#00736F]" dir="ltr">· {p.approx && p.km < 1 ? (isAr ? "مدينتك" : "your city") : formatDistance(p.km, p.approx, isAr)}</span>}
                      </span>
                    </span>
                    {p.discountPct > 0 && (
                      <span className="shrink-0 text-xs font-black text-white bg-[#D96B27] px-2.5 py-1 rounded-full tabular-nums">
                        {isAr ? `خصم ${p.discountPct}%` : `${p.discountPct}% off`}
                      </span>
                    )}
                    <ChevronLeft className={`w-4 h-4 text-slate-400 shrink-0 ${isAr ? "" : "rotate-180"}`} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
