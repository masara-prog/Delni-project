import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { BadgePercent, BedDouble, ChevronLeft, ChevronRight, LocateFixed, MapPin, Megaphone, Navigation, ShoppingBag, UtensilsCrossed, X } from "lucide-react";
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

const POSITION_KEY = "dalni_my_location";
/** The position the tourist already gave on this visit (GPS or a chosen city) */
function savedPosition(): LatLng | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(POSITION_KEY) || "null");
    return s && Number.isFinite(s.lat) && Number.isFinite(s.lng) ? { lat: s.lat, lng: s.lng } : null;
  } catch {
    return null;
  }
}

function rememberPosition(at: LatLng) {
  try {
    sessionStorage.setItem(POSITION_KEY, JSON.stringify({ ...at, city: null }));
  } catch {}
}
/** Asks the browser for the position; `quiet` only reads it when the visitor already allowed it (no prompt) */
async function readPosition(quiet: boolean): Promise<LatLng | null> {
  if (typeof window === "undefined" || !("geolocation" in navigator) || !window.isSecureContext) return null;
  if (quiet) {
    try {
      const st = await navigator.permissions?.query({ name: "geolocation" as PermissionName });
      if (!st || st.state !== "granted") return null;
    } catch {
      return null;
    }
  }
  return new Promise((resolve) =>
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 },
    ),
  );
}

const NEAR_YOU_KM = 50;
// Hotels, restaurants and malls pages show the partner places of those three kinds, nearest first.
// The events and trips pages show their own offers (the trips page also the places near the open trip). The home page shows all.
const PLACES: OfferAd["kind"][] = ["hotel", "restaurant", "mall"];
const PAGE_KINDS: Record<string, OfferAd["kind"][]> = { "/hotels": PLACES, "/restaurants": PLACES, "/malls": PLACES, "/events": ["event"], "/trips": ["trip"] };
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
  const pageKinds = PAGE_KINDS[pathname];
  const hidden = HIDDEN.test(pathname) || (pathname !== "/" && !pageKinds);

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
    const saved = savedPosition();
    setOrigin(saved);
    // Already allowed before: read the position quietly so the nearest places come first
    if (!saved)
      readPosition(true).then((at) => {
        if (!alive || !at) return;
        rememberPosition(at);
        setOrigin(at);
      });
    // A position chosen on a page (GPS or a city) is picked up within a few seconds
    const watch = setInterval(() => {
      const now = savedPosition();
      setOrigin((o) => (now && (!o || o.lat !== now.lat || o.lng !== now.lng) ? now : o));
    }, 3000);
    const onContext = () => setContext(contextAds);
    window.addEventListener(CONTEXT_EVENT, onContext);
    // Snoozed cards come back once their five minutes are over
    const tick = setInterval(() => setSnoozed(readSnoozed()), 20000);
    return () => {
      alive = false;
      clearInterval(watch);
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
    const forPage = pageKinds ? ads.filter((a) => pageKinds.includes(a.kind)) : ads.filter((a) => a.discount > 0 || a.kind === "mall");
    const withDistance = forPage.map((a) => {
      const pos = origin && a.mapsUrl ? placePosition(a.mapsUrl, a.place) : null;
      if (!origin || !pos) return { a, km: Infinity };
      const km = distanceKm(origin, pos.at);
      return { a: { ...a, nearAr: formatDistance(km, pos.approx, true), nearEn: formatDistance(km, pos.approx, false) }, km };
    });
    let rest: typeof withDistance;
    if (origin) {
      // By distance: the places around the tourist, nearest first (all of them by distance if none is close)
      const near = withDistance.filter((x) => x.km <= NEAR_YOU_KM);
      rest = (near.length ? near : withDistance.filter((x) => x.a.kind !== "mall")).sort((x, y) => x.km - y.km || y.a.discount - x.a.discount);
    } else {
      // Position not known yet: the biggest discounts (malls need a position, they have no discount)
      rest = withDistance.filter((x) => x.a.kind !== "mall").sort((x, y) => y.a.discount - x.a.discount);
    }
    const nearTrip = pathname === "/trips" ? context : [];
    return [...nearTrip, ...rest.map((x) => x.a)].filter((a) => !snoozed[a.key] && !seen.has(a.key) && (seen.add(a.key), true));
  }, [ads, context, origin, pageKinds, pathname, snoozed]);

  const [locating, setLocating] = useState(false);
  const locate = async () => {
    setLocating(true);
    const at = await readPosition(false);
    setLocating(false);
    if (at) {
      rememberPosition(at);
      setOrigin(at);
    }
  };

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
      className="offer-ads fixed right-3 sm:right-4 bottom-4 z-[120] w-[300px] max-w-[calc(100vw-1.5rem)] pointer-events-none"
      dir={isAr ? "rtl" : "ltr"}
      aria-label={isAr ? "عروض وخصومات دلّني" : "Delni offers"}
    >
      {shown.map((ad) => {
        const look = KIND_LABEL[ad.kind];
        const Icon = look.icon;
        const Arrow = isAr ? ChevronLeft : ChevronRight;
        const near = ad.nearAr ? (isAr ? ad.nearAr : ad.nearEn) : "";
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
            className={`${leaving === ad.key ? "offer-ad-leave" : "offer-ad"} oa-card pointer-events-auto group relative rounded-[20px] p-[1.5px] cursor-pointer text-start outline-none focus-visible:ring-4 focus-visible:ring-[#00736F]/30`}
          >
            {/* Thin moving light around the edge: the only "look at me" motion */}
            <span className="oa-ring absolute inset-0 rounded-[20px]" aria-hidden="true" />
            <div className="relative flex gap-3 rounded-[18.5px] bg-white/95 backdrop-blur-md p-2.5 pe-3 shadow-[0_16px_36px_-18px_rgba(15,23,42,0.55)] group-hover:shadow-[0_20px_40px_-18px_rgba(0,115,111,0.55)] transition-shadow overflow-hidden">
              {/* Photo with the discount */}
              <div className="relative w-[88px] h-[88px] shrink-0 rounded-2xl overflow-hidden bg-slate-200">
                <img
                  src={ad.image}
                  alt=""
                  loading="lazy"
                  onError={(e) => ((e.currentTarget as HTMLImageElement).style.visibility = "hidden")}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />
                {near && (
                  <span className="absolute top-1.5 inset-x-1.5 inline-flex items-center justify-center gap-0.5 rounded-md bg-white/95 text-[#00736F] text-[10px] font-black py-0.5 shadow-sm" dir={isAr ? "rtl" : "ltr"}>
                    <Navigation className="w-2.5 h-2.5" aria-hidden="true" />
                    <span className="truncate">{near}</span>
                  </span>
                )}
                {ad.discount > 0 ? (
                  <span className="oa-badge absolute bottom-1.5 inset-x-1.5 rounded-lg bg-[#D96B27] text-white text-center leading-none py-1 shadow-md">
                    <span className="text-[15px] font-black tabular-nums">{ad.discount}%</span>
                    <span className="ms-1 text-[9.5px] font-bold opacity-90">{isAr ? "خصم" : "off"}</span>
                  </span>
                ) : (
                  <span className={`absolute bottom-1.5 start-1.5 w-6 h-6 rounded-lg grid place-items-center bg-white/95 ${look.tone.split(" ")[0]}`}>
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                )}
              </div>

              {/* Text */}
              <div className="flex-1 min-w-0 flex flex-col py-0.5">
                <div className="flex items-center gap-1.5 pe-6">
                  <span className={`inline-flex items-center gap-1 text-[10.5px] font-black px-2 py-0.5 rounded-full ${look.tone}`}>
                    <Icon className="w-3 h-3" aria-hidden="true" />
                    {isAr ? look.ar : look.en}
                  </span>
                </div>
                <h3 className="mt-1 text-[13.5px] font-black text-[#0F172A] leading-snug truncate">{ad.title}</h3>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold min-w-0 text-slate-500">
                  <MapPin className="w-3 h-3 shrink-0 text-[#00736F]" aria-hidden="true" />
                  <span className="truncate">{ad.place}</span>
                </p>
                <div className="mt-auto pt-1.5 flex items-center justify-between gap-2">
                  {ad.price ? (
                    <span className="text-[13px] font-black text-[#00736F] tabular-nums truncate">
                      {ad.price} {isAr ? "د.ل" : "LYD"}
                      {ad.oldPrice ? <span className="ms-1 text-[10.5px] font-semibold text-slate-400 line-through">{ad.oldPrice}</span> : null}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 text-[12px] font-black text-[#D96B27] group-hover:gap-1.5 transition-all">
                      {isAr ? ad.ctaAr || "التفاصيل" : ad.ctaEn || "Details"}
                      <Arrow className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  )}
                  {!origin && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        locate();
                      }}
                      disabled={locating}
                      className="shrink-0 inline-flex items-center gap-1 h-6 px-2 rounded-full bg-[#00736F]/10 text-[#00736F] text-[10.5px] font-black hover:bg-[#00736F] hover:text-white transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <LocateFixed className={`w-3 h-3 ${locating ? "animate-spin" : ""}`} aria-hidden="true" />
                      {isAr ? "الأقرب لي" : "Nearest"}
                    </button>
                  )}
                </div>
              </div>

              {/* Time until the next ad (paused under the pointer) */}
              {queue.length > 1 && (
                <span className="absolute bottom-0 inset-x-0 h-[3px] bg-slate-100" aria-hidden="true">
                  <span
                    key={ad.key}
                    className="block h-full bg-gradient-to-l from-[#D96B27] to-[#00736F] offer-ad-progress"
                    style={{ animationDuration: `${ROTATE_EVERY}ms`, animationPlayState: hover ? "paused" : "running" }}
                  />
                </span>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  close(ad.key);
                }}
                aria-label={isAr ? "إغلاق الإعلان" : "Close"}
                title={isAr ? "يظهر من جديد بعد 5 دقائق" : "Comes back in 5 minutes"}
                className="absolute top-2 end-2 w-6 h-6 rounded-full text-slate-400 hover:bg-red-50 hover:text-red-600 grid place-items-center cursor-pointer transition-colors"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        );
      })}
    </aside>
  );
}
