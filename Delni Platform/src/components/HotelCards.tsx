import { useState } from "react";
import { BadgePercent, BedDouble, Car, ChevronLeft, Coffee, Dumbbell, Images, MapPin, Navigation, Sparkles, Star, Waves, Wifi, Wind } from "lucide-react";
import { FavoriteButton } from "@/components/FavoriteButton";
import { formatDistance } from "@/lib/nearby";
import { PhotoStack, usePhotoCycle, useTilt } from "@/components/RestaurantCards";

/* The hotels page cards, in the same family as the restaurant and mall cards: photos that play like stories, a small
   lift and tilt under the mouse, and only what helps choose a stay: the kind, the stars, where, how far, three
   amenities and the Delni discount. */

export type CardHotel = {
  id: string;
  name: string;
  city: string;
  address?: string;
  stars: number;
  propertyType?: string;
  description?: string;
  amenities?: string[];
  photos: string[];
  discountPct?: number;
};
type Dist = { km: number; approx: boolean };

export const STAY_LOOK: Record<string, { ar: string; en: string; tone: string }> = {
  hotel: { ar: "فندق", en: "Hotel", tone: "bg-[#00736F]" },
  resort: { ar: "منتجع", en: "Resort", tone: "bg-sky-600" },
  apartment: { ar: "شقق فندقية", en: "Apartments", tone: "bg-violet-600" },
  heritage: { ar: "مخيم صحراوي", en: "Desert camp", tone: "bg-amber-700" },
};

const AMENITY_ICONS: { re: RegExp; icon: typeof Wifi }[] = [
  { re: /واي|wifi|إنترنت|انترنت/i, icon: Wifi },
  { re: /مسبح|سباح|pool|شاطئ/i, icon: Waves },
  { re: /موقف|سيار|parking/i, icon: Car },
  { re: /إفطار|فطور|مطعم|breakfast|كافي/i, icon: Coffee },
  { re: /رياض|جيم|gym|نادي/i, icon: Dumbbell },
  { re: /تكييف|تبريد|air/i, icon: Wind },
];
export const amenityIcon = (a: string) => AMENITY_ICONS.find((x) => x.re.test(a))?.icon ?? Sparkles;

function Stars({ n, light }: { n: number; light?: boolean }) {
  if (!n) return null;
  return (
    <span className={`inline-flex items-center gap-0.5 ${light ? "text-[#F2C46D]" : "text-amber-500"}`} aria-label={`${n} نجوم`}>
      {Array.from({ length: Math.min(5, n) }).map((_, i) => (
        <Star key={i} className="w-3 h-3 fill-current" aria-hidden="true" />
      ))}
    </span>
  );
}

function AmenityChips({ list, light }: { list: string[]; light?: boolean }) {
  if (!list.length) return null;
  return (
    <span className="inline-flex items-center gap-1 min-w-0">
      {list.slice(0, 3).map((a) => {
        const I = amenityIcon(a);
        return (
          <span key={a} title={a} className={`inline-flex items-center gap-1 h-6 px-2 rounded-full text-[10.5px] font-bold max-w-[110px] ${light ? "bg-white/10 text-white/85" : "bg-teal-50 text-[#0B5F5B]"}`}>
            <I className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{a}</span>
          </span>
        );
      })}
      {list.length > 3 && <span className={`text-[10.5px] font-black ${light ? "text-white/60" : "text-slate-400"}`}>+{list.length - 3}</span>}
    </span>
  );
}

export function SpotlightHotel({ h, distance, isAr, onOpen }: { h: CardHotel; distance?: Dist; isAr: boolean; onOpen: () => void }) {
  const [hover, setHover] = useState(false);
  const photo = usePhotoCycle(h.photos.length, hover, 0);
  const tilt = useTilt();
  const look = STAY_LOOK[h.propertyType || "hotel"] ?? STAY_LOOK.hotel;
  return (
    <article
      ref={tilt.ref}
      onClick={onOpen}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen())}
      onPointerEnter={() => setHover(true)}
      onPointerMove={tilt.move}
      onPointerLeave={() => (setHover(false), tilt.reset())}
      role="button"
      tabIndex={0}
      className="ms-card ms-in group relative grid md:grid-cols-[1.15fr_1fr] bg-[#0B1424] text-white rounded-[30px] overflow-hidden cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-[#00736F]/40"
    >
      <div className="relative h-56 md:h-auto md:min-h-[290px] overflow-hidden bg-slate-900">
        <PhotoStack r={h} photo={photo} hover={hover} eager tall />
        <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-l from-[#0B1424] via-[#0B1424]/10 to-transparent" />
        <div className="absolute top-6 end-4 z-10" onClick={(e) => e.stopPropagation()}>
          <FavoriteButton itemType="hotel" itemId={h.id} itemTitle={h.name} size="sm" />
        </div>
      </div>
      <div className="relative p-5 sm:p-7 flex flex-col justify-center gap-3.5">
        <span className="ms-glow absolute -top-24 -start-24 w-64 h-64 rounded-full bg-[#00736F]/30 blur-3xl pointer-events-none" aria-hidden />
        <div className="relative flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-black px-2.5 py-1 rounded-full bg-[#F2C46D] text-[#3B2A06]">
            <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
            {isAr ? "الأقرب إليك" : "Closest to you"}
          </span>
          <span className={`text-[11px] font-black px-2.5 py-1 rounded-full text-white ${look.tone}`}>{isAr ? look.ar : look.en}</span>
          <Stars n={h.stars} light />
        </div>
        <div className="relative">
          <h3 className="text-2xl sm:text-[28px] font-black tracking-[-0.02em] leading-[1.15]">{h.name}</h3>
          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[13px] font-bold text-white/80">
            <span className="inline-flex items-center gap-1"><MapPin className="w-4 h-4" aria-hidden="true" />{h.city}</span>
            {distance && <span className="px-2 py-0.5 rounded-full bg-white/15 text-xs font-black">{formatDistance(distance.km, distance.approx, isAr)}</span>}
          </p>
        </div>
        {h.description && <p className="relative text-[13px] leading-6 text-white/70 line-clamp-2 max-w-xl">{h.description}</p>}
        <div className="relative"><AmenityChips list={h.amenities ?? []} light /></div>
        <div className="relative flex flex-wrap items-center gap-3 pt-1">
          <span className="press inline-flex items-center gap-1.5 h-11 px-5 rounded-full bg-[#D96B27] group-hover:bg-[#C45C1C] text-white font-black text-[13px] transition-colors">
            {isAr ? "التفاصيل والمرافق" : "Details & amenities"}
            <ChevronLeft className={`w-4 h-4 transition-transform group-hover:-translate-x-1 ${isAr ? "" : "rotate-180"}`} aria-hidden="true" />
          </span>
          {(h.discountPct ?? 0) > 0 && (
            <span className="inline-flex items-center gap-1.5 text-[13px] font-black text-[#F2C46D]">
              <BadgePercent className="w-4 h-4" aria-hidden="true" />
              {isAr ? `خصم ${h.discountPct}% لرواد دلّني` : `${h.discountPct}% off with Delni`}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export function HotelCard({ h, index, seen, distance, isAr, onOpen, className = "" }: { h: CardHotel; index: number; seen: boolean; distance?: Dist; isAr: boolean; onOpen: () => void; className?: string }) {
  const [hover, setHover] = useState(false);
  const photo = usePhotoCycle(h.photos.length, hover, index + 1);
  const tilt = useTilt();
  const look = STAY_LOOK[h.propertyType || "hotel"] ?? STAY_LOOK.hotel;
  return (
    <article
      ref={tilt.ref}
      onClick={onOpen}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen())}
      onPointerEnter={() => setHover(true)}
      onPointerMove={tilt.move}
      onPointerLeave={() => (setHover(false), tilt.reset())}
      role="button"
      tabIndex={0}
      style={{ animationDelay: `${Math.min(index, 8) * 80}ms` }}
      className={`ms-card ${seen ? "ms-in" : "opacity-0"} group relative bg-white rounded-[24px] overflow-hidden cursor-pointer flex flex-col outline-none ring-1 ring-slate-200/80 focus-visible:ring-4 focus-visible:ring-[#00736F]/30 ${className}`}
    >
      <div className="relative h-48 overflow-hidden bg-slate-900">
        <PhotoStack r={h} photo={photo} hover={hover} eager={index < 6} />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06121F]/85 via-transparent to-black/10" />
        <span className={`absolute top-5 start-3.5 z-10 text-[11px] font-black px-2.5 py-1 rounded-full text-white ${look.tone}`}>{isAr ? look.ar : look.en}</span>
        <div className="absolute top-4 end-3 z-10" onClick={(e) => e.stopPropagation()}>
          <FavoriteButton itemType="hotel" itemId={h.id} itemTitle={h.name} size="sm" />
        </div>
        {h.photos.length > 1 && (
          <span className="absolute bottom-3 end-3 z-10 inline-flex items-center gap-1 text-[11px] font-black px-2 py-1 rounded-full bg-black/45 text-white backdrop-blur-md tabular-nums">
            <Images className="w-3.5 h-3.5" aria-hidden="true" />{h.photos.length}
          </span>
        )}
        {(h.discountPct ?? 0) > 0 && (
          <span className="absolute bottom-3 start-3 z-10 inline-flex items-center gap-1 text-[12px] font-black px-2.5 py-1 rounded-full bg-[#F2C46D] text-[#3B2A06] shadow-[0_8px_20px_-8px_rgba(242,196,109,.9)]">
            <BadgePercent className="w-3.5 h-3.5" aria-hidden="true" />
            {isAr ? `خصم ${h.discountPct}%` : `${h.discountPct}% off`}
          </span>
        )}
      </div>
      <div className="p-4 flex-1 flex flex-col gap-2">
        <div>
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="text-[16px] font-black text-[#0F172A] leading-tight truncate group-hover:text-[#00736F] transition-colors">{h.name}</h3>
            <span className="shrink-0"><Stars n={h.stars} /></span>
          </div>
          <p className="mt-1 flex items-center gap-2 text-[12px] font-bold text-slate-600 min-w-0">
            <span className="inline-flex items-center gap-1 min-w-0"><MapPin className="w-3.5 h-3.5 shrink-0 text-[#00736F]" aria-hidden="true" /><span className="truncate">{[h.city, h.address && h.address !== h.city ? h.address : ""].filter(Boolean).join(" · ")}</span></span>
            {distance && <span className="shrink-0 text-[11px] font-black px-2 py-0.5 rounded-full bg-teal-50 text-[#00736F]">{formatDistance(distance.km, distance.approx, isAr)}</span>}
          </p>
        </div>
        {h.description && <p className="text-[12px] leading-[1.35rem] text-slate-500 line-clamp-2">{h.description}</p>}
        <div className="mt-auto pt-2 flex items-center justify-between gap-2 border-t border-slate-100">
          {h.amenities?.length ? (
            <AmenityChips list={h.amenities.slice(0, 2)} />
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-black text-slate-500"><BedDouble className="w-3.5 h-3.5" aria-hidden="true" />{isAr ? "إقامة معتمدة" : "Verified stay"}</span>
          )}
          <span className="shrink-0 inline-flex items-center gap-0.5 text-[11.5px] font-black text-[#D96B27]">
            {isAr ? "التفاصيل" : "Details"}
            <ChevronLeft className={`w-4 h-4 transition-transform group-hover:-translate-x-1 ${isAr ? "" : "rotate-180 group-hover:translate-x-1"}`} aria-hidden="true" />
          </span>
        </div>
      </div>
    </article>
  );
}
