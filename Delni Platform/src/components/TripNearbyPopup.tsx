import { useEffect, useMemo, useState } from "react";
import { setContextAds, type OfferAd } from "@/components/OfferAds";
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
 * With a trip's details: the hotels, restaurants and malls closest to the trip's stops (its landmarks and the
 * departure city), measured from each place's map link, shown as ad cards on the left (OfferAds) while the trip is open.
 */
export function TripNearbyPopup({ route, tripTitle, isAr }: { route?: TripRoute; tripTitle: string; isAr: boolean }) {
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

  // Shown as small ad cards on the left (OfferAds), before the other offers, while the trip is open
  useEffect(() => {
    if (!spots) return;
    const all = [...spots.hotel, ...spots.restaurant, ...spots.mall]
      .sort((a, b) => (b.discount > 0 ? 1 : 0) - (a.discount > 0 ? 1 : 0) || a.km - b.km)
      .slice(0, 6)
      .map((x): OfferAd => {
        const dist = formatDistance(x.km, x.approx, true);
        return {
          key: `near-${x.kind}-${x.id}`,
          kind: x.kind,
          title: x.name,
          place: x.city,
          image: x.photo,
          discount: x.discount,
          to: PAGE[x.kind],
          search: { open: x.id },
          nearAr: `قريب من ${x.near} · ${dist}`,
          nearEn: `Near ${x.near} · ${formatDistance(x.km, x.approx, false)}`,
        };
      });
    setContextAds(all);
    return () => setContextAds([]);
  }, [spots]);

  return null;
}
