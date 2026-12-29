import { BackClose } from "@/components/BackClose";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { BedDouble, ChevronLeft, MapPin, ShoppingBag, UtensilsCrossed, X } from "lucide-react";
import { apiGetHotels, apiGetMalls, apiGetRestaurants } from "@/lib/api";
import { distanceKm, formatDistance, placePosition } from "@/lib/nearby";
import { useLanguage } from "@/lib/i18n";

export type PlaceKind = "hotel" | "restaurant" | "mall";

type Spot = { kind: PlaceKind; id: string; name: string; city: string; mapsUrl: string; photo: string; km: number; approx: boolean };

// Places within this distance of the open place count as "nearby" (one city and its surroundings)
const RADIUS_KM = 20;
const PER_KIND = 4;

// Both lists are read once per page visit, then shared by every details window
type Lists = { hotels: any[]; restaurants: any[]; malls: any[] };
let cache: Promise<Lists> | null = null;
const loadAll = () =>
  (cache ??= Promise.all([apiGetHotels(), apiGetRestaurants(), apiGetMalls()]).then(([hotels, restaurants, malls]) => ({ hotels, restaurants, malls })));
// Suspended partners are not suggested to tourists
const active = (x: any) => String(x?.partnership_status || "") !== "موقوف";

const hotelOf = (h: any) => ({
  kind: "hotel" as const,
  id: String(h.hotel_id ?? h.id ?? ""),
  name: String(h.hotel_name || h.name || ""),
  city: String(h.city || ""),
  mapsUrl: String(h.google_maps_url || ""),
  photo: String(h.hotel_photo_1 || "/assets/ai_hotel.jpg"),
});
const restaurantOf = (r: any) => ({
  kind: "restaurant" as const,
  id: String(r.facility_id ?? r.id ?? ""),
  name: String(r.facility_name || r.name || ""),
  city: String(r.city || ""),
  mapsUrl: String(r.google_maps_url || ""),
  photo: String(r.facility_image_1 || "/assets/restaurant-libya.jpg"),
});
const mallOf = (m: any) => ({
  kind: "mall" as const,
  id: String(m.mall_id ?? ""),
  name: String(m.mall_name || ""),
  city: String(m.city || ""),
  mapsUrl: String(m.google_maps_url || ""),
  photo: String(m.mall_image_1 || "/assets/dest-tripoli.jpg"),
});
const PAGE: Record<PlaceKind, string> = { hotel: "/hotels", restaurant: "/restaurants", mall: "/malls" };

/**
 * "Nearby": the hotels, restaurants/cafes and malls closest to the place whose details are open, measured from its
 * map link (or its city's centre when the link holds no coordinates, shown with ≈). A hotel or restaurant of the same
 * kind opens in the same window; one of the other kind opens on its own page.
 */
export function NearbyPlaces({
  kind,
  id,
  mapsUrl,
  city,
  onOpenSameKind,
}: {
  kind: PlaceKind;
  id: string;
  mapsUrl?: string;
  city?: string;
  onOpenSameKind?: (id: string) => void;
}) {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const [data, setData] = useState<Lists | null>(null);

  useEffect(() => {
    let alive = true;
    loadAll().then((d) => alive && setData(d)).catch(() => alive && setData({ hotels: [], restaurants: [], malls: [] }));
    return () => {
      alive = false;
    };
  }, []);

  const origin = useMemo(() => placePosition(mapsUrl, city), [mapsUrl, city]);

  const lists = useMemo(() => {
    if (!data || !origin) return null;
    const near = (items: Omit<Spot, "km" | "approx">[]): Spot[] =>
      items
        .filter((s) => s.name && !(s.kind === kind && s.id === String(id)))
        .map((s) => {
          const p = placePosition(s.mapsUrl, s.city);
          return p ? { ...s, km: distanceKm(origin.at, p.at), approx: p.approx || origin.approx } : null;
        })
        .filter((s): s is Spot => !!s && s.km <= RADIUS_KM)
        .sort((a, b) => a.km - b.km)
        .slice(0, PER_KIND);
    return {
      hotels: near(data.hotels.filter(active).map(hotelOf)),
      restaurants: near(data.restaurants.filter(active).map(restaurantOf)),
      malls: near(data.malls.filter(active).map(mallOf)),
    };
  }, [data, origin, kind, id]);

  if (!origin) return null;

  const open = (s: Spot) => {
    if (s.kind === kind && onOpenSameKind) onOpenSameKind(s.id);
    else window.location.href = `${PAGE[s.kind]}?open=${encodeURIComponent(s.id)}`;
  };

  const group = (title: string, icon: React.ReactNode, items: Spot[], wide = false) => (
    <div className={wide ? "sm:col-span-2" : ""}>
      <div className="flex items-center gap-1.5 text-xs font-black text-slate-700 mb-2">
        {icon}
        <span>{title}</span>
      </div>
      {items.length === 0 ? (
        <p className="text-[11px] text-slate-500">{isAr ? `لا يوجد ضمن ${RADIUS_KM} كم.` : `None within ${RADIUS_KM} km.`}</p>
      ) : (
        <ul className={wide ? "grid sm:grid-cols-2 gap-1.5" : "space-y-1.5"}>
          {items.map((s) => (
            <li key={`${s.kind}-${s.id}`}>
              <button
                type="button"
                onClick={() => open(s)}
                className="w-full flex items-center gap-2.5 p-1.5 rounded-xl bg-white border border-slate-200 hover:border-[#00736F]/40 hover:bg-[#00736F]/[0.03] transition text-start cursor-pointer"
              >
                <img src={s.photo} alt="" loading="lazy" className="w-11 h-11 rounded-lg object-cover shrink-0 bg-slate-100" />
                <span className="flex-1 min-w-0">
                  <span className="block text-xs font-black text-slate-800 truncate">{s.name}</span>
                  <span className="block text-[11px] text-slate-500 truncate">{s.city}</span>
                </span>
                <span className="shrink-0 text-[11px] font-black text-[#00736F] bg-[#00736F]/10 px-2 py-1 rounded-lg" dir="ltr">
                  {s.approx && s.km < 1 ? (isAr ? "المدينة نفسها" : "Same city") : formatDistance(s.km, s.approx, isAr)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3" aria-label={isAr ? "أماكن قريبة" : "Nearby places"}>
      <div className="flex items-center gap-2">
        <MapPin className="w-4 h-4 text-[#00736F]" aria-hidden="true" />
        <h4 className="text-sm font-black text-slate-800">{isAr ? "أماكن قريبة من هنا" : "Nearby places"}</h4>
        {origin.approx && (
          <span className="text-[10px] font-bold text-slate-500">
            {isAr ? "(المسافات تقريبية من مركز المدينة)" : "(approximate, from the city centre)"}
          </span>
        )}
      </div>
      {!lists ? (
        <p className="text-[11px] text-slate-500">{isAr ? "جارٍ البحث عن الأماكن القريبة…" : "Finding nearby places…"}</p>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {group(isAr ? "فنادق وأماكن إقامة" : "Hotels & stays", <BedDouble className="w-3.5 h-3.5 text-[#00736F]" aria-hidden="true" />, lists.hotels)}
          {group(isAr ? "مطاعم ومقاهٍ" : "Restaurants & cafés", <UtensilsCrossed className="w-3.5 h-3.5 text-[#00736F]" aria-hidden="true" />, lists.restaurants)}
          {(kind === "mall" || lists.malls.length > 0) &&
            group(isAr ? "مولات ومراكز تجارية" : "Malls & shopping centres", <ShoppingBag className="w-3.5 h-3.5 text-[#00736F]" aria-hidden="true" />, lists.malls, true)}
        </div>
      )}
    </section>
  );
}

/**
 * «أماكن قريبة» as one button in a details window: tapping it opens the nearby hotels, restaurants and malls in their
 * own window over the page, so the details stay short.
 */
export function NearbyPlacesButton(props: Parameters<typeof NearbyPlaces>[0] & { title?: string }) {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && (e.stopPropagation(), setOpen(false));
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open]);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group w-full flex items-center gap-3 p-3 rounded-2xl bg-white ring-1 ring-slate-200 hover:ring-[#00736F]/40 hover:-translate-y-0.5 transition text-start cursor-pointer"
      >
        <span className="w-10 h-10 shrink-0 rounded-xl bg-[#00736F]/10 text-[#00736F] grid place-items-center"><MapPin className="w-5 h-5" aria-hidden="true" /></span>
        <span className="flex-1 min-w-0">
          <span className="block text-[13.5px] font-black text-slate-900">{isAr ? "أماكن قريبة" : "Nearby places"}</span>
          <span className="block text-[11.5px] font-bold text-slate-500">{isAr ? "فنادق ومطاعم ومولات حول المكان" : "Hotels, restaurants and malls around"}</span>
        </span>
        <ChevronLeft className={`w-4 h-4 text-slate-400 transition-transform group-hover:-translate-x-0.5 ${isAr ? "" : "rotate-180"}`} aria-hidden="true" />
      </button>
      {open &&
        createPortal(
          <div className="fixed inset-0 z-[160] bg-slate-950/70 backdrop-blur-md grid place-items-center p-3 sm:p-5 overflow-y-auto animate-in fade-in" dir={isAr ? "rtl" : "ltr"} onClick={() => setOpen(false)}>
            <BackClose onClose={() => setOpen(false)} />
            <div className="w-full max-w-2xl my-auto bg-white rounded-[26px] overflow-hidden shadow-2xl animate-in zoom-in-95" role="dialog" aria-modal="true" aria-label={isAr ? "أماكن قريبة" : "Nearby places"} onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-100">
                <div className="min-w-0">
                  <h3 className="text-[16px] font-black text-slate-900">{isAr ? "أماكن قريبة" : "Nearby places"}</h3>
                  {props.title && <p className="text-[12px] font-bold text-slate-500 truncate">{isAr ? `حول ${props.title}` : `Around ${props.title}`}</p>}
                </div>
                <button type="button" onClick={() => setOpen(false)} aria-label={isAr ? "إغلاق" : "Close"} className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 grid place-items-center cursor-pointer transition"><X className="w-4 h-4" aria-hidden="true" /></button>
              </div>
              <div className="p-4 sm:p-5">
                <NearbyPlaces {...props} onOpenSameKind={props.onOpenSameKind ? (id) => { setOpen(false); props.onOpenSameKind?.(id); } : undefined} />
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
