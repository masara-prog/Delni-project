import { laravelRequest } from "@/lib/api";
import { distanceKm, type LatLng } from "@/lib/nearby";

/* Live bus tracking: the driver sends the bus position while the trip is on the road; the trip's people follow it. */

export type LiveStatus = "live" | "stale" | "waiting_signal" | "not_started" | "finished" | "no_vehicle";

export type TripLive = {
  kind: "daily" | "weekly" | "private";
  trip_id: string;
  title: string;
  departure_city: string | null;
  vehicle_plate: string | null;
  driver_name: string | null;
  driver_phone: string | null;
  stage: string | null;
  status: LiveStatus;
  position: { latitude: number; longitude: number; speed_kmh: number | null; heading: number | null; recorded_at: string; age_seconds: number } | null;
  stops: { name: string; region?: string | null; latitude: number; longitude: number }[];
};

export const ON_TRIP_STAGES = ["تم الانطلاق", "في الطريق - استراحة", "وصلنا الوجهة"];

export async function apiTripLive(kind: string, tripId: string) {
  const res = await laravelRequest<TripLive>("GET", `/trips/${kind}/${encodeURIComponent(tripId)}/live`, undefined, 12000);
  return res.ok && res.data ? { success: true as const, data: res.data } : { success: false as const, error: ("error" in res && res.error) || "تعذّر جلب موقع الحافلة" };
}

export async function apiReportBusLocation(license: string, p: { latitude: number; longitude: number; speed_kmh?: number | null; heading?: number | null; accuracy_m?: number | null }) {
  const res = await laravelRequest("POST", `/transport/drivers/${encodeURIComponent(license)}/location`, p, 10000);
  return res.ok ? { success: true as const } : { success: false as const, error: ("error" in res && res.error) || "لم يُرسل الموقع" };
}

/**
 * Where the bus is on the ordered route: the leg it is driving (the stop it left and the stop ahead) and how far it is
 * along that leg, from the leg the bus is closest to.
 */
export function routeProgress(bus: LatLng, points: { name: string; at: LatLng }[]) {
  if (points.length < 2) return null;
  // Local flat projection around the bus (km): good enough over a few hundred km
  const kx = 111.32 * Math.cos((bus.lat * Math.PI) / 180);
  const xy = (p: LatLng) => ({ x: (p.lng - bus.lng) * kx, y: (p.lat - bus.lat) * 110.57 });
  let best = { leg: 0, t: 0, d: Infinity };
  for (let i = 0; i < points.length - 1; i++) {
    const a = xy(points[i].at);
    const b = xy(points[i + 1].at);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy || 1e-9;
    const t = Math.max(0, Math.min(1, -(a.x * dx + a.y * dy) / len2));
    const d = Math.hypot(a.x + t * dx, a.y + t * dy);
    if (d < best.d) best = { leg: i, t, d };
  }
  const next = points[best.leg + 1];
  return { leg: best.leg, along: best.t, offRouteKm: best.d, next, kmToNext: distanceKm(bus, next.at) };
}
