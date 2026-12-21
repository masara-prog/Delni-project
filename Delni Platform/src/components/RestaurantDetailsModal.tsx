import { useEffect, useState } from "react";
import { BadgePercent, Car, Check, ChevronDown, ChevronLeft, ChevronRight, Clock3, CreditCard, Expand, Images, Link2, MapPin, MessageCircle, Navigation, Pause, Phone, Play, Sparkles, Store, Trees, UtensilsCrossed, Wifi, X } from "lucide-react";
import { ExperiencesButton } from "@/components/TouristExperiences";
import { useLanguage } from "@/lib/i18n";
import { FavoriteButton } from "@/components/FavoriteButton";
import { DiscountPassButton } from "@/components/DiscountPass";
import { RestaurantBranches } from "@/components/RestaurantBranches";
import { restaurantCategory } from "@/lib/restaurantCategory";
import type { Branch } from "@/lib/branches";

export type RestaurantData = {
  id: string;
  name: string;
  category?: string;
  type: string;
  city: string;
  address: string;
  phone: string;
  mapsQuery: string;
  rating: number;
  ratingWord: string;
  reviewsCount: number;
  priceRange: string;
  hours: string;
  specialty: string;
  photos: string[];
  signatureDishes?: string[];
  features?: string[];
  description?: string;
  discountPct?: number;
  partnership_status?: string;
  whatsapp?: string;
  contract_start_date?: string;
  contract_end_date?: string;
  branches?: Branch[];
};

const SLIDE_MS = 4000;

const CATEGORY_NAME: Record<string, { ar: string; en: string }> = {
  traditional: { ar: "مأكولات شعبية", en: "Traditional" },
  seafood: { ar: "مأكولات بحرية", en: "Seafood" },
  fastfood: { ar: "وجبات سريعة", en: "Fast food" },
  international: { ar: "مطعم عالمي", en: "International" },
  cafe: { ar: "مقهى", en: "Café" },
};

/** An icon for a feature name, so the chips read at a glance */
function featureIcon(f: string) {
  if (/واي|wifi|إنترنت/i.test(f)) return Wifi;
  if (/موقف|سيار|parking/i.test(f)) return Car;
  if (/بطاق|دفع|card/i.test(f)) return CreditCard;
  if (/خارجي|حديق|outdoor|تراس/i.test(f)) return Trees;
  return Sparkles;
}

/**
 * A restaurant's details window, in the same look as the mall window: photos that play like a story, the name on the
 * photo, three short facts in one row, the description, the features folded behind a button, the branches in one
 * slim line, and the contact bar at the bottom.
 */
export function RestaurantDetailsModal({
  restaurant,
  open,
  onClose,
}: {
  restaurant: RestaurantData | null;
  open: boolean;
  onClose: () => void;
}) {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";
  const [activePhoto, setActivePhoto] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [autoPlay, setAutoPlay] = useState(true);
  const [hovering, setHovering] = useState(false);
  const [showFeatures, setShowFeatures] = useState(false);

  const defaultPhotos = ["/assets/restaurant-libya.jpg", "/assets/ai_food.jpg", "/assets/cafe-libya.jpg"];
  const photos = restaurant?.photos && restaurant.photos.length > 0 ? restaurant.photos : defaultPhotos;
  const count = photos.length;

  useEffect(() => {
    if (open) {
      setActivePhoto(0);
      setAutoPlay(true);
      setShowFeatures(false);
    }
  }, [open, restaurant]);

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

  if (!open || !restaurant) return null;

  const discountPct = Number(restaurant.discountPct) || 0;
  const category = restaurantCategory(restaurant.type || "", restaurant.name);
  const catName = CATEGORY_NAME[category] ?? CATEGORY_NAME.traditional;
  const branchCount = restaurant.branches?.length ?? 0;
  const features = Array.isArray(restaurant.features) ? restaurant.features.filter(Boolean) : [];

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({ title: restaurant.name, text: `${restaurant.name} في ${restaurant.city} على منصة دلّني السياحية`, url: window.location.href }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const whatsappPhone = (restaurant.whatsapp || restaurant.phone || "").replace(/[^0-9]/g, "");
  const mapsHref = restaurant.mapsQuery
    ? restaurant.mapsQuery.startsWith("http")
      ? restaurant.mapsQuery
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(restaurant.mapsQuery)}`
    : "";

  const facts = [
    { icon: Clock3, tone: "bg-amber-50 border-amber-100", ic: "bg-[#D96B27]", val: "text-amber-800", label: isAr ? "ساعات العمل" : "Hours", value: restaurant.hours || (isAr ? "يومياً" : "Daily") },
    { icon: UtensilsCrossed, tone: "bg-teal-50 border-teal-100", ic: "bg-teal-600", val: "text-teal-800", label: isAr ? "الصنف" : "Type", value: isAr ? catName.ar : catName.en },
    branchCount > 1
      ? { icon: Store, tone: "bg-violet-50 border-violet-100", ic: "bg-violet-600", val: "text-violet-800", label: isAr ? "الفروع" : "Branches", value: isAr ? `${branchCount} ${branchCount === 2 ? "فرعان" : branchCount <= 10 ? "فروع" : "فرعاً"}` : `${branchCount} branches` }
      : { icon: MapPin, tone: "bg-sky-50 border-sky-100", ic: "bg-sky-600", val: "text-sky-800", label: isAr ? "المدينة" : "City", value: restaurant.city },
  ];

  return (
    <>
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-y-auto bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
        dir={dir}
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label={restaurant.name}
      >
        <div
          className="relative bg-white dark:bg-slate-900 rounded-3xl shadow-[0_30px_80px_-30px_rgba(0,0,0,0.6)] max-w-3xl w-full my-auto overflow-hidden flex flex-col border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 animate-in zoom-in-95 duration-300"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top strip */}
          <div className="bg-gradient-to-l from-[#D96B27] to-[#9A4614] text-white px-4 py-2 text-[11.5px] font-black flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full shrink-0 bg-emerald-300 animate-ping" />
              <UtensilsCrossed className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{isAr ? "مطعم ومقهى معتمد على دلّني" : "Verified restaurant on Delni"}</span>
            </span>
            <span className="shrink-0 bg-white/15 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold inline-flex items-center gap-1">
              <Images className="w-3.5 h-3.5" aria-hidden="true" />
              {isAr ? `${count} ${count === 1 ? "صورة" : "صور"}` : `${count} photo${count === 1 ? "" : "s"}`}
            </span>
          </div>

          {/* Floating actions */}
          <div className="absolute top-12 end-4 z-30 flex items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              title={isAr ? "مشاركة المطعم" : "Share"}
              className="w-9 h-9 rounded-full bg-white/90 hover:bg-white text-slate-700 shadow-lg grid place-items-center transition hover:scale-105 active:scale-95 cursor-pointer border border-slate-200"
            >
              {copiedLink ? <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" /> : <Link2 className="w-4 h-4" aria-hidden="true" />}
            </button>
            <FavoriteButton itemType="restaurant" itemId={restaurant.id} itemTitle={restaurant.name} size="md" />
            <button
              type="button"
              onClick={onClose}
              aria-label={isAr ? "إغلاق" : "Close"}
              className="w-9 h-9 rounded-full bg-white/90 hover:bg-red-50 hover:text-red-600 text-slate-700 shadow-lg grid place-items-center transition hover:scale-105 active:scale-95 cursor-pointer border border-slate-200"
            >
              <X className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>
          </div>

          {/* Cinematic slideshow */}
          <div
            className="relative h-56 sm:h-64 w-full bg-slate-950 overflow-hidden group select-none shrink-0"
            onMouseEnter={() => setHovering(true)}
            onMouseLeave={() => setHovering(false)}
          >
            <img src={photos[activePhoto]} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-40 scale-110" />
            {photos.map((src, i) => (
              <img
                key={src + i}
                src={src}
                alt={i === activePhoto ? restaurant.name : ""}
                onClick={() => (count > 1 ? next() : setLightboxOpen(true))}
                className={`absolute inset-0 z-10 w-full h-full object-cover ${count > 1 ? "cursor-pointer" : "cursor-zoom-in"} transition-[opacity,transform] duration-700 ease-out ${
                  i === activePhoto ? "opacity-100 scale-100 group-hover:scale-105" : "opacity-0 scale-110"
                }`}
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
                    <UtensilsCrossed className="w-3 h-3" aria-hidden="true" />
                    {isAr ? catName.ar : catName.en}
                  </span>
                  {discountPct > 0 && (
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-black px-2 py-0.5 rounded-full bg-[#D96B27]">
                      <BadgePercent className="w-3 h-3" aria-hidden="true" />
                      {isAr ? `خصم ${discountPct}% لرواد دلّني` : `${discountPct}% Delni discount`}
                    </span>
                  )}
                </div>
                <h2 className="text-xl sm:text-2xl font-black drop-shadow-md leading-tight">{restaurant.name}</h2>
                <p className="text-[11.5px] text-slate-200 inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  {[restaurant.city, restaurant.address && restaurant.address !== restaurant.city ? restaurant.address : ""].filter(Boolean).join(" · ")}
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
            {/* Three facts in one row */}
            <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${facts.length}, minmax(0, 1fr))` }}>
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

            {(restaurant.description || restaurant.specialty) && (
              <p className="text-[12.5px] leading-6 text-slate-600 dark:text-slate-300">{restaurant.description || restaurant.specialty}</p>
            )}

            {/* Features, folded */}
            {features.length > 0 && (
              <div className="rounded-2xl ring-1 ring-slate-200 dark:ring-slate-700 overflow-hidden">
                <button type="button" onClick={() => setShowFeatures((v) => !v)} aria-expanded={showFeatures} className="w-full flex items-center gap-2 px-3 h-10 text-[12px] font-black text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer transition">
                  <span className="flex -space-x-1.5 rtl:space-x-reverse">
                    {features.slice(0, 3).map((f) => {
                      const I = featureIcon(f);
                      return (
                        <span key={f} className="w-6 h-6 rounded-full bg-[#D96B27]/10 text-[#D96B27] ring-2 ring-white dark:ring-slate-900 grid place-items-center">
                          <I className="w-3 h-3" aria-hidden="true" />
                        </span>
                      );
                    })}
                  </span>
                  {isAr ? `المزايا المتوفرة (${features.length})` : `Features (${features.length})`}
                  <ChevronDown className={`ms-auto w-4 h-4 transition-transform duration-300 ${showFeatures ? "rotate-180" : ""}`} aria-hidden="true" />
                </button>
                <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${showFeatures ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                  <div className="overflow-hidden">
                    <div className="flex flex-wrap gap-1.5 px-3 pb-3">
                      {features.map((f) => {
                        const I = featureIcon(f);
                        return (
                          <span key={f} className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-slate-50 dark:bg-slate-800 ring-1 ring-slate-200 dark:ring-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                            <I className="w-3 h-3 text-[#D96B27]" aria-hidden="true" />
                            {f}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Its branches, nearest to the tourist first */}
          {branchCount > 1 && <RestaurantBranches restaurantName={restaurant.name} branches={restaurant.branches!} />}

          <div className="px-4 sm:px-6 pb-3">
            <ExperiencesButton type="restaurant" id={String(restaurant.id)} title={restaurant.name} />
          </div>

          {discountPct > 0 && (
            <div className="px-4 sm:px-6 pb-4">
              <DiscountPassButton kind="restaurant" id={String(restaurant.id)} discount={discountPct} />
            </div>
          )}

          {/* Contact bar */}
          <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900 p-3 sm:px-5 flex items-center gap-2">
            <span className="hidden sm:inline text-[11px] font-bold text-slate-500 me-auto">{isAr ? "تواصل مع المطعم مباشرة" : "Contact the restaurant"}</span>
            {whatsappPhone && (
              <a href={`https://wa.me/218${whatsappPhone.replace(/^(218|0)/, "")}`} target="_blank" rel="noreferrer" className="press flex-1 sm:flex-none h-10 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[12px] inline-flex items-center justify-center gap-1.5 transition">
                <MessageCircle className="w-4 h-4" aria-hidden="true" /> {isAr ? "واتساب" : "WhatsApp"}
              </a>
            )}
            {restaurant.phone && (
              <a href={`tel:${restaurant.phone}`} className="press flex-1 sm:flex-none h-10 px-3.5 rounded-xl bg-[#D96B27] hover:bg-[#C45C1C] text-white font-black text-[12px] inline-flex items-center justify-center gap-1.5 transition" dir="ltr">
                <Phone className="w-4 h-4" aria-hidden="true" /> {restaurant.phone}
              </a>
            )}
            {mapsHref && (
              <a href={mapsHref} target="_blank" rel="noreferrer" className="press flex-1 sm:flex-none h-10 px-3.5 rounded-xl bg-white dark:bg-slate-800 ring-1 ring-slate-200 dark:ring-slate-700 hover:ring-slate-300 text-slate-800 dark:text-slate-200 font-black text-[12px] inline-flex items-center justify-center gap-1.5 transition">
                <Navigation className="w-4 h-4" aria-hidden="true" /> {isAr ? "الاتجاهات" : "Directions"}
              </a>
            )}
          </div>
        </div>
      </div>

      {/* ── 4. LIGHTBOX ZOOM MODAL (High-Res View) ── */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[120] bg-black/95 backdrop-blur-xl flex flex-col items-center justify-between p-4 animate-in fade-in duration-200 select-none"
          onClick={() => setLightboxOpen(false)}
          dir={dir}
        >
          {/* Top Bar */}
          <div className="w-full flex items-center justify-between text-white z-10 p-2" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3">
              <span className="text-sm font-black text-amber-400">
                {restaurant.name} · {restaurant.city}
              </span>
              <span className="text-xs text-slate-400">
                ({activePhoto + 1} / {photos.length})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 text-white font-black text-xl flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Main Zoomed Photo */}
          <div className="relative flex-1 flex items-center justify-center w-full max-w-5xl my-auto">
            <img
              src={photos[activePhoto]}
              alt={restaurant.name}
              className="max-h-[75vh] max-w-full object-contain rounded-2xl shadow-md border border-white/10"
              onClick={(e) => e.stopPropagation()}
            />
          </div>

          {/* Bottom Thumbnails */}
          <div className="flex items-center gap-2 overflow-x-auto p-2 max-w-full z-10" onClick={(e) => e.stopPropagation()}>
            {photos.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActivePhoto(idx)}
                className={`w-16 h-12 rounded-lg overflow-hidden border-2 transition cursor-pointer shrink-0 ${
                  activePhoto === idx ? "border-amber-400 scale-105" : "border-transparent opacity-60 hover:opacity-100"
                }`}
              >
                <img src={p} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
