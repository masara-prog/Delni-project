import { useMemo } from "react";
import { Clock, ExternalLink, MapPin, Navigation, Route } from "lucide-react";
import { distanceKm, findCity, type LatLng } from "@/lib/nearby";

export type TripRoute = {
  departure: string; // the office the trip leaves from (and returns to)
  stops: Array<{ name: string; region?: string; lat?: number; lng?: number }>; // the trip's landmarks
};

type Point = { name: string; at: LatLng; approx: boolean };

const valid = (lat?: number, lng?: number) =>
  typeof lat === "number" && typeof lng === "number" && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);

/**
 * The trip's route: from the departure office through the trip's landmarks and back. The landmarks are visited in
 * nearest-next order from the departure city (the order a driver would take), each at its own coordinates, or at its
 * city's centre when it has none.
 */
export function buildRoute(route: TripRoute): { start: Point | null; stops: Point[] } {
  const dep = findCity(route.departure);
  const start = dep ? { name: dep.ar, at: dep.at, approx: true } : null;
  const pts: Point[] = [];
  for (const s of route.stops) {
    if (valid(s.lat, s.lng)) pts.push({ name: s.name, at: { lat: s.lat!, lng: s.lng! }, approx: false });
    else {
      const c = findCity(s.name) || findCity(s.region);
      if (c) pts.push({ name: s.name, at: c.at, approx: true });
    }
  }
  const ordered: Point[] = [];
  let here = start?.at ?? pts[0]?.at;
  const left = [...pts];
  while (left.length && here) {
    let best = 0;
    for (let i = 1; i < left.length; i++) if (distanceKm(here, left[i].at) < distanceKm(here, left[best].at)) best = i;
    const next = left.splice(best, 1)[0];
    ordered.push(next);
    here = next.at;
  }
  return { start, stops: ordered };
}

const ll = (p: LatLng) => `${p.lat.toFixed(6)},${p.lng.toFixed(6)}`;
// How a point is given to Google: a city centre by its name (so the marker reads "بنغازي" and not a nearby shop),
// a landmark with its own coordinates by those coordinates.
const gq = (p: Point) => (p.approx ? encodeURIComponent(`${p.name}، ليبيا`) : ll(p.at));

/*
 * Approximate driving time, worked out in the browser from the distances only (no database and no outside service).
 * Roads wind, so the road distance is taken as the straight line × ROAD_FACTOR, driven at an average AVG_SPEED_KMH.
 * Both were checked against Google's driving times on Libyan routes (Tripoli–Gharyan–Khoms, Benghazi–Jabal Akhdar–
 * Shahhat): the road was 1.20–1.23 × the straight line and the average speed 60–68 km/h.
 */
const ROAD_FACTOR = 1.25;
const AVG_SPEED_KMH = 65;
const roadKm = (straightKm: number) => straightKm * ROAD_FACTOR;
/** Driving minutes for a straight-line distance, rounded to 5 minutes (at least 5). */
export const driveMinutes = (straightKm: number) => Math.max(5, Math.round((roadKm(straightKm) / AVG_SPEED_KMH) * 12) * 5);

/** "ساعة و15 دقيقة", "ساعتين", "3 ساعات و5 دقائق", "45 دقيقة" — or the English equivalent. */
export function formatDuration(minutes: number, isAr: boolean): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!isAr) return [h ? `${h} h` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
  // Always shown after "نحو", hence "ساعتين"; 3–10 take the plural ("ساعات"، "دقائق")
  const hours = h === 0 ? "" : h === 1 ? "ساعة" : h === 2 ? "ساعتين" : h <= 10 ? `${h} ساعات` : `${h} ساعة`;
  const mins = m === 0 ? "" : m <= 10 ? `${m} دقائق` : `${m} دقيقة`;
  return [hours, mins].filter(Boolean).join(" و");
}

export function TripRouteMap({ route, isAr, roundTrip = true }: { route?: TripRoute; isAr: boolean; roundTrip?: boolean }) {
  const { start, stops } = useMemo(() => (route ? buildRoute(route) : { start: null, stops: [] }), [route]);
  if (!route || (!start && stops.length === 0)) return null;

  const path = [...(start ? [start] : []), ...stops, ...(start && roundTrip ? [start] : [])];
  // Each leg's straight-line distance and estimated driving time (leg i ends at path[i + 1])
  const legs = path.slice(1).map((p, i) => distanceKm(path[i].at, p.at));
  const legMinutes = legs.map(driveMinutes);
  const km = roadKm(legs.reduce((sum, d) => sum + d, 0));
  const totalMinutes = legMinutes.reduce((sum, m) => sum + m, 0);
  const firstMinutes = legMinutes[0] ?? 0;
  // Embedded Google map with the driving route through every point (no key needed)
  const embed = path.length >= 2
    ? `https://maps.google.com/maps?saddr=${gq(path[0])}&daddr=${path.slice(1).map(gq).join("+to:")}&dirflg=d&hl=${isAr ? "ar" : "en"}&output=embed`
    : `https://maps.google.com/maps?q=${gq(path[0])}&z=10&hl=${isAr ? "ar" : "en"}&output=embed`;
  // The same route opened in Google Maps (official directions link)
  const open = path.length >= 2
    ? `https://www.google.com/maps/dir/?api=1&origin=${gq(path[0])}&destination=${gq(path[path.length - 1])}` +
      (path.length > 2 ? `&waypoints=${path.slice(1, -1).map(gq).join("|")}` : "") + "&travelmode=driving"
    : `https://www.google.com/maps/search/?api=1&query=${gq(path[0])}`;

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-black text-[#0F172A] flex items-center gap-2">
          <Route className="w-5 h-5 text-[#00736F]" aria-hidden="true" />
          {isAr ? "مسار الرحلة على الخريطة" : "Trip route on the map"}
        </h3>
        {path.length >= 2 && (
          <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">
            {isAr ? `نحو ${Math.round(km / 5) * 5} كم على الطريق تقريباً` : `About ${Math.round(km / 5) * 5} km by road`}
          </span>
        )}
      </div>

      {/* The cities the trip passes through, in order */}
      <ol className="flex flex-wrap items-center gap-1.5" aria-label={isAr ? "محطات المسار بالترتيب" : "Route stops in order"}>
        {path.map((p, i) => (
          <li key={`${p.name}-${i}`} className="flex items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black border ${
                i === 0 || (roundTrip && i === path.length - 1 && start)
                  ? "bg-[#00736F] text-white border-[#00736F]"
                  : "bg-white text-[#0F172A] border-slate-200"
              }`}
            >
              {i === 0 ? <Navigation className="w-3 h-3" aria-hidden="true" /> : <MapPin className="w-3 h-3" aria-hidden="true" />}
              {i === 0 ? (isAr ? `الانطلاق: ${p.name}` : `Start: ${p.name}`)
                : roundTrip && i === path.length - 1 && start ? (isAr ? `العودة: ${p.name}` : `Return: ${p.name}`) : p.name}
            </span>
            {i < path.length - 1 && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
                <span className="text-slate-400" aria-hidden="true">←</span>
                <span className="whitespace-nowrap">{isAr ? `نحو ${formatDuration(legMinutes[i], true)}` : `~${formatDuration(legMinutes[i], false)}`}</span>
                <span className="text-slate-400" aria-hidden="true">←</span>
              </span>
            )}
          </li>
        ))}
      </ol>

      {path.length >= 2 && (
        <div className="grid sm:grid-cols-2 gap-2">
          <div className="flex items-center gap-2 rounded-xl bg-[#00736F]/5 border border-[#00736F]/15 px-3 py-2">
            <Clock className="w-4 h-4 text-[#00736F] shrink-0" aria-hidden="true" />
            <span className="text-xs font-bold text-slate-700">
              {isAr ? "الوصول إلى أول وجهة" : "To the first stop"}:{" "}
              <span className="font-black text-[#0F172A]">{isAr ? `نحو ${formatDuration(firstMinutes, true)}` : `about ${formatDuration(firstMinutes, false)}`}</span>
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-[#00736F]/5 border border-[#00736F]/15 px-3 py-2">
            <Route className="w-4 h-4 text-[#00736F] shrink-0" aria-hidden="true" />
            <span className="text-xs font-bold text-slate-700">
              {isAr ? (roundTrip && start ? "مدة القيادة الكلية ذهاباً وعودة" : "مدة القيادة الكلية") : roundTrip && start ? "Total driving, there and back" : "Total driving"}:{" "}
              <span className="font-black text-[#0F172A]">{isAr ? `نحو ${formatDuration(totalMinutes, true)}` : `about ${formatDuration(totalMinutes, false)}`}</span>
            </span>
          </div>
        </div>
      )}

      <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
        <iframe
          title={isAr ? "خريطة مسار الرحلة" : "Trip route map"}
          src={embed}
          className="w-full h-72 sm:h-80"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-slate-500">
          {isAr
            ? "الأوقات تقديرية لمدة القيادة فقط، دون وقت الزيارة والتوقف، وقد تختلف حسب الطريق والازدحام. يبدأ المسار من مكتب الانطلاق ويمر بمعالم الرحلة بالترتيب الأقرب ثم يعود."
            : "Times are driving estimates only, without visits and stops, and may vary with roads and traffic. The route starts at the departure office, visits the trip's landmarks in nearest-next order and returns."}
        </p>
        <a
          href={open}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#00736F] hover:bg-[#005B57] text-white text-xs font-black transition"
        >
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          {isAr ? "افتح المسار في خرائط Google" : "Open the route in Google Maps"}
        </a>
      </div>
    </section>
  );
}
