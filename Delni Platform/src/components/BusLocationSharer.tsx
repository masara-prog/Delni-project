import { useEffect, useRef, useState } from "react";
import { Loader2, MapPinOff, Navigation, Radio } from "lucide-react";
import { apiReportBusLocation } from "@/lib/tracking";

const SEND_EVERY_MS = 15000;

/**
 * The driver's side of live tracking: while the trip is on the road the browser's location is sent every 15 seconds
 * (not more often, to spare the battery and the server). It stops by itself when the trip is completed.
 */
export function BusLocationSharer({ license, onTrip }: { license: string; onTrip: boolean }) {
  const [state, setState] = useState<"off" | "locating" | "sharing" | "denied" | "unsupported" | "error">("off");
  const [lastSent, setLastSent] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, tick] = useState(0);
  const lastAt = useRef(0);
  const watch = useRef<number | null>(null);

  useEffect(() => {
    if (!onTrip || !license) return;
    if (typeof window === "undefined" || !("geolocation" in navigator) || !window.isSecureContext) {
      setState("unsupported");
      return;
    }
    setState("locating");
    watch.current = navigator.geolocation.watchPosition(
      async (pos) => {
        if (Date.now() - lastAt.current < SEND_EVERY_MS) return;
        lastAt.current = Date.now();
        const r = await apiReportBusLocation(license, {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          speed_kmh: pos.coords.speed != null ? Math.round(pos.coords.speed * 3.6 * 10) / 10 : null,
          heading: pos.coords.heading != null && !Number.isNaN(pos.coords.heading) ? Math.round(pos.coords.heading) % 360 : null,
          accuracy_m: Math.round(pos.coords.accuracy),
        });
        if (r.success) {
          setState("sharing");
          setLastSent(new Date());
          setError(null);
        } else {
          setState("error");
          setError(r.error);
        }
      },
      (err) => setState(err.code === err.PERMISSION_DENIED ? "denied" : "error"),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 },
    );
    const t = setInterval(() => tick((n) => n + 1), 5000);
    return () => {
      if (watch.current != null) navigator.geolocation.clearWatch(watch.current);
      watch.current = null;
      clearInterval(t);
      setState("off");
    };
  }, [onTrip, license]);

  if (!onTrip) return null;
  const ago = lastSent ? Math.round((Date.now() - lastSent.getTime()) / 1000) : null;
  return (
    <div role="status" className={`mb-4 p-3.5 rounded-2xl flex items-center gap-3 text-sm ${state === "sharing" ? "bg-emerald-50 text-emerald-900" : state === "denied" || state === "unsupported" || state === "error" ? "bg-amber-50 text-amber-900" : "bg-teal-50 text-teal-900"}`}>
      <span className="w-10 h-10 shrink-0 rounded-xl bg-white grid place-items-center">
        {state === "sharing" ? <Radio className="w-5 h-5 text-emerald-600 animate-pulse" aria-hidden="true" /> : state === "locating" ? <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> : state === "off" ? <Navigation className="w-5 h-5" aria-hidden="true" /> : <MapPinOff className="w-5 h-5" aria-hidden="true" />}
      </span>
      <div className="min-w-0">
        <div className="font-black">
          {state === "sharing" ? "موقع الحافلة يُرسل للمسافرين" : state === "locating" ? "نحدد موقع الحافلة…" : state === "denied" ? "لم تسمح للمتصفح بمعرفة الموقع" : state === "unsupported" ? "المتصفح لا يدعم تحديد الموقع هنا" : "تعذّر إرسال الموقع"}
        </div>
        <div className="text-xs opacity-80">
          {state === "sharing" && ago !== null ? `آخر إرسال قبل ${ago} ثانية. يتوقف تلقائياً عند تسجيل «مكتملة».` : state === "denied" ? "اسمح بالموقع من إعدادات المتصفح ليتابع المسافرون الحافلة." : state === "unsupported" ? "افتح لوحة السائق من التطبيق أو من رابط آمن (https)." : error || "يُرسل الموقع كل 15 ثانية أثناء الرحلة."}
        </div>
      </div>
    </div>
  );
}
