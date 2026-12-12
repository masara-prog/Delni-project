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

  const isEnd = (i: number) => roundTrip && !!start && i === path.length - 1;
  const roundKm = Math.round(km / 5) * 5;
  const dur = (m: number) => (isAr ? `نحو ${formatDuration(m, true)}` : `about ${formatDuration(m, false)}`);
  const stats = path.length >= 2
    ? [
        { icon: Route, label: isAr ? "المسافة على الطريق" : "Road distance", value: isAr ? `نحو ${roundKm} كم` : `about ${roundKm} km` },
        { icon: Clock, label: isAr ? "إلى أول وجهة" : "To the first stop", value: dur(firstMinutes) },
        { icon: Navigation, label: isAr ? (roundTrip && start ? "القيادة ذهاباً وعودة" : "مدة القيادة") : roundTrip && start ? "Driving, there and back" : "Total driving", value: dur(totalMinutes) },
      ]
    : [];

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-black text-[#0F172A] flex items-center gap-2">
          <Route className="w-5 h-5 text-[#00736F]" aria-hidden="true" />
          {isAr ? "مسار الرحلة على الخريطة" : "Trip route on the map"}
        </h3>
        <a
          href={open}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#00736F]/30 text-[#00736F] hover:bg-[#00736F] hover:text-white text-xs font-black transition"
        >
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          {isAr ? "افتح في خرائط Google" : "Open in Google Maps"}
        </a>
      </div>

      {stats.length > 0 && (
        <dl className="grid grid-cols-3 rounded-2xl border border-slate-200 bg-white divide-x divide-x-reverse divide-slate-200">
          {stats.map(({ icon: Icon, label, value }) => (
            <div key={label} className="px-3 py-3 text-center">
              <dt className="flex items-center justify-center gap-1 text-[11px] font-bold text-slate-500">
                <Icon className="w-3.5 h-3.5 text-[#00736F]" aria-hidden="true" />
                {label}
              </dt>
              <dd className="mt-1 text-xs sm:text-sm font-black text-[#0F172A]">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="grid lg:grid-cols-[minmax(0,15rem)_1fr] gap-4">
        {/* The stops in order, one under the other, with the driving time between them */}
        <ol className="space-y-0" aria-label={isAr ? "محطات المسار بالترتيب" : "Route stops in order"}>
          {path.map((p, i) => {
            const edge = i === 0 || isEnd(i);
            return (
              <li key={`${p.name}-${i}`} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span
                    className={`w-7 h-7 rounded-full grid place-items-center shrink-0 ${
                      edge ? "bg-[#00736F] text-white" : "bg-white text-[#00736F] border-2 border-[#00736F]"
                    }`}
                  >
                    {i === 0 ? <Navigation className="w-3.5 h-3.5" aria-hidden="true" /> : <MapPin className="w-3.5 h-3.5" aria-hidden="true" />}
                  </span>
                  {i < path.length - 1 && <span className="w-px flex-1 min-h-6 border-r-2 border-dashed border-slate-300 my-1" />}
                </div>
                <div className={i < path.length - 1 ? "pb-2" : ""}>
                  <div className="text-[11px] font-bold text-slate-500 leading-none mt-1">
                    {i === 0 ? (isAr ? "الانطلاق" : "Start") : isEnd(i) ? (isAr ? "العودة" : "Return") : isAr ? `المحطة ${i}` : `Stop ${i}`}
                  </div>
                  <div className="text-sm font-black text-[#0F172A] mt-1">{p.name}</div>
                  {i < path.length - 1 && (
                    <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      {dur(legMinutes[i])}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>

        <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
          <iframe
            title={isAr ? "خريطة مسار الرحلة" : "Trip route map"}
            src={embed}
            className="w-full h-72 sm:h-80 lg:h-full lg:min-h-80"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>

      <p className="text-[11px] text-slate-500 leading-relaxed">
        {isAr
          ? "الأوقات تقديرية للقيادة فقط، دون وقت الزيارة والتوقف، وقد تختلف حسب الطريق."
          : "Times are driving estimates only, without visits and stops, and may vary with the roads."}
      </p>
    </section>
  );
}
