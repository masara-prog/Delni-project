import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { BadgePercent, BedDouble, CalendarDays, ChevronLeft, ChevronRight, Clock, MapPin, Megaphone, ShoppingBag, Star, Ticket, UtensilsCrossed, X } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { apiGetDailyOffers, apiGetHotels, apiGetMalls, apiGetRestaurants, apiGetWeeklyOffers } from "@/lib/api";
import { hoursLabel, mapMall } from "@/lib/malls";
import { apiGetEvents, eventDates } from "@/lib/events";
import { distanceKm, formatDistance, placePosition, type LatLng } from "@/lib/nearby";

/** One ad card: a trip offer, an event with a Delni discount, or a hotel / restaurant / mall discount */
export type OfferAd = {
  key: string;
  kind: "trip" | "hotel" | "restaurant" | "mall" | "event";
  title: string;
  place: string;
  image: string;
  discount: number;
  /** Page that shows the full details, and its search (e.g. { open: id }) */
  to: string;
  search: Record<string, string>;
  /** "Near the trip" / "Near you" line, when the place is close */
  nearAr?: string;
  nearEn?: string;
  mapsUrl?: string;
  /** Extra details on the card: a dated / starred line, a short description and a price */
  detailAr?: string;
  detailEn?: string;
  detailIcon?: "calendar" | "star" | "clock";
  blurb?: string;
  price?: number | null;
  oldPrice?: number | null;
  unitAr?: string;
  unitEn?: string;
  ctaAr?: string;
  ctaEn?: string;
};

const PROPERTY_TYPE: Record<string, string> = { hotel: "فندق", resort: "منتجع سياحي", apartment: "شقق فندقية", heritage: "مخيم صحراوي" };
const oneLine = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim();

const SNOOZE_MS = 5 * 60 * 1000; // a closed ad comes back after five minutes
const FIRST_DELAY = 2200;
const STEP_DELAY = 900; // the cards come up one after another
const ROTATE_EVERY = 5000; // one card at a time: it changes to the next ad on its own
const LEAVE_MS = 420;
const SNOOZE_KEY = "delni_ad_snoozed";

const KIND_LABEL: Record<OfferAd["kind"], { ar: string; en: string; icon: typeof BedDouble; tone: string }> = {
  trip: { ar: "عرض رحلة", en: "Trip offer", icon: BadgePercent, tone: "text-[#00736F] bg-[#00736F]/10" },
  hotel: { ar: "خصم فندق", en: "Hotel deal", icon: BedDouble, tone: "text-sky-700 bg-sky-50" },
  restaurant: { ar: "خصم مطعم", en: "Dining deal", icon: UtensilsCrossed, tone: "text-rose-700 bg-rose-50" },
  mall: { ar: "مول ومركز تجاري", en: "Shopping mall", icon: ShoppingBag, tone: "text-violet-700 bg-violet-50" },
  event: { ar: "فعالية", en: "Event", icon: Megaphone, tone: "text-amber-700 bg-amber-50" },
};

/* Ads a page adds for its own context (a trip's nearby places), shown before the others */
let contextAds: OfferAd[] = [];
const CONTEXT_EVENT = "delni:context-ads";
export function setContextAds(ads: OfferAd[]) {
  contextAds = ads;
  if (typeof window !== "undefined") window.dispatchEvent(new Event(CONTEXT_EVENT));
}

function readSnoozed(): Record<string, number> {
  try {
    const all = JSON.parse(localStorage.getItem(SNOOZE_KEY) || "{}") as Record<string, number>;
    const now = Date.now();
    return Object.fromEntries(Object.entries(all).filter(([, until]) => until > now));
  } catch {
    return {};
  }
}
function snooze(key: string) {
  try {
    const all = readSnoozed();
    all[key] = Date.now() + SNOOZE_MS;
    localStorage.setItem(SNOOZE_KEY, JSON.stringify(all));
  } catch {}
}

const tripAd = (o: any, kind: "daily" | "weekly"): OfferAd => {
  const tripId = String(o[kind === "daily" ? "daily_trip_id" : "weekly_trip_id"] ?? "");
  const discount = Number(o.discount_percentage) || 0;
  const base = Number(o.seat_per_price) || 0;
  const until = o.end_date ? String(o.end_date).slice(0, 10) : "";
  return {
    detailAr: `${kind === "daily" ? "رحلة يومية" : "رحلة متعددة الأيام"}${until ? ` · العرض ساري حتى ${until}` : ""}`,
    detailEn: `${kind === "daily" ? "Day trip" : "Multi-day trip"}${until ? ` · until ${until}` : ""}`,
    detailIcon: "calendar",
    blurb: oneLine(o.description),
    price: base > 0 ? Math.round(base * (1 - discount / 100)) : null,
    oldPrice: base > 0 && discount > 0 ? base : null,
    unitAr: "للمقعد",
    unitEn: "per seat",
    ctaAr: "احجز الآن",
    ctaEn: "Book now",
    key: `trip-${kind}-${o.offer_daily_id ?? o.offer_weekly_id ?? tripId}`,
    kind: "trip",
    title: String(o.trip_title || o.offer_title || ""),
    place: String(o.departure_city || ""),
    image: String(o.offer_image_url || o.trip_photo || "/assets/libya/sabratha-theatre.jpg"),
    discount: Number(o.discount_percentage) || 0,
    to: "/trips",
    search: tripId ? { trip: tripId } : {},
  };
};

/** Every running offer and discount on the platform */
async function loadAds(): Promise<OfferAd[]> {
  const [daily, weekly, events, hotels, restaurants, malls] = await Promise.all([
    apiGetDailyOffers().catch(() => []),
    apiGetWeeklyOffers().catch(() => []),
    apiGetEvents().catch(() => []),
    apiGetHotels().catch(() => []),
    apiGetRestaurants().catch(() => []),
    apiGetMalls().catch(() => []),
  ]);
  const live = (x: any) => String(x?.partnership_status || "") !== "موقوف" && Number(x?.discount_percentage) > 0;
  return [
    ...weekly.filter((o: any) => o.trip_is_active !== false).map((o: any) => tripAd(o, "weekly")),
    ...daily.filter((o: any) => o.trip_is_active !== false).map((o: any) => tripAd(o, "daily")),
    ...(events ?? [])
      .filter((e) => (e.discount_percentage ?? 0) > 0 && !e.ended)
      .map((e): OfferAd => ({
        key: `event-${e.event_id}`,
        kind: "event",
        title: e.title,
        place: [e.venue_name, e.city].filter(Boolean).join(" · "),
        image: e.cover_image || "/assets/libya/sabratha-theatre.jpg",
        discount: Number(e.discount_percentage) || 0,
        to: "/events",
        search: { open: String(e.event_id) },
        mapsUrl: e.google_maps_url || "",
        detailAr: eventDates(e, true),
        detailEn: eventDates(e, false),
        detailIcon: "calendar",
        blurb: oneLine(e.description),
        price: e.sells_tickets && e.min_price ? e.min_price : null,
        unitAr: "تذاكر من",
        unitEn: "tickets from",
        ctaAr: e.sells_tickets ? "احجز تذكرتك" : "التفاصيل",
        ctaEn: e.sells_tickets ? "Get tickets" : "Details",
      })),
    ...hotels.filter(live).map((h: any): OfferAd => ({
      key: `hotel-${h.hotel_id}`,
      kind: "hotel",
      title: h.hotel_name,
      place: h.city,
      image: h.hotel_photo_1 || "/assets/ai_hotel.jpg",
      discount: Number(h.discount_percentage),
      to: "/hotels",
      search: { open: String(h.hotel_id) },
      mapsUrl: h.google_maps_url || "",
      detailAr: [Number(h.star_rating) > 0 ? "★".repeat(Number(h.star_rating)) : "", PROPERTY_TYPE[h.property_type] || ""].filter(Boolean).join(" · "),
      detailEn: [Number(h.star_rating) > 0 ? "★".repeat(Number(h.star_rating)) : "", h.property_type || ""].filter(Boolean).join(" · "),
      detailIcon: "star",
      blurb: oneLine(h.description),
      ctaAr: "عرض الفندق",
      ctaEn: "View hotel",
    })),
    ...restaurants.filter(live).map((r: any): OfferAd => ({
      key: `restaurant-${r.facility_id}`,
      kind: "restaurant",
      title: r.facility_name,
      place: r.city,
      image: r.facility_image_1 || "/assets/restaurant-libya.jpg",
      discount: Number(r.discount_percentage),
      to: "/restaurants",
      search: { open: String(r.facility_id) },
      mapsUrl: r.google_maps_url || "",
      detailAr: [oneLine(r.facility_type), oneLine(r.working_hours)].filter(Boolean).join(" · "),
      detailEn: [oneLine(r.facility_type), oneLine(r.working_hours)].filter(Boolean).join(" · "),
      detailIcon: "clock",
      blurb: oneLine(r.description),
      ctaAr: "عرض المطعم",
      ctaEn: "View place",
    })),
    // Malls have no discount: they are shown by how near they are to the tourist
    ...malls
      .filter((m: any) => String(m?.partnership_status || "") !== "موقوف")
      .map((raw: any): OfferAd => {
        const m = mapMall(raw);
        return {
          key: `mall-${m.id}`,
          kind: "mall",
          title: m.name,
          place: m.city,
          image: m.photos[0] || "/assets/dest-tripoli.jpg",
          discount: 0,
          to: "/malls",
          search: { open: String(m.id) },
          mapsUrl: m.mapsUrl || "",
          detailAr: [hoursLabel(m, true), m.storesCount ? `${m.storesCount} محلاً` : ""].filter(Boolean).join(" · "),
          detailEn: [hoursLabel(m, false), m.storesCount ? `${m.storesCount} stores` : ""].filter(Boolean).join(" · "),
          detailIcon: "clock",
          blurb: oneLine(m.description),
          ctaAr: "عرض المول",
          ctaEn: "View mall",
        };
      }),
  ].filter((a) => a.title);
}

/** The position the tourist already chose on a "nearby" page (GPS or a city); never asks for it by itself */
function savedPosition(): LatLng | null {
  try {
    const s = JSON.parse(sessionStorage.getItem("dalni_my_location") || "null");
    return s && Number.isFinite(s.lat) && Number.isFinite(s.lng) ? { lat: s.lat, lng: s.lng } : null;
  } catch {
    return null;
  }
}

const NEAR_YOU_KM = 30;
// Each page shows only its own ads (hotel deals on the hotels page, and so on); the home page shows them all.
// The trips page also shows the places near the trip being viewed. Other pages show none.
const PAGE_KIND: Record<string, OfferAd["kind"]> = { "/hotels": "hotel", "/restaurants": "restaurant", "/malls": "mall", "/events": "event", "/trips": "trip" };
const HIDDEN = /^\/(dashboard|auth|login|signup|events\/(checkin|request))/;

/**
 * Offers and discounts as ONE card in the bottom right corner of the public pages that keeps changing to the next ad
 * (a progress bar shows when; arrows, dots and a counter let the tourist move through them; the pointer pauses it). Each page shows its own kind;
 * the home page shows every discounted offer. A click opens the offer's details; ✕ hides that card for five minutes,
 * then it comes back. On the trips page the places near the open trip come first; elsewhere places near the tourist.
 */
export function OfferAds() {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname }).replace(/(.)\/+$/, "$1");
  const pageKind = PAGE_KIND[pathname];
  const hidden = HIDDEN.test(pathname) || (pathname !== "/" && !pageKind);

  const [ads, setAds] = useState<OfferAd[]>([]);
  // A details window (hotel, restaurant, mall…) locks the page's scrolling while it is open: the ad steps aside
  // so it never covers the window, and comes back when it closes
  const [modalOpen, setModalOpen] = useState(false);
  useEffect(() => {
    // Hidden while a details window is open, or while a search box shows its suggestions (data-suggest on <body>)
    const check = () => setModalOpen(document.body.style.overflow === "hidden" || document.body.hasAttribute("data-suggest"));
    check();
    const mo = new MutationObserver(check);
    mo.observe(document.body, { attributes: true, attributeFilter: ["style", "data-suggest"] });
    return () => mo.disconnect();
  }, []);
  const [context, setContext] = useState<OfferAd[]>(contextAds);
  const [snoozed, setSnoozed] = useState<Record<string, number>>({});
  const [revealed, setRevealed] = useState(0);
  const [origin, setOrigin] = useState<LatLng | null>(null);

  useEffect(() => {
    let alive = true;
    loadAds().then((list) => alive && setAds(list));
    setSnoozed(readSnoozed());
    setOrigin(savedPosition());
    const onContext = () => setContext(contextAds);
    window.addEventListener(CONTEXT_EVENT, onContext);
    // Snoozed cards come back once their five minutes are over
    const tick = setInterval(() => {
      setSnoozed(readSnoozed());
      setOrigin(savedPosition());
    }, 20000);
    return () => {
      alive = false;
      window.removeEventListener(CONTEXT_EVENT, onContext);
      clearInterval(tick);
    };
  }, []);

  // A new page: the cards come in again, one after another
  useEffect(() => {
    setRevealed(0);
  }, [pathname]);

  const ordered = useMemo(() => {
    const seen = new Set<string>();
    // The home page shows the discounts, and the malls too (those near the tourist, see below)
    const forPage = pageKind ? ads.filter((a) => a.kind === pageKind) : ads.filter((a) => a.discount > 0 || a.kind === "mall");
    const withDistance = forPage.map((a) => {
      if (!origin || !a.mapsUrl) return { a, km: Infinity };
      const pos = placePosition(a.mapsUrl, a.place);
      if (!pos) return { a, km: Infinity };
      const km = distanceKm(origin, pos.at);
      return km <= NEAR_YOU_KM
        ? { a: { ...a, nearAr: `قريب منك · ${formatDistance(km, pos.approx, true)}`, nearEn: `Near you · ${formatDistance(km, pos.approx, false)}` }, km }
        : { a, km };
    });
    // Places near the tourist first (nearest first), then the biggest discounts
    const rest = withDistance
      // On the home page a mall is an ad only when it is near the tourist (it has no discount to show)
      .filter((x) => pageKind || x.a.kind !== "mall" || x.km <= NEAR_YOU_KM)
      .sort((x, y) => x.km - y.km || y.a.discount - x.a.discount)
      .map((x) => x.a);
    const nearTrip = pageKind === "trip" ? context : [];
    return [...nearTrip, ...rest].filter((a) => !snoozed[a.key] && !seen.has(a.key) && (seen.add(a.key), true));
  }, [ads, context, origin, pageKind, snoozed]);

  // One card at a time (the user asked for a single changing box instead of a stack)
  const slots = 1;
  const [hover, setHover] = useState(false);

  // The order the cards take turns in: kept across updates, new ads join at the end, closed ones leave
  const [queue, setQueue] = useState<string[]>([]);
  useEffect(() => {
    setQueue((q) => {
      const keys = ordered.map((a) => a.key);
      const kept = q.filter((k) => keys.includes(k));
      return [...kept, ...keys.filter((k) => !kept.includes(k))];
    });
  }, [ordered]);
  const byKey = useMemo(() => new Map(ordered.map((a) => [a.key, a])), [ordered]);
  const shown = queue
    .slice(0, Math.min(revealed, slots))
    .map((k) => byKey.get(k))
    .filter((a): a is OfferAd => !!a);

  useEffect(() => {
    if (hidden || revealed >= Math.min(ordered.length, slots)) return;
    const t = setTimeout(() => setRevealed((n) => n + 1), revealed === 0 ? FIRST_DELAY : STEP_DELAY);
    return () => clearTimeout(t);
  }, [hidden, revealed, ordered.length, slots]);

  // Taking turns: the top card leaves, the others move up, the next ad comes in at the bottom; the one that left
  // comes back later from the bottom. Paused while the pointer is on a card, and off for reduced motion.
  const [leaving, setLeaving] = useState<string | null>(null);
  const paused = useRef(false);
  const cardEls = useRef(new Map<string, HTMLElement>());
  const before = useRef(new Map<string, number>());
  const rotating = !hidden && queue.length > slots && revealed >= slots;
  useEffect(() => {
    if (!rotating || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let leaveTimer = 0;
    const t = window.setInterval(() => {
      if (paused.current || document.hidden) return;
      setLeaving(queue[0] ?? null);
      leaveTimer = window.setTimeout(() => {
        before.current = new Map([...cardEls.current].map(([k, el]) => [k, el.getBoundingClientRect().top]));
        setQueue((q) => {
          const visible = q.slice(0, slots);
          const waiting = q.slice(slots);
          if (!waiting.length) return q;
          return [waiting[0], ...visible.slice(0, -1), ...waiting.slice(1), visible[visible.length - 1]];
        });
        setLeaving(null);
      }, LEAVE_MS);
    }, ROTATE_EVERY);
    return () => {
      clearInterval(t);
      clearTimeout(leaveTimer);
    };
  }, [rotating, slots, queue]);

  // Arrows and dots: move to another ad at once (the timer starts again from there)
  const step = (by: number) => {
    setLeaving(null);
    setQueue((q) => (q.length < 2 ? q : by > 0 ? [...q.slice(1), q[0]] : [q[q.length - 1], ...q.slice(0, -1)]));
  };
  const goTo = (key: string) => setQueue((q) => {
    const i = q.indexOf(key);
    return i <= 0 ? q : [...q.slice(i), ...q.slice(0, i)];
  });

  // The cards that stay glide to their new places (from where they were before the turn)
  useLayoutEffect(() => {
    const was = before.current;
    if (!was.size) return;
    before.current = new Map();
    cardEls.current.forEach((el, k) => {
      const from = was.get(k);
      if (from === undefined) return;
      const dy = from - el.getBoundingClientRect().top;
      if (Math.abs(dy) > 1) el.animate([{ transform: `translateY(${dy}px)` }, { transform: "translateY(0)" }], { duration: 480, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
    });
  }, [queue]);

  if (hidden || modalOpen || shown.length === 0) return null;

  const close = (key: string) => {
    snooze(key);
    setSnoozed(readSnoozed());
  };
  const open = (ad: OfferAd) => {
    close(ad.key);
    // Already on that page: reload it so it opens the item; otherwise move there inside the app
    if (pathname === ad.to) {
      window.location.assign(`${ad.to}?${new URLSearchParams(ad.search).toString()}`);
    } else {
      navigate({ to: ad.to as any, search: ad.search as any });
    }
  };

  return (
    <aside
      className="offer-ads fixed right-3 sm:right-4 bottom-4 z-[120] flex flex-col-reverse gap-2.5 w-[320px] max-w-[calc(100vw-1.5rem)] pointer-events-none"
      dir={isAr ? "rtl" : "ltr"}
      aria-label={isAr ? "عروض وخصومات دلّني" : "Delni offers"}
    >
      {shown.map((ad) => {
        const look = KIND_LABEL[ad.kind];
        const Icon = look.icon;
        const DetailIcon = ad.detailIcon === "star" ? Star : ad.detailIcon === "clock" ? Clock : CalendarDays;
        const detail = isAr ? ad.detailAr : ad.detailEn;
        const Arrow = isAr ? ChevronLeft : ChevronRight;
        return (
          <div
            key={ad.key}
            ref={(el) => {
              if (el) cardEls.current.set(ad.key, el);
              else cardEls.current.delete(ad.key);
            }}
            onMouseEnter={() => {
              paused.current = true;
              setHover(true);
            }}
            onMouseLeave={() => {
              paused.current = false;
              setHover(false);
            }}
            role="button"
            tabIndex={0}
            onClick={() => open(ad)}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), open(ad))}
            className={`${leaving === ad.key ? "offer-ad-leave" : "offer-ad"} pointer-events-auto group relative shrink-0 rounded-[22px] bg-white border border-slate-200/80 shadow-[0_18px_40px_-16px_rgba(15,23,42,0.45)] overflow-hidden cursor-pointer text-start hover:shadow-[0_22px_48px_-16px_rgba(0,115,111,0.5)] hover:-translate-y-0.5 transition-all outline-none focus-visible:ring-4 focus-visible:ring-[#00736F]/30`}
          >
            {/* Photo, with the kind and the discount on it */}
            <div className="relative h-36 bg-slate-900 overflow-hidden">
              <img
                src={ad.image}
                alt=""
                loading="lazy"
                onError={(e) => ((e.currentTarget as HTMLImageElement).style.visibility = "hidden")}
                className="w-full h-full object-cover group-hover:scale-[1.06] transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />
              {/* Time until the next ad (paused under the pointer) */}
              {queue.length > 1 && (
                <span className="absolute top-0 inset-x-0 h-1 bg-white/25" aria-hidden="true">
                  <span
                    key={ad.key}
                    className="block h-full bg-[#D96B27] offer-ad-progress"
                    style={{ animationDuration: `${ROTATE_EVERY}ms`, animationPlayState: hover ? "paused" : "running" }}
                  />
                </span>
              )}
              {queue.length > 1 && (
                <div className="absolute bottom-2.5 end-2.5 flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <button type="button" onClick={() => step(-1)} aria-label={isAr ? "الإعلان السابق" : "Previous"} className="w-7 h-7 rounded-full bg-white/90 hover:bg-white text-slate-700 grid place-items-center shadow cursor-pointer">
                    {isAr ? <ChevronRight className="w-4 h-4" aria-hidden="true" /> : <ChevronLeft className="w-4 h-4" aria-hidden="true" />}
                  </button>
                  <span className="h-7 px-2 rounded-full bg-black/45 text-white text-[11px] font-black grid place-items-center tabular-nums backdrop-blur" dir="ltr">
                    {ordered.findIndex((a) => a.key === ad.key) + 1} / {ordered.length}
                  </span>
                  <button type="button" onClick={() => step(1)} aria-label={isAr ? "الإعلان التالي" : "Next"} className="w-7 h-7 rounded-full bg-white/90 hover:bg-white text-slate-700 grid place-items-center shadow cursor-pointer">
                    {isAr ? <ChevronLeft className="w-4 h-4" aria-hidden="true" /> : <ChevronRight className="w-4 h-4" aria-hidden="true" />}
                  </button>
                </div>
              )}
              <span className={`absolute top-2.5 start-2.5 inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-1 rounded-full bg-white/95 shadow-sm ${look.tone.split(" ")[0]}`}>
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {isAr ? look.ar : look.en}
              </span>
              {ad.discount > 0 && (
                <span className="absolute bottom-2.5 start-2.5 rounded-xl bg-[#D96B27] text-white px-2.5 py-1 shadow-lg leading-none">
                  <span className="block text-[9.5px] font-bold opacity-90">{isAr ? "خصم" : "Save"}</span>
                  <span className="block text-xl font-black tabular-nums">{ad.discount}%</span>
                </span>
              )}
            </div>

            {/* Details */}
            <div className="p-3.5 pt-3">
              <h3 className="text-[15px] font-black text-[#0F172A] leading-snug line-clamp-2">{ad.title}</h3>
              <p className="mt-1.5 flex items-center gap-1 text-[12px] font-semibold text-slate-500 min-w-0">
                <MapPin className={`w-3.5 h-3.5 shrink-0 ${ad.nearAr ? "text-emerald-600" : "text-[#00736F]"}`} aria-hidden="true" />
                <span className={`truncate ${ad.nearAr ? "text-emerald-700 font-black" : ""}`}>{ad.nearAr ? (isAr ? ad.nearAr : ad.nearEn) : ad.place}</span>
              </p>
              {detail && (
                <p className="mt-1 flex items-center gap-1 text-[12px] font-semibold text-slate-500 min-w-0">
                  <DetailIcon className={`w-3.5 h-3.5 shrink-0 ${ad.detailIcon === "star" ? "text-amber-500" : "text-[#00736F]"}`} aria-hidden="true" />
                  <span className={`truncate ${ad.detailIcon === "star" ? "text-amber-600" : ""}`}>{detail}</span>
                </p>
              )}
              {ad.blurb && <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-500 line-clamp-2">{ad.blurb}</p>}

              <div className="mt-3 flex items-end justify-between gap-2">
                {ad.price ? (
                  <p className="flex items-baseline gap-1.5 min-w-0">
                    <span className="text-[10.5px] font-bold text-slate-500">{isAr ? ad.unitAr : ad.unitEn}</span>
                    <span className="text-lg font-black text-[#00736F] tabular-nums">{ad.price} {isAr ? "د.ل" : "LYD"}</span>
                    {ad.oldPrice ? <span className="text-xs text-slate-400 line-through tabular-nums">{ad.oldPrice}</span> : null}
                  </p>
                ) : (
                  <span className="text-[11px] font-bold text-slate-400">{ad.kind === "mall" ? (isAr ? "مول قريب منك" : "A mall near you") : isAr ? "عرض حصري لرواد دلّني" : "Delni members deal"}</span>
                )}
                <span className="shrink-0 inline-flex items-center gap-1 h-8 px-3.5 rounded-full bg-[#D96B27] group-hover:bg-[#C45C1C] text-white text-[12px] font-black transition-colors">
                  {isAr ? ad.ctaAr || "التفاصيل" : ad.ctaEn || "Details"}
                  <Arrow className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
            </div>

            {queue.length > 1 && (
              <div className="flex justify-center gap-1 pb-2.5 -mt-1" onClick={(e) => e.stopPropagation()}>
                {ordered.slice(0, 8).map(({ key: k }, i) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => goTo(k)}
                    aria-label={isAr ? `الإعلان ${i + 1}` : `Ad ${i + 1}`}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${k === ad.key ? "w-5 bg-[#D96B27]" : "w-1.5 bg-slate-300 hover:bg-slate-400"}`}
                  />
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                close(ad.key);
              }}
              aria-label={isAr ? "إغلاق الإعلان" : "Close"}
              title={isAr ? "يظهر من جديد بعد 5 دقائق" : "Comes back in 5 minutes"}
              className="absolute top-2.5 end-2.5 w-8 h-8 rounded-full bg-white/95 hover:bg-red-50 hover:text-red-600 text-slate-600 shadow grid place-items-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </aside>
  );
}
