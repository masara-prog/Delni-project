import { BackClose } from "@/components/BackClose";
import { useEffect, useMemo, useState } from "react";
import { Bus, Check, Clock3, ExternalLink, Gauge, Loader2, MapPin, Phone, RefreshCw, X } from "lucide-react";
import { buildRoute, driveMinutes, formatDuration } from "@/components/TripRouteMap";
import { apiTripLive, routeProgress, type TripLive } from "@/lib/tracking";
import { formatDistance } from "@/lib/nearby";

const REFRESH_MS = 15000;

function ageLabel(seconds: number): string {
  if (seconds < 60) return `قبل ${seconds} ثانية`;
  const m = Math.round(seconds / 60);
  if (m === 1) return "قبل دقيقة";
  if (m === 2) return "قبل دقيقتين";
  if (m < 60) return `قبل ${m} ${m <= 10 ? "دقائق" : "دقيقة"}`;
  const h = Math.round(m / 60);
  return h === 1 ? "قبل ساعة" : h === 2 ? "قبل ساعتين" : `قبل ${h} ساعات`;
}

/**
 * Follows a trip's bus: the map at the bus's last position, where it is on the trip's route (the stop it left, the
 * stop ahead, distance and driving time to it), its speed and when the position was sent. Refreshes every 15 s.
 */
export function BusTrackerModal({ kind, tripId, onClose }: { kind: string; tripId: string; onClose: () => void }) {
  const [live, setLive] = useState<TripLive | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    const r = await apiTripLive(kind, tripId);
    setLoading(false);
    if (r.success) {
      setLive(r.data);
      setError(null);
    } else setError(r.error);
  };

  useEffect(() => {
    load();
    const t = setInterval(() => !document.hidden && load(), REFRESH_MS);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      clearInterval(t);
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, tripId]);

  // The route in driving order: departure city, the landmarks, back to the departure city
  const points = useMemo(() => {
    if (!live) return [];
    const r = buildRoute({
      departure: live.departure_city || "طرابلس",
      stops: live.stops.map((s) => ({ name: s.name, region: s.region ?? undefined, lat: s.latitude, lng: s.longitude })),
    });
    const list = r.stops.map((s) => ({ name: s.name, at: s.at }));
    return r.start ? [{ name: `الانطلاق: ${r.start.name}`, at: r.start.at }, ...list, { name: `العودة: ${r.start.name}`, at: r.start.at }] : list;
  }, [live]);

  const bus = live?.position ? { lat: live.position.latitude, lng: live.position.longitude } : null;
  const progress = bus ? routeProgress(bus, points) : null;
  const statusText: Record<string, { label: string; tone: string }> = {
    live: { label: "مباشر", tone: "bg-emerald-500 text-white" },
    stale: { label: "آخر موقع معروف", tone: "bg-amber-400 text-amber-950" },
    waiting_signal: { label: "انطلقت، بانتظار إشارة الموقع", tone: "bg-sky-100 text-sky-900" },
    not_started: { label: "لم تنطلق بعد", tone: "bg-slate-200 text-slate-700" },
    finished: { label: "انتهت الرحلة", tone: "bg-slate-200 text-slate-700" },
    no_vehicle: { label: "لم تُسند حافلة بعد", tone: "bg-slate-200 text-slate-700" },
  };
  const st = live ? statusText[live.status] : null;

  return (
    <div className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center sm:p-4 bg-[#0B1424]/70 backdrop-blur-sm animate-in fade-in duration-200" dir="rtl" onClick={onClose} role="dialog" aria-modal="true" aria-label="تتبّع الحافلة">
      <BackClose onClose={onClose} />
      <div className="w-full sm:max-w-3xl max-h-[94vh] overflow-y-auto overflow-x-hidden bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl animate-in slide-in-from-bottom-6 duration-300" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 bg-[#0B1424] text-white flex items-center gap-3">
          <span className="w-11 h-11 rounded-2xl bg-white/10 grid place-items-center shrink-0"><Bus className="w-5 h-5" aria-hidden="true" /></span>
          <div className="flex-1 min-w-0">
            <div className="text-xs text-white/60 font-bold">تتبّع الحافلة</div>
            <div className="font-black truncate">{live?.title ?? "…"}</div>
          </div>
          {st && <span className={`shrink-0 text-xs font-black px-3 py-1 rounded-full inline-flex items-center gap-1.5 ${st.tone}`}>{live?.status === "live" && <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />}{st.label}</span>}
          <button type="button" onClick={onClose} aria-label="إغلاق" className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 grid place-items-center cursor-pointer shrink-0"><X className="w-4 h-4" aria-hidden="true" /></button>
        </div>

        {!live ? (
          <div className="p-10 text-center text-sm text-slate-600">
            {error ? <p role="alert">{error}</p> : <Loader2 className="w-6 h-6 animate-spin mx-auto" aria-hidden="true" />}
          </div>
        ) : (
          <div className="p-4 sm:p-5 space-y-4">
            {bus ? (
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 h-64 sm:h-80">
                <iframe
                  key={`${bus.lat},${bus.lng}`}
                  title="موقع الحافلة على الخريطة"
                  src={`https://maps.google.com/maps?q=${bus.lat},${bus.lng}&z=12&hl=ar&output=embed`}
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
                <span className="absolute top-3 start-3 bg-white/95 text-xs font-black px-3 py-1 rounded-full inline-flex items-center gap-1.5 shadow">
                  <Clock3 className="w-3.5 h-3.5 text-[#00736F]" aria-hidden="true" />
                  {ageLabel(live.position!.age_seconds)}
                </span>
              </div>
            ) : (
              <div className="rounded-2xl bg-[#F4F6F8] p-6 text-center space-y-1">
                <Bus className="w-8 h-8 mx-auto text-slate-400" aria-hidden="true" />
                <p className="font-black text-slate-800">
                  {live.status === "not_started" ? "ستظهر الحافلة هنا عندما يسجّل السائق الانطلاق." : live.status === "finished" ? "انتهت الرحلة، ولم يعد موقع الحافلة يُرسل." : live.status === "waiting_signal" ? "انطلقت الرحلة، وننتظر أول إشارة من هاتف السائق." : "لم تُسند حافلة لهذه الرحلة بعد."}
                </p>
                {live.stage && <p className="text-xs text-slate-500">مرحلة الرحلة: {live.stage}</p>}
              </div>
            )}

            {progress && progress.offRouteKm > 30 && (
              <div role="status" className="p-3 rounded-2xl bg-amber-50 text-amber-900 text-xs font-bold">
                الحافلة الآن على بعد {Math.round(progress.offRouteKm)} كم من مسار هذه الرحلة؛ قد تكون في طريقها إلى نقطة الانطلاق. المسافات أدناه تقريبية.
              </div>
            )}
            {progress && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { icon: MapPin, label: "المحطة التالية", value: progress.next.name.replace(/^(الانطلاق|العودة): /, "") },
                  { icon: MapPin, label: "المسافة إليها", value: formatDistance(progress.kmToNext, false, true) },
                  { icon: Clock3, label: "الوصول التقريبي", value: `نحو ${formatDuration(driveMinutes(progress.kmToNext), true)}` },
                  { icon: Gauge, label: "السرعة", value: live.position?.speed_kmh != null ? `${Math.round(live.position.speed_kmh)} كم/س` : "—" },
                ].map((f) => (
                  <div key={f.label} className="rounded-2xl bg-[#F4F6F8] p-3">
                    <f.icon className="w-4 h-4 text-[#00736F]" aria-hidden="true" />
                    <div className="mt-1.5 text-[11px] font-bold text-slate-500">{f.label}</div>
                    <div className="text-sm font-black text-[#0F172A] leading-snug">{f.value}</div>
                  </div>
                ))}
              </div>
            )}

            {points.length > 1 && (
              <section aria-label="محطات الرحلة">
                <h3 className="text-sm font-black text-[#0F172A] mb-2">المسار</h3>
                <ol className="relative">
                  {points.map((p, i) => {
                    const passed = progress ? i <= progress.leg : false;
                    const busHere = progress && i === progress.leg;
                    return (
                      <li key={`${p.name}-${i}`} className="relative flex gap-3 pb-3 last:pb-0">
                        {i < points.length - 1 && <span className={`absolute top-6 bottom-0 start-[11px] w-0.5 ${passed && progress && i < progress.leg ? "bg-[#00736F]" : "bg-slate-200"}`} aria-hidden="true" />}
                        <span className={`relative z-10 w-6 h-6 rounded-full grid place-items-center shrink-0 ${passed ? "bg-[#00736F] text-white" : "bg-white border-2 border-slate-300"}`}>
                          {passed && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                        </span>
                        <div className="min-w-0 pt-0.5">
                          <div className={`text-sm font-black ${passed ? "text-[#0F172A]" : "text-slate-500"}`}>{p.name}</div>
                          {busHere && (
                            <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-black text-[#D96B27] bg-[#FFF4EC] px-2.5 py-1 rounded-full">
                              <Bus className="w-3.5 h-3.5" aria-hidden="true" />
                              الحافلة في الطريق إلى {progress!.next.name.replace(/^(الانطلاق|العودة): /, "")} ({Math.round(progress!.along * 100)}% من المرحلة)
                            </div>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              {bus && progress && (
                <a href={`https://www.google.com/maps/dir/?api=1&origin=${bus.lat},${bus.lng}&destination=${progress.next.at.lat},${progress.next.at.lng}&travelmode=driving`} target="_blank" rel="noreferrer"
                  className="w-full sm:w-auto sm:flex-1 h-11 rounded-full bg-[#00736F] text-white text-sm font-black inline-flex items-center justify-center gap-2">
                  <ExternalLink className="w-4 h-4" aria-hidden="true" /> الطريق في خرائط Google
                </a>
              )}
              {live.driver_phone && (
                <a href={`tel:${live.driver_phone}`} className="w-full sm:w-auto h-11 px-5 rounded-full bg-[#F4F6F8] text-sm font-black inline-flex items-center justify-center gap-2">
                  <Phone className="w-4 h-4 text-[#00736F]" aria-hidden="true" /> السائق {live.driver_name ?? ""}
                </a>
              )}
              <button type="button" onClick={load} className="w-full sm:w-auto h-11 px-5 rounded-full bg-[#F4F6F8] text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer">
                <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" /> تحديث
              </button>
            </div>
            <p className="text-[11px] text-slate-500">يتحدّث الموقع كل 15 ثانية. أوقات الوصول تقديرية حسب المسافة.</p>
          </div>
        )}
      </div>
    </div>
  );
}
