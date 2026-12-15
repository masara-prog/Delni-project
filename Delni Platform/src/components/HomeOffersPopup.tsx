import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BadgePercent, CalendarDays, ChevronLeft, ChevronRight, MapPin, Ticket, X } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { apiGetDailyOffers, apiGetWeeklyOffers } from "@/lib/api";
import { apiGetEvents, eventDates } from "@/lib/events";

/** One offer shown in the window: a trip offer or an event with a Delni discount. */
type Offer = {
  key: string;
  kindAr: string;
  kindEn: string;
  title: string;
  place: string;
  image: string;
  discount: number;
  price: number | null; // after the discount, in LYD
  oldPrice: number | null;
  when: string;
  to: string;
  search?: Record<string, string>;
};

const FALLBACK = "/assets/libya/sabratha-theatre.jpg";

function tripOffer(o: any, kind: "daily" | "weekly"): Offer {
  const discount = Number(o.discount_percentage) || 0;
  const base = Number(o.seat_per_price) || 0;
  const tripId = String(o[kind === "daily" ? "daily_trip_id" : "weekly_trip_id"] ?? "");
  return {
    key: `${kind}-${o.offer_daily_id ?? o.offer_weekly_id ?? tripId}`,
    kindAr: kind === "daily" ? "عرض رحلة يومية" : "عرض رحلة متعددة الأيام",
    kindEn: kind === "daily" ? "Day trip offer" : "Multi-day trip offer",
    title: String(o.trip_title || o.offer_title || ""),
    place: String(o.departure_city || ""),
    image: String(o.offer_image_url || o.trip_photo || FALLBACK),
    discount,
    price: base > 0 ? Math.round(base * (1 - discount / 100)) : null,
    oldPrice: base > 0 && discount > 0 ? base : null,
    when: o.end_date ? String(o.end_date).slice(0, 10) : "",
    to: "/trips",
    search: tripId ? { trip: tripId } : undefined,
  };
}

/**
 * Opens on the home page with the running offers: trip offers made by the admin and events that give Delni users
 * a discount. One offer at a time, moving on every few seconds; closes with ✕, the backdrop or Escape.
 * Nothing opens when there is no running offer.
 */
export function HomeOffersPopup() {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";
  const [offers, setOffers] = useState<Offer[]>([]);
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const paused = useRef(false);

  useEffect(() => {
    let alive = true;
    Promise.all([apiGetDailyOffers(), apiGetWeeklyOffers(), apiGetEvents()]).then(([daily, weekly, events]) => {
      if (!alive) return;
      const list: Offer[] = [
        ...weekly.filter((o: any) => o.trip_is_active !== false).map((o: any) => tripOffer(o, "weekly")),
        ...daily.filter((o: any) => o.trip_is_active !== false).map((o: any) => tripOffer(o, "daily")),
        ...(events ?? [])
          .filter((e) => (e.discount_percentage ?? 0) > 0)
          .map((e) => ({
            key: `event-${e.event_id}`,
            kindAr: "فعالية",
            kindEn: "Event",
            title: e.title,
            place: `${e.venue_name} · ${e.city}`,
            image: e.cover_image || FALLBACK,
            discount: e.discount_percentage ?? 0,
            price: e.sells_tickets && e.min_price !== null && e.min_price > 0 ? e.min_price : null,
            oldPrice: null,
            when: eventDates(e, isAr),
            to: "/events",
            search: { open: String(e.event_id) },
          })),
      ];
      setOffers(list);
      if (list.length) setTimeout(() => alive && setOpen(true), 900);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!open || offers.length < 2) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => !paused.current && setI((x) => (x + 1) % offers.length), 4500);
    return () => clearInterval(t);
  }, [open, offers.length]);

  if (!open || offers.length === 0) return null;
  const o = offers[i % offers.length];
  const go = (step: number) => setI((x) => (x + step + offers.length) % offers.length);

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4" dir={dir} role="dialog" aria-modal="true" aria-label={isAr ? "عروض دلّني" : "Delni offers"}>
      <div className="absolute inset-0 bg-[#0B1424]/60 backdrop-blur-sm animate-[overlay-in_200ms_ease-out]" onClick={() => setOpen(false)} />
      <div
        className="relative w-full max-w-3xl bg-white rounded-[28px] overflow-hidden shadow-2xl grid md:grid-cols-2 animate-[dialog-in_260ms_cubic-bezier(0.2,0.8,0.2,1)]"
        onMouseEnter={() => (paused.current = true)}
        onMouseLeave={() => (paused.current = false)}
      >
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label={isAr ? "إغلاق" : "Close"}
          className="absolute top-3 end-3 z-10 w-9 h-9 rounded-full bg-white/90 hover:bg-white shadow grid place-items-center cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        {/* Photo of the offer */}
        <div className="relative h-56 md:h-auto md:min-h-[380px] bg-slate-900 overflow-hidden">
          {offers.map((x, k) => (
            <img
              key={x.key}
              src={x.image}
              alt=""
              onError={(e) => ((e.currentTarget as HTMLImageElement).src = FALLBACK)}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${k === i % offers.length ? "opacity-100 animate-ken-burns-a" : "opacity-0"}`}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          {o.discount > 0 && (
            <div className="absolute bottom-4 start-4 rounded-2xl bg-[#D96B27] text-white px-4 py-2 shadow-lg">
              <p className="text-[11px] font-bold opacity-90">{isAr ? "خصم" : "Save"}</p>
              <p className="text-3xl font-black leading-none tabular-nums">{o.discount}%</p>
            </div>
          )}
        </div>

        {/* Details */}
        <div className="p-6 sm:p-7 flex flex-col">
          <span className="self-start inline-flex items-center gap-1.5 text-[11px] font-black text-[#B4541A] bg-[#FFF4EC] px-3 py-1 rounded-full">
            <BadgePercent className="w-3.5 h-3.5" aria-hidden="true" />
            {isAr ? "عروض دلّني الآن" : "Delni offers now"}
          </span>
          <p className="mt-4 text-xs font-bold text-[#00736F]">{isAr ? o.kindAr : o.kindEn}</p>
          <h2 key={o.key} className="mt-1 text-2xl font-black text-[#0F172A] leading-snug animate-fade-up">{o.title}</h2>
          <div className="mt-3 space-y-1.5 text-[13px] text-slate-600">
            {o.place && (
              <p className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#00736F] shrink-0" aria-hidden="true" />
                {o.place}
              </p>
            )}
            {o.when && (
              <p className="flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5 text-[#00736F] shrink-0" aria-hidden="true" />
                {o.to === "/trips" ? (isAr ? `العرض ساري حتى ${o.when}` : `Offer runs until ${o.when}`) : o.when}
              </p>
            )}
          </div>
          {o.price !== null && (
            <p className="mt-4 flex items-baseline gap-2">
              <span className="text-[11px] font-bold text-slate-500">{o.to === "/trips" ? (isAr ? "للمقعد" : "per seat") : isAr ? "تذاكر من" : "from"}</span>
              <span className="text-2xl font-black text-[#00736F] tabular-nums">{o.price} {isAr ? "د.ل" : "LYD"}</span>
              {o.oldPrice !== null && <span className="text-sm text-slate-400 line-through tabular-nums">{o.oldPrice}</span>}
            </p>
          )}

          <div className="mt-auto pt-6 flex flex-wrap items-center gap-2">
            <Link
              to={o.to as any}
              search={o.search as any}
              onClick={() => setOpen(false)}
              className="press h-11 px-5 rounded-full bg-[#D96B27] hover:bg-[#C45C1C] text-white text-sm font-black inline-flex items-center gap-2 transition-colors"
            >
              <Ticket className="w-4 h-4" aria-hidden="true" />
              {isAr ? "احجز الآن" : "Book now"}
            </Link>
            <Link
              to={o.to as any}
              onClick={() => setOpen(false)}
              className="h-11 px-5 rounded-full bg-slate-100 hover:bg-slate-200 text-[#0F172A] text-sm font-black inline-flex items-center transition-colors"
            >
              {o.to === "/trips" ? (isAr ? "كل الرحلات" : "All trips") : isAr ? "كل الفعاليات" : "All events"}
            </Link>
          </div>

          {offers.length > 1 && (
            <div className="mt-5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                {offers.map((x, k) => (
                  <button
                    key={x.key}
                    type="button"
                    onClick={() => setI(k)}
                    aria-label={`${k + 1}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${k === i % offers.length ? "w-6 bg-[#00736F]" : "w-2 bg-slate-300"}`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => go(-1)} aria-label={isAr ? "السابق" : "Previous"} className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 grid place-items-center cursor-pointer">
                  {isAr ? <ChevronRight className="w-4 h-4" aria-hidden="true" /> : <ChevronLeft className="w-4 h-4" aria-hidden="true" />}
                </button>
                <button type="button" onClick={() => go(1)} aria-label={isAr ? "التالي" : "Next"} className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 grid place-items-center cursor-pointer">
                  {isAr ? <ChevronLeft className="w-4 h-4" aria-hidden="true" /> : <ChevronRight className="w-4 h-4" aria-hidden="true" />}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
