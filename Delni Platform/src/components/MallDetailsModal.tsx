import { useEffect, useState } from "react";
import {
  BadgePercent,
  CalendarX,
  ChevronLeft,
  ChevronRight,
  Clock3,
  ExternalLink,
  Info,
  Layers,
  MapPin,
  Navigation,
  Phone,
  Store,
  X,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { NearbyPlaces } from "@/components/NearbyPlaces";
import { closedDayLabel, hoursLabel, openState, serviceInfo, type Mall } from "@/lib/malls";

/** Directions link: the stored map link when it is one, otherwise a Google Maps search by name and city. */
export function mallMapsLink(mall: Mall): string {
  return /^https?:\/\//i.test(mall.mapsUrl)
    ? mall.mapsUrl
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${mall.name} ${mall.city}`)}`;
}

export function MallDetailsModal({
  mall,
  onClose,
  onOpenNearby,
}: {
  mall: Mall | null;
  onClose: () => void;
  onOpenNearby?: (id: string) => void;
}) {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";
  const [photo, setPhoto] = useState(0);

  useEffect(() => setPhoto(0), [mall?.id]);

  useEffect(() => {
    if (!mall) return;
    const count = mall.photos.length;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") setPhoto((p) => (dir === "rtl" ? (p + 1) % count : (p - 1 + count) % count));
      if (e.key === "ArrowRight") setPhoto((p) => (dir === "rtl" ? (p - 1 + count) % count : (p + 1) % count));
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [mall, onClose, dir]);

  if (!mall) return null;

  const state = openState(mall, isAr);
  const count = mall.photos.length;
  const next = () => setPhoto((p) => (p + 1) % count);
  const prev = () => setPhoto((p) => (p - 1 + count) % count);
  const facts = [
    { icon: Clock3, label: isAr ? "ساعات العمل" : "Opening hours", value: hoursLabel(mall, isAr) },
    { icon: CalendarX, label: isAr ? "أيام العمل" : "Working days", value: closedDayLabel(mall.closedDay, isAr) },
    mall.storesCount ? { icon: Store, label: isAr ? "المحلات" : "Stores", value: isAr ? `${mall.storesCount} محلاً تقريباً` : `About ${mall.storesCount} stores` } : null,
    mall.floorsCount ? { icon: Layers, label: isAr ? "الطوابق" : "Floors", value: isAr ? `${mall.floorsCount} ${mall.floorsCount <= 10 ? "طوابق" : "طابقاً"}` : `${mall.floorsCount} floors` } : null,
  ].filter(Boolean) as { icon: typeof Clock3; label: string; value: string }[];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 bg-[#0B1424]/70 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
      dir={dir}
      role="dialog"
      aria-modal="true"
      aria-label={mall.name}
    >
      <div
        className="relative w-full sm:max-w-4xl max-h-[94vh] sm:max-h-[90vh] overflow-y-auto overflow-x-hidden bg-white rounded-t-3xl sm:rounded-3xl shadow-[0_30px_80px_-30px_rgba(0,0,0,0.6)] animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Gallery */}
        <div className="relative h-60 sm:h-80 bg-slate-900 overflow-hidden">
          {mall.photos.map((src, i) => (
            <img
              key={src + i}
              src={src}
              alt={i === photo ? mall.name : ""}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${i === photo ? "opacity-100" : "opacity-0"}`}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/30 pointer-events-none" />

          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? "إغلاق" : "Close"}
            className="absolute top-3 end-3 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-800 grid place-items-center shadow-md cursor-pointer transition active:scale-95"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>

          {count > 1 && (
            <>
              <button type="button" onClick={dir === "rtl" ? next : prev} aria-label={isAr ? "الصورة السابقة" : "Previous photo"}
                className="absolute top-1/2 -translate-y-1/2 left-3 w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 text-white grid place-items-center cursor-pointer backdrop-blur-sm transition active:scale-95">
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <button type="button" onClick={dir === "rtl" ? prev : next} aria-label={isAr ? "الصورة التالية" : "Next photo"}
                className="absolute top-1/2 -translate-y-1/2 right-3 w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 text-white grid place-items-center cursor-pointer backdrop-blur-sm transition active:scale-95">
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </>
          )}

          <div className="absolute bottom-0 inset-x-0 p-4 sm:p-6 text-white">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className={`inline-flex items-center gap-1.5 text-xs font-black px-3 py-1 rounded-full ${state.open ? "bg-emerald-500 text-white" : "bg-white/90 text-slate-800"}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${state.open ? "bg-white" : "bg-rose-500"}`} />
                {state.label}
                <span className="font-bold opacity-80">· {state.hint}</span>
              </span>
              {mall.discountPct > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-black px-3 py-1 rounded-full bg-[#D96B27] text-white">
                  <BadgePercent className="w-3.5 h-3.5" aria-hidden="true" />
                  {isAr ? `خصم ${mall.discountPct}% لرواد دلّني` : `${mall.discountPct}% off for Delni users`}
                </span>
              )}
            </div>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight drop-shadow">{mall.name}</h2>
            <p className="mt-1 text-sm text-white/90 inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4" aria-hidden="true" />
              {[mall.city, mall.address].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>

        {count > 1 && (
          <div className="flex gap-2 px-4 sm:px-6 pt-3 overflow-x-auto">
            {mall.photos.map((src, i) => (
              <button
                key={src + i}
                type="button"
                onClick={() => setPhoto(i)}
                aria-label={isAr ? `الصورة ${i + 1}` : `Photo ${i + 1}`}
                aria-pressed={i === photo}
                className={`shrink-0 w-20 h-14 rounded-xl overflow-hidden cursor-pointer transition ${i === photo ? "ring-2 ring-[#00736F] ring-offset-2" : "opacity-70 hover:opacity-100"}`}
              >
                <img src={src} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}

        <div className="p-4 sm:p-6 space-y-6">
          {/* Key facts */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {facts.map((f) => (
              <div key={f.label} className="rounded-2xl bg-[#F4F6F8] p-3.5">
                <f.icon className="w-5 h-5 text-[#00736F]" aria-hidden="true" />
                <div className="mt-2 text-[11px] font-bold text-slate-500">{f.label}</div>
                <div className="text-sm font-black text-[#0F172A] leading-snug">{f.value}</div>
              </div>
            ))}
          </div>
          {mall.hoursNote && (
            <p className="-mt-3 text-xs font-bold text-slate-600 inline-flex items-start gap-1.5">
              <Info className="w-4 h-4 text-[#D96B27] shrink-0" aria-hidden="true" />
              {mall.hoursNote}
            </p>
          )}

          {mall.description && (
            <section>
              <h3 className="text-base font-black text-[#0F172A] mb-1.5">{isAr ? "عن المكان" : "About"}</h3>
              <p className="text-[15px] leading-relaxed text-slate-700 whitespace-pre-line">{mall.description}</p>
            </section>
          )}

          {mall.services.length > 0 && (
            <section>
              <h3 className="text-base font-black text-[#0F172A] mb-2.5">{isAr ? "الخدمات المتوفرة" : "Services"}</h3>
              <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {mall.services.map((s) => {
                  const info = serviceInfo(s);
                  return (
                    <li key={s} className="flex items-center gap-2.5 rounded-xl border border-slate-200 px-3 py-2.5">
                      <span className="w-8 h-8 shrink-0 rounded-lg bg-[#00736F]/10 text-[#00736F] grid place-items-center">
                        <info.icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <span className="text-[13px] font-bold text-slate-800">{info.label(isAr)}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {mall.discountPct > 0 && (
            <div className="rounded-2xl bg-[#FFF4EC] p-4 flex items-start gap-3">
              <span className="w-10 h-10 shrink-0 rounded-xl bg-[#D96B27] text-white grid place-items-center">
                <BadgePercent className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <div className="text-sm font-black text-[#7A3A10]">
                  {isAr ? `خصم ${mall.discountPct}% لرواد منصة دلّني` : `${mall.discountPct}% off for Delni users`}
                </div>
                <p className="text-xs text-[#7A3A10]/80 mt-0.5 leading-relaxed">
                  {isAr ? "اعرض حسابك في دلّني أو تذكرة رحلتك عند المحلات المشاركة داخل المول." : "Show your Delni account or trip ticket at the participating stores."}
                </p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <a
              href={mallMapsLink(mall)}
              target="_blank"
              rel="noreferrer"
              className="w-full sm:w-auto sm:flex-1 shrink-0 h-12 rounded-full bg-[#00736F] hover:bg-[#005B57] text-white font-black text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Navigation className="w-4 h-4" aria-hidden="true" />
              {isAr ? "الاتجاهات في خرائط Google" : "Directions in Google Maps"}
              <ExternalLink className="w-3.5 h-3.5 opacity-70" aria-hidden="true" />
            </a>
            {mall.phone && (
              <a
                href={`tel:${mall.phone.replace(/[^0-9+]/g, "")}`}
                className="w-full sm:w-56 shrink-0 h-12 rounded-full bg-[#F4F6F8] hover:bg-slate-200 text-[#0F172A] font-black text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Phone className="w-4 h-4 text-[#00736F]" aria-hidden="true" />
                <span dir="ltr">{mall.phone}</span>
              </a>
            )}
          </div>

          <NearbyPlaces kind="mall" id={mall.id} mapsUrl={mall.mapsUrl} city={mall.city} onOpenSameKind={onOpenNearby} />
        </div>
      </div>
    </div>
  );
}
