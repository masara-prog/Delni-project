import { useEffect, useState } from "react";
import { ExperiencesButton } from "@/components/TouristExperiences";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Expand,
  Images,
  Layers,
  Link2,
  MapPin,
  Navigation,
  Pause,
  Phone,
  Play,
  ShoppingBag,
  Sparkles,
  Store,
  X,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { hoursLabel, openState, serviceInfo, type Mall } from "@/lib/malls";

/** Directions link: the stored map link when it is one, otherwise a Google Maps search by name and city. */
export function mallMapsLink(mall: Mall): string {
  return /^https?:\/\//i.test(mall.mapsUrl)
    ? mall.mapsUrl
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${mall.name} ${mall.city}`)}`;
}

const SLIDE_MS = 3500;

/**
 * A mall's details, in the same style as the restaurant and hotel windows: a cinematic slideshow (auto-plays, pauses
 * on hover, opens full screen), coloured key facts, the services, and the contact bar at the bottom.
 */
export function MallDetailsModal({ mall, onClose }: { mall: Mall | null; onClose: () => void }) {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";
  const [photo, setPhoto] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [hovering, setHovering] = useState(false);
  const [lightbox, setLightbox] = useState(false);
  const [copied, setCopied] = useState(false);

  const count = mall?.photos.length ?? 0;

  useEffect(() => {
    setPhoto(0);
    setAutoPlay(true);
    setLightbox(false);
  }, [mall?.id]);

  // Slideshow
  useEffect(() => {
    if (!mall || !autoPlay || hovering || lightbox || count <= 1) return;
    const t = setInterval(() => setPhoto((p) => (p + 1) % count), SLIDE_MS);
    return () => clearInterval(t);
  }, [mall, autoPlay, hovering, lightbox, count]);

  // Keyboard and page scroll lock
  useEffect(() => {
    if (!mall) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") (lightbox ? setLightbox(false) : onClose());
      if (count <= 1) return;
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
  }, [mall, onClose, dir, count, lightbox]);

  if (!mall) return null;

  const state = openState(mall, isAr);
  const next = () => setPhoto((p) => (p + 1) % count);
  const prev = () => setPhoto((p) => (p - 1 + count) % count);

  const share = () => {
    const url = `${window.location.origin}/malls?open=${encodeURIComponent(mall.id)}`;
    if (navigator.share) {
      navigator.share({ title: mall.name, text: isAr ? `${mall.name} في ${mall.city} على منصة دلّني` : `${mall.name}, ${mall.city} on Delni`, url }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const facts = [
    { icon: Clock3, tone: "amber", label: isAr ? "ساعات العمل" : "Opening hours", value: hoursLabel(mall, isAr), hint: state.hint },
    mall.storesCount
      ? { icon: Store, tone: "violet", label: isAr ? "المحلات" : "Stores", value: isAr ? `${mall.storesCount} محلاً تقريباً` : `About ${mall.storesCount} stores`, hint: isAr ? "ماركات محلية وعالمية" : "Local & global brands" }
      : null,
    mall.floorsCount
      ? { icon: Layers, tone: "sky", label: isAr ? "الطوابق" : "Floors", value: isAr ? `${mall.floorsCount} ${mall.floorsCount <= 10 ? "طوابق" : "طابقاً"}` : `${mall.floorsCount} floors`, hint: isAr ? "مساحات تسوّق واسعة" : "Wide shopping space" }
      : null,
  ].filter(Boolean) as { icon: typeof Clock3; tone: string; label: string; value: string; hint: string }[];

  const TONES: Record<string, { box: string; icon: string; value: string }> = {
    amber: { box: "bg-amber-50 border-amber-100", icon: "bg-[#D96B27]", value: "text-amber-800" },
    teal: { box: "bg-teal-50 border-teal-100", icon: "bg-teal-600", value: "text-teal-800" },
    violet: { box: "bg-violet-50 border-violet-100", icon: "bg-violet-600", value: "text-violet-800" },
    sky: { box: "bg-sky-50 border-sky-100", icon: "bg-sky-600", value: "text-sky-800" },
  };

  const phone = mall.phone.replace(/[^0-9+]/g, "");

  return (
    <>
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-y-auto bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
        onClick={onClose}
        dir={dir}
        role="dialog"
        aria-modal="true"
        aria-label={mall.name}
      >
        <div
          className="relative bg-white rounded-3xl shadow-[0_30px_80px_-30px_rgba(0,0,0,0.6)] max-w-3xl w-full my-auto overflow-hidden flex flex-col border border-slate-200 animate-in zoom-in-95 duration-300"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top strip */}
          <div className="bg-gradient-to-l from-[#00736F] to-[#0B4F4C] text-white px-4 py-2 text-xs font-black flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 min-w-0">
              <span className={`w-2 h-2 rounded-full shrink-0 ${state.open ? "bg-emerald-300 animate-ping" : "bg-rose-400"}`} />
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{isAr ? "مول ومركز تجاري معتمد على دلّني" : "Verified mall on Delni"}</span>
            </span>
            <span className="shrink-0 bg-white/15 px-3 py-0.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1">
              <Images className="w-3.5 h-3.5" aria-hidden="true" />
              {isAr ? `${count} ${count === 1 ? "صورة" : "صور"}` : `${count} photo${count === 1 ? "" : "s"}`}
            </span>
          </div>

          {/* Floating actions */}
          <div className="absolute top-12 end-4 z-30 flex items-center gap-2">
            <button
              type="button"
              onClick={share}
              title={isAr ? "مشاركة المول" : "Share"}
              className="w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-700 shadow-lg grid place-items-center transition hover:scale-105 active:scale-95 cursor-pointer border border-slate-200"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" /> : <Link2 className="w-4 h-4" aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={isAr ? "إغلاق" : "Close"}
              className="w-10 h-10 rounded-full bg-white/90 hover:bg-red-50 hover:text-red-600 text-slate-700 shadow-lg grid place-items-center transition hover:scale-105 active:scale-95 cursor-pointer border border-slate-200"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Cinematic slideshow */}
          <div
            className="relative h-60 sm:h-72 w-full bg-slate-950 overflow-hidden group select-none shrink-0"
            onMouseEnter={() => setHovering(true)}
            onMouseLeave={() => setHovering(false)}
          >
            {/* Blurred ambient copy behind the photo */}
            <img src={mall.photos[photo]} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-40 scale-110" />

            {mall.photos.map((src, i) => (
              <img
                key={src + i}
                src={src}
                alt={i === photo ? mall.name : ""}
                onClick={() => (count > 1 ? next() : setLightbox(true))}
                title={count > 1 ? (isAr ? "انقر للصورة التالية" : "Click for the next photo") : undefined}
                className={`absolute inset-0 z-10 w-full h-full object-cover ${count > 1 ? "cursor-pointer" : "cursor-zoom-in"} transition-[opacity,transform] duration-700 ease-out ${
                  i === photo ? "opacity-100 scale-100 group-hover:scale-105" : "opacity-0 scale-110"
                }`}
              />
            ))}

            <div className="absolute inset-0 z-10 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-black/40 pointer-events-none" />

            {/* Story-style progress bars */}
            {count > 1 && (
              <div className={`absolute top-3 z-20 flex gap-1 ${dir === "rtl" ? "left-32 right-4" : "left-4 right-32"}`} dir="ltr">
                {mall.photos.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setPhoto(i)}
                    aria-label={isAr ? `الصورة ${i + 1}` : `Photo ${i + 1}`}
                    className="flex-1 h-1 rounded-full bg-white/30 overflow-hidden cursor-pointer"
                  >
                    <span
                      key={`${photo}-${i}-${autoPlay && !hovering}`}
                      className={`block h-full bg-white rounded-full ${i < photo ? "w-full" : i > photo ? "w-0" : autoPlay && !hovering && !lightbox ? "mall-story-fill" : "w-full"}`}
                      style={i === photo ? { animationDuration: `${SLIDE_MS}ms` } : undefined}
                    />
                  </button>
                ))}
              </div>
            )}

            {count > 1 && (
              <>
                <button
                  type="button"
                  onClick={dir === "rtl" ? next : prev}
                  aria-label={isAr ? "الصورة التالية" : "Previous photo"}
                  className="absolute z-20 top-1/2 -translate-y-1/2 left-3 w-10 h-10 rounded-full bg-black/45 hover:bg-black/70 text-white grid place-items-center backdrop-blur-sm cursor-pointer transition opacity-0 group-hover:opacity-100 focus-visible:opacity-100 active:scale-95"
                >
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={dir === "rtl" ? prev : next}
                  aria-label={isAr ? "الصورة السابقة" : "Next photo"}
                  className="absolute z-20 top-1/2 -translate-y-1/2 right-3 w-10 h-10 rounded-full bg-black/45 hover:bg-black/70 text-white grid place-items-center backdrop-blur-sm cursor-pointer transition opacity-0 group-hover:opacity-100 focus-visible:opacity-100 active:scale-95"
                >
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </>
            )}

            {/* Identity */}
            <div className="absolute bottom-3 inset-x-4 z-20 flex flex-wrap items-end justify-between gap-3 text-white pointer-events-none">
              <div className="space-y-1.5 min-w-0">
                <span className={`inline-flex items-center gap-1.5 text-[11px] font-black px-2.5 py-1 rounded-full ${state.open ? "bg-emerald-500" : "bg-white/90 text-slate-800"}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${state.open ? "bg-white animate-pulse" : "bg-rose-500"}`} />
                  {state.label}
                  <span className="font-bold opacity-80">· {state.hint}</span>
                </span>
                <h2 className="text-2xl sm:text-3xl font-black drop-shadow-md leading-tight">{mall.name}</h2>
                <p className="text-xs text-slate-200 inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  {mall.city}
                  {mall.storesCount ? (
                    <>
                      <span>·</span>
                      <span className="text-amber-300 font-bold">{isAr ? `${mall.storesCount} محلاً` : `${mall.storesCount} stores`}</span>
                    </>
                  ) : null}
                </p>
              </div>
              <div className="flex items-center gap-2 pointer-events-auto">
                {count > 1 && (
                  <button
                    type="button"
                    onClick={() => setAutoPlay((v) => !v)}
                    aria-label={autoPlay ? (isAr ? "إيقاف العرض" : "Pause") : isAr ? "تشغيل العرض" : "Play"}
                    className="w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 backdrop-blur-md border border-white/20 grid place-items-center cursor-pointer transition"
                  >
                    {autoPlay ? <Pause className="w-3.5 h-3.5" aria-hidden="true" /> : <Play className="w-3.5 h-3.5" aria-hidden="true" />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setLightbox(true)}
                  className="h-8 px-3 rounded-full bg-black/55 hover:bg-black/80 backdrop-blur-md border border-white/20 text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer transition hover:scale-105"
                >
                  <Expand className="w-3.5 h-3.5" aria-hidden="true" />
                  {isAr ? "تكبير" : "Zoom"}
                  <span className="opacity-70 tabular-nums" dir="ltr">{photo + 1}/{count}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            {/* Key facts: one row, however many there are */}
            <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${facts.length}, minmax(0, 1fr))` }}>
              {facts.map((f) => {
                const t = TONES[f.tone];
                return (
                  <div key={f.label} className={`p-2.5 sm:p-3 rounded-2xl border flex flex-col sm:flex-row items-center sm:items-center gap-1.5 sm:gap-2.5 text-center sm:text-start transition hover:-translate-y-0.5 hover:shadow-md ${t.box}`}>
                    <span className={`w-9 h-9 rounded-xl ${t.icon} text-white grid place-items-center shrink-0 shadow-sm`}>
                      <f.icon className="w-4.5 h-4.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] font-black text-slate-500">{f.label}</div>
                      <div className={`text-[12.5px] font-black leading-tight ${t.value}`}>{f.value}</div>
                      <div className="hidden sm:block text-[11px] text-slate-500 font-semibold truncate">{f.hint}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {mall.description && (
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="text-xs font-black text-[#00736F] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  {isAr ? "نبذة تعريفية:" : "Overview:"}
                </div>
                <p className="text-[13px] text-slate-600 leading-relaxed font-medium whitespace-pre-line">{mall.description}</p>
              </div>
            )}

            {mall.services.length > 0 && <MallServices services={mall.services} isAr={isAr} />}
          </div>

          {/* Tourists' experiences: their photos and comments */}
          <div className="px-4 sm:px-6 py-3">
            <ExperiencesButton type="mall" id={String(mall.id)} title={mall.name} />
          </div>

          {/* Contact bar */}
          <div className="bg-white border-t border-slate-200 p-3 sm:px-5 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <span className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-200 text-[#00736F] grid place-items-center shrink-0">
                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <div className="text-[11px] font-black text-slate-900">{isAr ? "دليل تسوّق تعريفي (عرض فقط)" : "Shopping directory (info only)"}</div>
                <div className="text-[11px] text-slate-500 font-bold">{isAr ? "تواصل مباشرة مع إدارة المول" : "Contact the mall directly"}</div>
              </div>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              {phone && (
                <a
                  href={`tel:${phone}`}
                  className="px-4 py-2 rounded-xl bg-[#D96B27] hover:opacity-95 text-white font-black text-xs transition inline-flex items-center gap-1.5 shadow-sm hover:scale-105 active:scale-95"
                >
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  <span dir="ltr">{mall.phone}</span>
                </a>
              )}
              <a
                href={mallMapsLink(mall)}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-xl bg-[#00736F] hover:bg-[#005B57] text-white font-black text-xs transition inline-flex items-center gap-1.5 shadow-sm hover:scale-105 active:scale-95"
              >
                <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                {isAr ? "الاتجاهات" : "Directions"}
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Full-screen photos */}
      {lightbox && (
        <div className="fixed inset-0 z-[120] bg-black/95 backdrop-blur-xl flex flex-col items-center justify-between p-4 animate-in fade-in duration-200 select-none" onClick={() => setLightbox(false)} dir={dir}>
          <div className="w-full flex items-center justify-between text-white p-2" onClick={(e) => e.stopPropagation()}>
            <span className="text-sm font-black text-amber-400">
              {mall.name} · {mall.city} <span className="text-xs text-slate-400 font-bold">({photo + 1} / {count})</span>
            </span>
            <button type="button" onClick={() => setLightbox(false)} aria-label={isAr ? "إغلاق" : "Close"} className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 grid place-items-center cursor-pointer transition">
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
          <div className="relative flex-1 flex items-center justify-center w-full max-w-5xl">
            {count > 1 && (
              <button type="button" onClick={(e) => (e.stopPropagation(), dir === "rtl" ? next() : prev())} aria-label={isAr ? "التالية" : "Previous"} className="absolute left-0 sm:-left-14 w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 text-white grid place-items-center cursor-pointer">
                <ChevronLeft className="w-6 h-6" aria-hidden="true" />
              </button>
            )}
            <img key={photo} src={mall.photos[photo]} alt={mall.name} onClick={(e) => e.stopPropagation()} className="max-h-[75vh] max-w-full object-contain rounded-2xl border border-white/10 animate-in fade-in zoom-in-95 duration-300" />
            {count > 1 && (
              <button type="button" onClick={(e) => (e.stopPropagation(), dir === "rtl" ? prev() : next())} aria-label={isAr ? "السابقة" : "Next"} className="absolute right-0 sm:-right-14 w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 text-white grid place-items-center cursor-pointer">
                <ChevronRight className="w-6 h-6" aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 overflow-x-auto p-2 max-w-full" onClick={(e) => e.stopPropagation()}>
            {mall.photos.map((src, i) => (
              <button key={src + i} type="button" onClick={() => setPhoto(i)} className={`w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition ${i === photo ? "border-amber-400 scale-105" : "border-transparent opacity-60 hover:opacity-100"}`}>
                <img src={src} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

/** The services behind one button: a row of their icons, and a tap opens them as tiles. */
function MallServices({ services, isAr }: { services: string[]; isAr: boolean }) {
  const [open, setOpen] = useState(false);
  const infos = services.map((s) => ({ name: s, ...serviceInfo(s) }));
  return (
    <section className="rounded-2xl bg-gradient-to-br from-[#EAF4F3] to-white ring-1 ring-[#00736F]/15 overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="w-full p-3 sm:p-3.5 flex items-center gap-3 text-start cursor-pointer group"
      >
        <span className="w-10 h-10 rounded-xl bg-[#00736F] text-white grid place-items-center shrink-0 shadow-[0_8px_18px_-10px_rgba(0,115,111,.9)]">
          <ShoppingBag className="w-5 h-5" aria-hidden="true" />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-sm font-black text-[#0F172A]">{isAr ? "الخدمات المتوفرة" : "Services"} <span className="text-[#00736F]">({services.length})</span></span>
          <span className="block text-[11.5px] font-bold text-slate-500">{open ? (isAr ? "اضغط للإخفاء" : "Tap to hide") : isAr ? "اضغط لعرض كل الخدمات" : "Tap to see them all"}</span>
        </span>
        {!open && (
          <span className="hidden sm:flex -space-x-2 rtl:space-x-reverse" aria-hidden="true">
            {infos.slice(0, 5).map((i) => (
              <span key={i.name} className="w-8 h-8 rounded-full bg-white ring-2 ring-[#EAF4F3] text-[#00736F] grid place-items-center"><i.icon className="w-3.5 h-3.5" /></span>
            ))}
            {infos.length > 5 && <span className="w-8 h-8 rounded-full bg-[#00736F] ring-2 ring-[#EAF4F3] text-white text-[10px] font-black grid place-items-center">+{infos.length - 5}</span>}
          </span>
        )}
        <ChevronLeft className={`w-5 h-5 text-[#00736F] shrink-0 transition-transform duration-300 ${open ? "-rotate-90" : ""}`} aria-hidden="true" />
      </button>
      <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
        <div className="overflow-hidden">
          <ul className="px-3 pb-3 sm:px-3.5 sm:pb-3.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {infos.map((i, n) => (
              <li
                key={i.name}
                style={{ animationDelay: `${n * 35}ms` }}
                className={`${open ? "ex-pop" : ""} p-2.5 rounded-xl bg-white ring-1 ring-slate-200/80 flex items-center gap-2 transition hover:ring-[#00736F]/40 hover:-translate-y-0.5 hover:shadow-sm`}
              >
                <span className="w-8 h-8 rounded-lg bg-[#00736F]/10 text-[#00736F] grid place-items-center shrink-0"><i.icon className="w-4 h-4" aria-hidden="true" /></span>
                <span className="text-[12.5px] font-black text-slate-700 leading-tight">{i.label(isAr)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
