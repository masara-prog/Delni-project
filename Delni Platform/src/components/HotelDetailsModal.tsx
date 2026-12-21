import { useState, useEffect } from "react";
import { ExperiencesButton } from "@/components/TouristExperiences";
import { useLanguage } from "@/lib/i18n";
import { NearbyPlaces } from "@/components/NearbyPlaces";
import { FavoriteButton } from "@/components/FavoriteButton";
import { DiscountPassButton } from "@/components/DiscountPass";
import { amenityIcon, STAY_LOOK } from "@/components/HotelCards";
import { BadgePercent, BedDouble, Check, ChevronDown, ChevronLeft, ChevronRight, Clock3, Expand, Images, Link2, MapPin, MessageCircle, Navigation, Pause, Phone, Play, Star, X } from "lucide-react";

export type HotelData = {
  id: string;
  name: string;
  city: string;
  address: string;
  mapsQuery: string;
  phone: string;
  stars: number;
  partnership_status: string;
  photos: string[];
  price?: number;
  originalPrice?: number;
  rating?: number;
  ratingWord?: string;
  reviewsCount?: number;
  discountPct?: number;
  propertyType?: string;
  badge?: string;
  description?: string;
  working_hours?: string;
  contract_start_date?: string;
  contract_end_date?: string;
  whatsapp?: string;
  amenities?: string[];
};

const SLIDE_MS = 4000;

/**
 * A stay's details window, in the same look as the restaurant and mall windows: photos that play like a story, the
 * name, kind and stars on the photo, three short facts in one row, the description, the amenities folded behind a
 * button, the places near it, and the contact bar at the bottom.
 */
export function HotelDetailsModal({
  hotel,
  open,
  onClose,
  onOpenNearby,
}: {
  hotel: HotelData | null;
  open: boolean;
  onClose: () => void;
  // Opens another place of the same kind (picked in "nearby places") in this window
  onOpenNearby?: (id: string) => void;
}) {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";
  const [activePhoto, setActivePhoto] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [autoPlay, setAutoPlay] = useState(true);
  const [hovering, setHovering] = useState(false);
  const [showAmenities, setShowAmenities] = useState(false);

  const photos = hotel?.photos && hotel.photos.length > 0 ? hotel.photos : ["/assets/ai_hotel.jpg"];
  const count = photos.length;

  useEffect(() => {
    if (open) {
      setActivePhoto(0);
      setAutoPlay(true);
      setShowAmenities(false);
    }
  }, [open, hotel]);

  useEffect(() => {
    if (!open || !autoPlay || hovering || lightboxOpen || count <= 1) return;
    const t = setTimeout(() => setActivePhoto((p) => (p + 1) % count), SLIDE_MS);
    return () => clearTimeout(t);
  }, [open, autoPlay, hovering, lightboxOpen, count, activePhoto]);

  const next = () => setActivePhoto((p) => (p + 1) % count);
  const prev = () => setActivePhoto((p) => (p - 1 + count) % count);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (lightboxOpen) setLightboxOpen(false);
        else onClose();
      }
      if (e.key === "ArrowLeft") (dir === "rtl" ? next : prev)();
      if (e.key === "ArrowRight") (dir === "rtl" ? prev : next)();
    };
    if (open) {
      window.addEventListener("keydown", onKey);
      document.body.style.overflow = "hidden";
    }
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, onClose, lightboxOpen, count, dir]);

  if (!open || !hotel) return null;

  const discountPct = Number(hotel.discountPct) || 0;
  const look = STAY_LOOK[hotel.propertyType || "hotel"] ?? STAY_LOOK.hotel;
  const amenities = Array.isArray(hotel.amenities) ? hotel.amenities.filter(Boolean) : [];
  const whatsappNumber = (hotel.whatsapp || hotel.phone || "").replace(/\D/g, "");
  const mapsHref = hotel.mapsQuery?.startsWith("http") ? hotel.mapsQuery : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(hotel.mapsQuery || `${hotel.name} ${hotel.city}`)}`;

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({ title: hotel.name, text: `${hotel.name} في ${hotel.city} على منصة دلّني السياحية`, url: window.location.href }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const facts = [
    { icon: Clock3, tone: "bg-amber-50 border-amber-100", ic: "bg-[#D96B27]", val: "text-amber-800", label: isAr ? "الاستقبال" : "Reception", value: hotel.working_hours || (isAr ? "على مدار الساعة" : "24 hours") },
    { icon: BedDouble, tone: "bg-teal-50 border-teal-100", ic: "bg-teal-600", val: "text-teal-800", label: isAr ? "نوع الإقامة" : "Stay", value: isAr ? look.ar : look.en },
    { icon: Star, tone: "bg-violet-50 border-violet-100", ic: "bg-violet-600", val: "text-violet-800", label: isAr ? "التصنيف" : "Rating", value: hotel.stars ? (isAr ? `${hotel.stars} ${hotel.stars <= 2 ? "نجمة" : "نجوم"}` : `${hotel.stars} stars`) : isAr ? "غير مصنف" : "Unrated" },
  ];

  return (
    <>
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-y-auto bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
        dir={dir}
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label={hotel.name}
      >
        <div
          className="relative bg-white dark:bg-slate-900 rounded-3xl shadow-[0_30px_80px_-30px_rgba(0,0,0,0.6)] max-w-3xl w-full my-auto overflow-hidden flex flex-col border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 animate-in zoom-in-95 duration-300"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top strip */}
          <div className="bg-gradient-to-l from-[#0B4F57] to-[#06343A] text-white px-4 py-2 text-[11.5px] font-black flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full shrink-0 bg-emerald-300 animate-ping" />
              <BedDouble className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{isAr ? "مكان إقامة معتمد على دلّني" : "Verified stay on Delni"}</span>
            </span>
            <span className="shrink-0 bg-white/15 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold inline-flex items-center gap-1">
              <Images className="w-3.5 h-3.5" aria-hidden="true" />
              {isAr ? `${count} ${count === 1 ? "صورة" : "صور"}` : `${count} photo${count === 1 ? "" : "s"}`}
            </span>
          </div>

          {/* Floating actions */}
          <div className="absolute top-12 end-4 z-30 flex items-center gap-2">
            <button type="button" onClick={handleShare} title={isAr ? "مشاركة" : "Share"} className="w-9 h-9 rounded-full bg-white/90 hover:bg-white text-slate-700 shadow-lg grid place-items-center transition hover:scale-105 active:scale-95 cursor-pointer border border-slate-200">
              {copiedLink ? <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" /> : <Link2 className="w-4 h-4" aria-hidden="true" />}
            </button>
            <FavoriteButton itemType="hotel" itemId={hotel.id} itemTitle={hotel.name} size="md" />
            <button type="button" onClick={onClose} aria-label={isAr ? "إغلاق" : "Close"} className="w-9 h-9 rounded-full bg-white/90 hover:bg-red-50 hover:text-red-600 text-slate-700 shadow-lg grid place-items-center transition hover:scale-105 active:scale-95 cursor-pointer border border-slate-200">
              <X className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>
          </div>

          {/* Cinematic slideshow */}
          <div className="relative h-56 sm:h-64 w-full bg-slate-950 overflow-hidden group select-none shrink-0" onMouseEnter={() => setHovering(true)} onMouseLeave={() => setHovering(false)}>
            <img src={photos[activePhoto]} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-40 scale-110" />
            {photos.map((src, i) => (
              <img
                key={src + i}
                src={src}
                alt={i === activePhoto ? hotel.name : ""}
                onClick={() => (count > 1 ? next() : setLightboxOpen(true))}
                className={`absolute inset-0 z-10 w-full h-full object-cover ${count > 1 ? "cursor-pointer" : "cursor-zoom-in"} transition-[opacity,transform] duration-700 ease-out ${i === activePhoto ? "opacity-100 scale-100 group-hover:scale-105" : "opacity-0 scale-110"}`}
              />
            ))}
            <div className="absolute inset-0 z-10 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-black/40 pointer-events-none" />

            {count > 1 && (
              <div className={`absolute top-3 z-20 flex gap-1 ${dir === "rtl" ? "left-40 right-4" : "left-4 right-40"}`} dir="ltr">
                {photos.map((_, i) => (
                  <button key={i} type="button" onClick={() => setActivePhoto(i)} aria-label={isAr ? `الصورة ${i + 1}` : `Photo ${i + 1}`} className="flex-1 h-1 rounded-full bg-white/30 overflow-hidden cursor-pointer">
                    <span
                      key={`${activePhoto}-${i}-${autoPlay && !hovering}`}
                      className={`block h-full bg-white rounded-full ${i < activePhoto ? "w-full" : i > activePhoto ? "w-0" : autoPlay && !hovering && !lightboxOpen ? "mall-story-fill" : "w-full"}`}
                      style={i === activePhoto ? { animationDuration: `${SLIDE_MS}ms` } : undefined}
                    />
                  </button>
                ))}
              </div>
            )}

            {count > 1 && (
              <>
                <button type="button" onClick={dir === "rtl" ? next : prev} aria-label={isAr ? "الصورة التالية" : "Previous photo"} className="absolute z-20 top-1/2 -translate-y-1/2 left-3 w-9 h-9 rounded-full bg-black/45 hover:bg-black/70 text-white grid place-items-center backdrop-blur-sm cursor-pointer transition opacity-0 group-hover:opacity-100 focus-visible:opacity-100 active:scale-95">
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <button type="button" onClick={dir === "rtl" ? prev : next} aria-label={isAr ? "الصورة السابقة" : "Next photo"} className="absolute z-20 top-1/2 -translate-y-1/2 right-3 w-9 h-9 rounded-full bg-black/45 hover:bg-black/70 text-white grid place-items-center backdrop-blur-sm cursor-pointer transition opacity-0 group-hover:opacity-100 focus-visible:opacity-100 active:scale-95">
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </>
            )}

            {/* Identity */}
            <div className="absolute bottom-3 inset-x-4 z-20 flex flex-wrap items-end justify-between gap-3 text-white pointer-events-none">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-black px-2 py-0.5 rounded-full bg-white/90 text-slate-800">
                    <BedDouble className="w-3 h-3" aria-hidden="true" />
                    {isAr ? look.ar : look.en}
                  </span>
                  {hotel.stars > 0 && (
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-black/45 backdrop-blur-sm text-[#F2C46D]" aria-label={`${hotel.stars} نجوم`}>
                      {Array.from({ length: Math.min(5, hotel.stars) }).map((_, i) => <Star key={i} className="w-3 h-3 fill-current" aria-hidden="true" />)}
                    </span>
                  )}
                  {discountPct > 0 && (
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-black px-2 py-0.5 rounded-full bg-[#D96B27]">
                      <BadgePercent className="w-3 h-3" aria-hidden="true" />
                      {isAr ? `خصم ${discountPct}% لرواد دلّني` : `${discountPct}% Delni discount`}
                    </span>
                  )}
                </div>
                <h2 className="text-xl sm:text-2xl font-black drop-shadow-md leading-tight">{hotel.name}</h2>
                <p className="text-[11.5px] text-slate-200 inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  {[hotel.city, hotel.address && hotel.address !== hotel.city ? hotel.address : ""].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="flex items-center gap-1.5 pointer-events-auto">
                {count > 1 && (
                  <button type="button" onClick={() => setAutoPlay((v) => !v)} aria-label={autoPlay ? (isAr ? "إيقاف العرض" : "Pause") : isAr ? "تشغيل العرض" : "Play"} className="w-8 h-8 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-md border border-white/20 grid place-items-center cursor-pointer transition">
                    {autoPlay ? <Pause className="w-3.5 h-3.5" aria-hidden="true" /> : <Play className="w-3.5 h-3.5" aria-hidden="true" />}
                  </button>
                )}
                <button type="button" onClick={() => setLightboxOpen(true)} className="h-8 px-2.5 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-md border border-white/20 text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer transition">
                  <Expand className="w-3.5 h-3.5" aria-hidden="true" />
                  {isAr ? "تكبير" : "Zoom"}
                </button>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-5 space-y-3">
            <div className="grid grid-cols-3 gap-2">
              {facts.map((f) => (
                <div key={f.label} className={`ms-in p-2.5 rounded-2xl border ${f.tone} dark:bg-slate-800 dark:border-slate-700 flex flex-col sm:flex-row items-center sm:items-start gap-1.5 sm:gap-2 text-center sm:text-start min-w-0`}>
                  <span className={`w-8 h-8 rounded-xl ${f.ic} text-white grid place-items-center shrink-0`}>
                    <f.icon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 w-full">
                    <div className="text-[10px] font-black text-slate-500 dark:text-slate-400">{f.label}</div>
                    <div className={`text-[11.5px] font-black ${f.val} dark:text-white leading-snug line-clamp-2`}>{f.value}</div>
                  </div>
                </div>
              ))}
            </div>

            {hotel.description && <p className="text-[12.5px] leading-6 text-slate-600 dark:text-slate-300">{hotel.description}</p>}

            {amenities.length > 0 && (
              <div className="rounded-2xl ring-1 ring-slate-200 dark:ring-slate-700 overflow-hidden">
                <button type="button" onClick={() => setShowAmenities((v) => !v)} aria-expanded={showAmenities} className="w-full flex items-center gap-2 px-3 h-10 text-[12px] font-black text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer transition">
                  <span className="flex -space-x-1.5 rtl:space-x-reverse">
                    {amenities.slice(0, 3).map((a) => {
                      const I = amenityIcon(a);
                      return (
                        <span key={a} className="w-6 h-6 rounded-full bg-[#00736F]/10 text-[#00736F] ring-2 ring-white dark:ring-slate-900 grid place-items-center">
                          <I className="w-3 h-3" aria-hidden="true" />
                        </span>
                      );
                    })}
                  </span>
                  {isAr ? `المرافق والخدمات (${amenities.length})` : `Amenities (${amenities.length})`}
                  <ChevronDown className={`ms-auto w-4 h-4 transition-transform duration-300 ${showAmenities ? "rotate-180" : ""}`} aria-hidden="true" />
                </button>
                <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${showAmenities ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                  <div className="overflow-hidden">
                    <div className="flex flex-wrap gap-1.5 px-3 pb-3">
                      {amenities.map((a) => {
                        const I = amenityIcon(a);
                        return (
                          <span key={a} className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-slate-50 dark:bg-slate-800 ring-1 ring-slate-200 dark:ring-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                            <I className="w-3 h-3 text-[#00736F]" aria-hidden="true" />
                            {a}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* The hotels and restaurants closest to this place */}
            <NearbyPlaces kind="hotel" id={String(hotel.id)} mapsUrl={hotel.mapsQuery} city={hotel.city} onOpenSameKind={onOpenNearby} />
          </div>

          <div className="px-4 sm:px-6 pb-3">
            <ExperiencesButton type="hotel" id={String(hotel.id)} title={hotel.name} />
          </div>

          {discountPct > 0 && (
            <div className="px-4 sm:px-6 pb-4">
              <DiscountPassButton kind="hotel" id={String(hotel.id)} discount={discountPct} />
            </div>
          )}

          {/* Contact bar */}
          <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900 p-3 sm:px-5 flex items-center gap-2">
            <span className="hidden sm:inline text-[11px] font-bold text-slate-500 me-auto">{isAr ? "تواصل مع الفندق مباشرة للاستعلام والحجز" : "Contact the hotel directly"}</span>
            {whatsappNumber && (
              <a
                href={`https://wa.me/218${whatsappNumber.replace(/^(218|0+)/, "")}?text=${encodeURIComponent(`مرحباً، أود الاستفسار عن ${hotel.name} بعد الاطلاع عليه عبر منصة دلّني السياحية.`)}`}
                target="_blank"
                rel="noreferrer"
                className="press flex-1 sm:flex-none h-10 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[12px] inline-flex items-center justify-center gap-1.5 transition"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" /> {isAr ? "واتساب" : "WhatsApp"}
              </a>
            )}
            {hotel.phone && (
              <a href={`tel:${hotel.phone}`} className="press flex-1 sm:flex-none h-10 px-3.5 rounded-xl bg-[#0B4F57] hover:bg-[#083C42] text-white font-black text-[12px] inline-flex items-center justify-center gap-1.5 transition" dir="ltr">
                <Phone className="w-4 h-4" aria-hidden="true" /> {hotel.phone}
              </a>
            )}
            <a href={mapsHref} target="_blank" rel="noreferrer" className="press flex-1 sm:flex-none h-10 px-3.5 rounded-xl bg-white dark:bg-slate-800 ring-1 ring-slate-200 dark:ring-slate-700 hover:ring-slate-300 text-slate-800 dark:text-slate-200 font-black text-[12px] inline-flex items-center justify-center gap-1.5 transition">
              <Navigation className="w-4 h-4" aria-hidden="true" /> {isAr ? "الاتجاهات" : "Directions"}
            </a>
          </div>
        </div>
      </div>

      {/* ── FULL-SCREEN LIGHTBOX ── */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[150] bg-slate-950/95 backdrop-blur-2xl flex flex-col justify-between p-4 sm:p-6 animate-in fade-in duration-200 select-none"
          onClick={() => setLightboxOpen(false)}
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between text-white max-w-6xl mx-auto w-full" onClick={(e) => e.stopPropagation()}>
            <div className="space-y-0.5">
              <h3 className="font-black text-lg sm:text-xl">{hotel.name}</h3>
              <p className="text-xs text-slate-400 font-medium">
                {hotel.city} ({activePhoto + 1} / {photos.length})
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label={isAr ? "إغلاق" : "Close"}
              className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Main Stage Image */}
          <div className="relative max-w-5xl mx-auto w-full my-auto flex items-center justify-center max-h-[72vh]" onClick={(e) => e.stopPropagation()}>
            <img
              src={photos[activePhoto]}
              alt={hotel.name}
              className="max-h-[72vh] max-w-full rounded-2xl object-contain shadow-md border border-white/20"
            />
            {/* Prev/Next */}
            <button
              type="button"
              onClick={() => setActivePhoto((prev) => (prev - 1 + photos.length) % photos.length)}
              className="absolute left-3 w-12 h-12 rounded-full bg-black/70 hover:bg-black text-white border border-white/20 shadow-md flex items-center justify-center transition cursor-pointer"
            >
              {dir === "rtl" ? <ChevronRight className="w-5 h-5" aria-hidden="true" /> : <ChevronLeft className="w-5 h-5" aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={() => setActivePhoto((prev) => (prev + 1) % photos.length)}
              className="absolute right-3 w-12 h-12 rounded-full bg-black/70 hover:bg-black text-white border border-white/20 shadow-md flex items-center justify-center transition cursor-pointer"
            >
              {dir === "rtl" ? <ChevronLeft className="w-5 h-5" aria-hidden="true" /> : <ChevronRight className="w-5 h-5" aria-hidden="true" />}
            </button>
          </div>

          {/* Bottom Thumbnails */}
          <div className="max-w-xl mx-auto w-full flex items-center justify-center gap-2 overflow-x-auto py-2" onClick={(e) => e.stopPropagation()}>
            {photos.map((p, idx) => (
              <div
                key={idx}
                onClick={() => setActivePhoto(idx)}
                className={`w-16 h-12 rounded-xl overflow-hidden cursor-pointer border-2 transition ${
                  activePhoto === idx ? "border-amber-400 scale-110 shadow-lg" : "border-white/20 opacity-60 hover:opacity-100"
                }`}
              >
                <img src={p} alt="" className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
