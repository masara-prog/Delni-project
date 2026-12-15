import { useEffect, useMemo, useState } from "react";
import { BadgePercent, BedDouble, ChevronLeft, MapPin, ShoppingBag, UtensilsCrossed, X } from "lucide-react";
import { apiGetHotels, apiGetMalls, apiGetRestaurants } from "@/lib/api";
import { distanceKm, formatDistance, placePosition } from "@/lib/nearby";
import { buildRoute, type TripRoute } from "@/components/TripRouteMap";

type Kind = "hotel" | "restaurant" | "mall";
type Spot = { kind: Kind; id: string; name: string; city: string; photo: string; discount: number; km: number; approx: boolean; near: string };

// A place counts as "near the trip" within this distance of one of its stops
const RADIUS_KM = 25;
const PER_KIND = 6;
const PAGE: Record<Kind, string> = { hotel: "/hotels", restaurant: "/restaurants", mall: "/malls" };
const active = (x: any) => String(x?.partnership_status || "") !== "موقوف";

/**
 * Opens with a trip's details: the hotels, restaurants and malls closest to the trip's stops (its landmarks and the
 * departure city), measured from each place's map link. It appears every time a trip is opened and closes with ✕,
 * «لاحقاً» or a click outside.
 */
export function TripNearbyPopup({ route, tripTitle, isAr }: { route?: TripRoute; tripTitle: string; isAr: boolean }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Kind>("hotel");
  const [lists, setLists] = useState<{ hotels: any[]; restaurants: any[]; malls: any[] } | null>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([apiGetHotels(), apiGetRestaurants(), apiGetMalls()]).then(([hotels, restaurants, malls]) => alive && setLists({ hotels, restaurants, malls }));
    return () => {
      alive = false;
    };
  }, []);

  const stops = useMemo(() => {
    if (!route) return [];
    const r = buildRoute(route);
    return [...(r.start ? [r.start] : []), ...r.stops];
  }, [route]);

  const spots = useMemo(() => {
    if (!lists || stops.length === 0) return null;
    const near = (kind: Kind, items: any[], read: (x: any) => Omit<Spot, "kind" | "km" | "approx" | "near"> & { mapsUrl: string }) =>
      items
        .filter(active)
        .map((x) => {
          const it = read(x);
          const pos = placePosition(it.mapsUrl, it.city);
          if (!pos || !it.name) return null;
          let best = { km: Infinity, stop: stops[0] };
          for (const s of stops) {
            const km = distanceKm(pos.at, s.at);
            if (km < best.km) best = { km, stop: s };
          }
          return { kind, id: it.id, name: it.name, city: it.city, photo: it.photo, discount: it.discount, km: best.km, approx: pos.approx || best.stop.approx, near: best.stop.name };
        })
        .filter((s): s is Spot => !!s && s.km <= RADIUS_KM)
        .sort((a, b) => a.km - b.km)
        .slice(0, PER_KIND);
    return {
      hotel: near("hotel", lists.hotels, (h) => ({ id: String(h.hotel_id), name: h.hotel_name, city: h.city, photo: h.hotel_photo_1 || "/assets/ai_hotel.jpg", discount: Number(h.discount_percentage) || 0, mapsUrl: h.google_maps_url || "" })),
      restaurant: near("restaurant", lists.restaurants, (r) => ({ id: String(r.facility_id), name: r.facility_name, city: r.city, photo: r.facility_image_1 || "/assets/restaurant-libya.jpg", discount: Number(r.discount_percentage) || 0, mapsUrl: r.google_maps_url || "" })),
      mall: near("mall", lists.malls, (m) => ({ id: String(m.mall_id), name: m.mall_name, city: m.city, photo: m.mall_image_1 || "/assets/dest-tripoli.jpg", discount: Number(m.discount_percentage) || 0, mapsUrl: m.google_maps_url || "" })),
    };
  }, [lists, stops]);

  const total = spots ? spots.hotel.length + spots.restaurant.length + spots.mall.length : 0;

  // Every time a trip is opened, once its nearby places are known
  useEffect(() => {
    if (!spots || total === 0) return;
    setTab(spots.hotel.length ? "hotel" : spots.restaurant.length ? "restaurant" : "mall");
    const t = setTimeout(() => setOpen(true), 900);
    return () => clearTimeout(t);
  }, [spots, total]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open || !spots) return null;
  const tabs: { id: Kind; ar: string; en: string; icon: typeof BedDouble }[] = [
    { id: "hotel", ar: "فنادق", en: "Hotels", icon: BedDouble },
    { id: "restaurant", ar: "مطاعم ومقاهٍ", en: "Dining", icon: UtensilsCrossed },
    { id: "mall", ar: "مولات", en: "Malls", icon: ShoppingBag },
  ];
  const list = spots[tab];

  return (
    <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center sm:p-4 bg-[#0B1424]/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setOpen(false)} dir={isAr ? "rtl" : "ltr"} role="dialog" aria-modal="true" aria-labelledby="trip-nearby-title">
      <div className="w-full sm:max-w-2xl max-h-[88vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl shadow-[0_40px_90px_-30px_rgba(0,0,0,0.6)] animate-in slide-in-from-bottom-8 duration-500" onClick={(e) => e.stopPropagation()}>
        <div className="relative px-5 sm:px-6 pt-5 pb-4 bg-gradient-to-br from-[#0B1424] to-[#00736F] text-white">
          <button type="button" onClick={() => setOpen(false)} aria-label={isAr ? "إغلاق" : "Close"} className="absolute top-3 end-3 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 grid place-items-center cursor-pointer">
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-black bg-white/15 px-2.5 py-1 rounded-full">
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            {isAr ? "على طريق رحلتك" : "Along your trip"}
          </span>
          <h2 id="trip-nearby-title" className="mt-2 text-xl sm:text-2xl font-black leading-snug">
            {isAr ? "أماكن قريبة من محطات الرحلة" : "Places near the trip's stops"}
          </h2>
          <p className="text-sm text-white/80 mt-1 line-clamp-1">{tripTitle}</p>
          <div className="mt-4 flex gap-2" role="tablist">
            {tabs.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} disabled={spots[t.id].length === 0} onClick={() => setTab(t.id)}
                className={`h-9 px-3 rounded-full text-xs font-black inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-default ${tab === t.id ? "bg-white text-[#0B1424]" : "bg-white/10 text-white hover:bg-white/20"}`}>
                <t.icon className="w-3.5 h-3.5" aria-hidden="true" />
                {isAr ? t.ar : t.en}
                <span className="tabular-nums opacity-70">{spots[t.id].length}</span>
              </button>
            ))}
          </div>
        </div>

        <ul className="p-4 sm:p-5 grid sm:grid-cols-2 gap-3">
          {list.map((s, i) => (
            <li key={`${s.kind}-${s.id}`} className="animate-fade-up" style={{ animationDelay: `${i * 60}ms` }}>
              <a href={`${PAGE[s.kind]}?open=${encodeURIComponent(s.id)}`} className="group flex gap-3 p-2 rounded-2xl border border-slate-200 hover:border-[#00736F]/40 hover:shadow-sm transition">
                <img src={s.photo} alt="" loading="lazy" className="w-20 h-20 rounded-xl object-cover bg-slate-100 shrink-0" />
                <span className="flex-1 min-w-0 py-0.5">
                  <span className="block text-sm font-black text-[#0F172A] truncate group-hover:text-[#00736F]">{s.name}</span>
                  <span className="block text-xs text-slate-600 truncate">{isAr ? `قرب ${s.near}` : `Near ${s.near}`}</span>
                  <span className="mt-1.5 flex flex-wrap gap-1.5">
                    <span className="text-[11px] font-black text-[#00736F] bg-[#00736F]/10 px-2 py-0.5 rounded-full" dir="ltr">
                      {s.approx && s.km < 1 ? (isAr ? "المدينة نفسها" : "Same city") : formatDistance(s.km, s.approx, isAr)}
                    </span>
                    {s.discount > 0 && (
                      <span className="text-[11px] font-black text-white bg-[#D96B27] px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                        <BadgePercent className="w-3 h-3" aria-hidden="true" />
                        {isAr ? `خصم ${s.discount}%` : `${s.discount}% off`}
                      </span>
                    )}
                  </span>
                </span>
                <ChevronLeft className={`w-4 h-4 self-center text-slate-400 ${isAr ? "" : "rotate-180"}`} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
        <div className="px-5 pb-5 flex justify-between items-center gap-3">
          <span className="text-[11px] text-slate-500">{isAr ? `ضمن ${RADIUS_KM} كم من محطات الرحلة · خصم لرواد دلّني عند الشركاء` : `Within ${RADIUS_KM} km of the trip's stops`}</span>
          <button type="button" onClick={() => setOpen(false)} className="h-10 px-5 rounded-full bg-[#F4F6F8] hover:bg-slate-200 text-sm font-black cursor-pointer">
            {isAr ? "لاحقاً" : "Later"}
          </button>
        </div>
      </div>
    </div>
  );
}
