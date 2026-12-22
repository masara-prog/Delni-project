import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BedDouble, ChevronLeft, ChevronRight, Gift, LocateFixed, Megaphone, Minus, ShoppingBag, UtensilsCrossed, X } from "lucide-react";
import { apiGetHotels, apiGetMalls, apiGetRestaurants } from "@/lib/api";
import { distanceKm, formatDistance, placePosition, type LatLng } from "@/lib/nearby";

type Kind = "hotel" | "restaurant" | "mall";

type Ad = {
  kind: Kind;
  id: string;
  name: string;
  city: string;
  photo: string;
  sub: string;
  discount: number;
  km: number;
  approx: boolean;
};

// Places within this distance of the tourist are advertised
const RADIUS_KM = 50;
const MAX_ADS = 6;
const ROTATE_MS = 5000;
const SHOW_AFTER_MS = 1800;

const PAGE: Record<Kind, "/hotels" | "/restaurants" | "/malls"> = { hotel: "/hotels", restaurant: "/restaurants", mall: "/malls" };
const FALLBACK: Record<Kind, string> = { hotel: "/assets/ai_hotel.jpg", restaurant: "/assets/restaurant-libya.jpg", mall: "/assets/dest-tripoli.jpg" };

type Lists = { hotels: any[]; restaurants: any[]; malls: any[] };
let cache: Promise<Lists> | null = null;
const loadAll = () =>
  (cache ??= Promise.all([apiGetHotels(), apiGetRestaurants(), apiGetMalls()]).then(([hotels, restaurants, malls]) => ({ hotels, restaurants, malls })));
// Suspended partners are not advertised
const active = (x: any) => String(x?.partnership_status || "") !== "موقوف";

/**
 * Location-based promotion: a small rotating ad in the corner of the restaurants and malls pages, showing the partner
 * places of the page's own kind (hotels on the hotels page, restaurants on the restaurants page…) closest to the tourist's own position (GPS or chosen city).
 * Nothing shows until the position is known. It can be folded to a pill or closed for the session.
 */
export function NearbyPromoAds({ page, origin, isAr }: { page: Kind; origin: LatLng | null; isAr: boolean }) {
  const storeKey = `delni_nearby_ads_closed_${page}`;
  const [data, setData] = useState<Lists | null>(null);
  const [ready, setReady] = useState(false);
  const [closed, setClosed] = useState(() => {
    try {
      return typeof window !== "undefined" && sessionStorage.getItem(storeKey) === "1";
    } catch {
      return false;
    }
  });
  const [folded, setFolded] = useState(false);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  // Steps aside while a search box shows its suggestions or a details window is open
  const [covered, setCovered] = useState(false);
  useEffect(() => {
    const check = () => setCovered(document.body.hasAttribute("data-suggest") || document.body.style.overflow === "hidden");
    check();
    const mo = new MutationObserver(check);
    mo.observe(document.body, { attributes: true, attributeFilter: ["style", "data-suggest"] });
    return () => mo.disconnect();
  }, []);

  useEffect(() => {
    let alive = true;
    loadAll().then((d) => alive && setData(d)).catch(() => alive && setData({ hotels: [], restaurants: [], malls: [] }));
    return () => {
      alive = false;
    };
  }, []);

  // Appears shortly after the position is known, like a promotion rather than part of the page
  useEffect(() => {
    if (!origin) return;
    const t = setTimeout(() => setReady(true), SHOW_AFTER_MS);
    return () => clearTimeout(t);
  }, [origin]);

  const ads = useMemo<Ad[]>(() => {
    if (!data || !origin) return [];
    const near = (items: Omit<Ad, "km" | "approx">[], mapsOf: (i: number) => string): Ad[] =>
      items
        .map((s, i) => {
          const p = placePosition(mapsOf(i), s.city);
          return s.id && s.name && p ? { ...s, km: distanceKm(origin, p.at), approx: p.approx } : null;
        })
        .filter((s): s is Ad => !!s && s.km <= RADIUS_KM)
        .sort((a, b) => a.km - b.km);

    const hotels = data.hotels.filter(active);
    const restaurants = data.restaurants.filter(active);
    const malls = data.malls.filter(active);

    const groups: Ad[][] = [];
    if (page === "hotel")
      groups.push(
        near(
          hotels.map((h) => ({
            kind: "hotel" as const,
            id: String(h.hotel_id ?? h.id ?? ""),
            name: String(h.hotel_name || h.name || ""),
            city: String(h.city || ""),
            photo: String(h.hotel_photo_1 || FALLBACK.hotel),
            sub: h.property_type === "resort" ? (isAr ? "منتجع" : "Resort") : isAr ? "فندق" : "Hotel",
            discount: Number(h.discount_percentage) || 0,
          })),
          (i) => String(hotels[i].google_maps_url || ""),
        ),
      );
    if (page === "restaurant")
      groups.push(
        near(
          restaurants.map((r) => ({
            kind: "restaurant" as const,
            id: String(r.facility_id ?? r.id ?? ""),
            name: String(r.facility_name || r.name || ""),
            city: String(r.city || ""),
            photo: String(r.facility_image_1 || FALLBACK.restaurant),
            sub: String(r.facility_type || (isAr ? "مطعم" : "Restaurant")),
            discount: Number(r.discount_percentage) || 0,
          })),
          (i) => String(restaurants[i].google_maps_url || ""),
        ),
      );
    if (page === "mall")
      groups.push(
        near(
          malls.map((m) => ({
            kind: "mall" as const,
            id: String(m.mall_id ?? ""),
            name: String(m.mall_name || ""),
            city: String(m.city || ""),
            photo: String(m.mall_image_1 || FALLBACK.mall),
            sub: isAr ? "مول ومركز تجاري" : "Mall",
            discount: 0,
          })),
          (i) => String(malls[i].google_maps_url || ""),
        ),
      );

    // Alternate the kinds so each one is seen early in the rotation
    const mixed: Ad[] = [];
    for (let i = 0; mixed.length < MAX_ADS && groups.some((g) => g[i]); i++) for (const g of groups) if (g[i] && mixed.length < MAX_ADS) mixed.push(g[i]);
    return mixed;
  }, [data, origin, page, isAr]);

  useEffect(() => setIndex(0), [ads.length]);

  useEffect(() => {
    if (folded || paused || ads.length <= 1) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % ads.length), ROTATE_MS);
    return () => clearInterval(t);
  }, [folded, paused, ads.length]);

  if (closed || covered || !ready || ads.length === 0) return null;

  const side = isAr ? "right-4" : "left-4";
  const close = () => {
    setClosed(true);
    try {
      sessionStorage.setItem(storeKey, "1");
    } catch {}
  };

  if (folded) {
    return (
      <button
        type="button"
        onClick={() => setFolded(false)}
        className={`fixed bottom-6 ${side} z-40 flex items-center gap-2 ps-2 pe-4 h-12 rounded-full bg-[#0B1727] text-white shadow-[0_12px_30px_-8px_rgba(11,23,39,0.6)] hover:-translate-y-0.5 active:scale-95 transition cursor-pointer animate-in fade-in zoom-in-90 duration-300`}
        dir={isAr ? "rtl" : "ltr"}
        aria-label={isAr ? "عرض الأماكن القريبة منك" : "Show places near you"}
      >
        <span className="relative w-8 h-8 rounded-full bg-amber-400 text-[#0B1727] grid place-items-center">
          <Gift className="w-4 h-4" aria-hidden="true" />
          <span className="absolute -top-1 -end-1 min-w-4 h-4 px-1 rounded-full bg-[#D96B27] text-white text-[10px] font-black grid place-items-center">{ads.length}</span>
        </span>
        <span className="text-xs font-black">{isAr ? "قريب منك" : "Near you"}</span>
      </button>
    );
  }

  const ad = ads[index % ads.length];
  const KindIcon = ad.kind === "hotel" ? BedDouble : ad.kind === "mall" ? ShoppingBag : UtensilsCrossed;
  const kindTone = ad.kind === "hotel" ? "bg-sky-500" : ad.kind === "mall" ? "bg-violet-500" : "bg-[#D96B27]";
  const distance = ad.approx && ad.km < 1 ? (isAr ? "في مدينتك" : "In your city") : `${formatDistance(ad.km, ad.approx, isAr)} ${isAr ? "منك" : "away"}`;
  const step = (d: number) => setIndex((i) => (i + d + ads.length) % ads.length);

  return (
    <aside
      dir={isAr ? "rtl" : "ltr"}
      aria-label={isAr ? "أماكن قريبة من موقعك" : "Places near your location"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`fixed bottom-6 ${side} z-40 w-[calc(100vw-2rem)] max-w-[320px] rounded-3xl bg-white shadow-[0_24px_60px_-20px_rgba(11,23,39,0.55)] ring-1 ring-black/5 overflow-hidden animate-in fade-in slide-in-from-bottom-6 duration-500`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#0B1727] text-white">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-full bg-amber-400 text-[#0B1727] grid place-items-center shrink-0">
            <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="text-[12px] font-black truncate">{isAr ? "قريب منك الآن" : "Near you now"}</div>
            <div className="text-[10px] font-bold text-white/60 inline-flex items-center gap-1">
              <LocateFixed className="w-3 h-3" aria-hidden="true" />
              {isAr ? "حسب موقعك · إعلان" : "By your location · Ad"}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button type="button" onClick={() => setFolded(true)} title={isAr ? "تصغير" : "Minimise"} className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/25 grid place-items-center transition cursor-pointer">
            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button type="button" onClick={close} title={isAr ? "إغلاق" : "Close"} className="w-7 h-7 rounded-full bg-white/10 hover:bg-red-500 grid place-items-center transition cursor-pointer">
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* The ad */}
      <Link to={PAGE[ad.kind]} search={{ open: ad.id } as any} className="group block">
        <div key={`${ad.kind}-${ad.id}`} className="relative h-40 overflow-hidden bg-slate-900 animate-in fade-in duration-500">
          <img
            src={ad.photo}
            alt={ad.name}
            className="w-full h-full object-cover transition-transform duration-[1200ms] group-hover:scale-110"
            onError={(e) => ((e.currentTarget as HTMLImageElement).src = FALLBACK[ad.kind])}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
          <span className={`absolute top-2.5 start-2.5 inline-flex items-center gap-1 text-[10.5px] font-black text-white px-2 py-1 rounded-full ${kindTone}`}>
            <KindIcon className="w-3 h-3" aria-hidden="true" />
            {ad.sub}
          </span>
          {ad.discount > 0 && (
            <span className="absolute top-2.5 end-2.5 text-[11px] font-black px-2 py-1 rounded-full bg-amber-400 text-[#0B1727]">-{ad.discount}%</span>
          )}
          <div className="absolute bottom-0 inset-x-0 p-3 text-white">
            <h4 className="text-base font-black leading-tight truncate">{ad.name}</h4>
            <div className="mt-1 flex items-center gap-2 text-[11px] font-bold">
              <span className="text-white/80 truncate">{ad.city}</span>
              <span className="shrink-0 px-2 py-0.5 rounded-full bg-white/20 backdrop-blur" dir={isAr ? "rtl" : "ltr"}>
                {distance}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between px-3 py-2.5">
          <span className="text-[12px] font-black text-[#00736F] inline-flex items-center gap-1 group-hover:gap-2 transition-all">
            {ad.discount > 0 ? (isAr ? `خصم ${ad.discount}% لرواد دلّني` : `${ad.discount}% off with Delni`) : isAr ? "اكتشف المكان" : "Discover"}
            {isAr ? <ChevronLeft className="w-4 h-4" aria-hidden="true" /> : <ChevronRight className="w-4 h-4" aria-hidden="true" />}
          </span>
          {ads.length > 1 && (
            <span className="flex items-center gap-1" onClick={(e) => e.preventDefault()}>
              {ads.map((a, i) => (
                <button
                  key={`${a.kind}-${a.id}`}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setIndex(i);
                  }}
                  aria-label={a.name}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${i === index % ads.length ? "w-5 bg-[#00736F]" : "w-1.5 bg-slate-300 hover:bg-slate-400"}`}
                />
              ))}
            </span>
          )}
        </div>
      </Link>

      {ads.length > 1 && (
        <div className="absolute top-[calc(2.75rem+4.25rem)] inset-x-1.5 flex justify-between pointer-events-none">
          <button type="button" onClick={() => step(isAr ? 1 : -1)} aria-label={isAr ? "التالي" : "Previous"} className="pointer-events-auto w-7 h-7 rounded-full bg-black/40 hover:bg-black/65 text-white grid place-items-center backdrop-blur cursor-pointer transition">
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => step(isAr ? -1 : 1)} aria-label={isAr ? "السابق" : "Next"} className="pointer-events-auto w-7 h-7 rounded-full bg-black/40 hover:bg-black/65 text-white grid place-items-center backdrop-blur cursor-pointer transition">
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </aside>
  );
}
