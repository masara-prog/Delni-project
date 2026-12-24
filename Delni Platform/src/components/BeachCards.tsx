import { useState } from "react";
import { ArrowLeft, Check, MapPin, Navigation, Ticket, Waves } from "lucide-react";
import { formatDistance, type Distance } from "@/lib/nearby";
import { PhotoStack, usePhotoCycle, useTilt } from "@/components/RestaurantCards";
import type { ExploreItem } from "@/components/ExploreGallery";

/*
 * The beaches page: the nearest beach first as a wide spotlight, then postcards. Both move like the hotel and restaurant
 * cards (story photos that run faster under the mouse, a small tilt and a light), in the page's sea colour. Each card
 * shows only what helps choose: the kind, the entry fee, how far, and three features.
 */

const SEA = "#0E7490";
const FALLBACK = ["/assets/dest-harbor-coast.jpg"];

function distLabel(d: Distance) {
  return d.approx && d.km < 1 ? "في مدينتك" : formatDistance(d.km, d.approx, true);
}

function Entry({ entry, light }: { entry?: ExploreItem["entry"]; light?: boolean }) {
  if (!entry) return null;
  return (
    <span
      className={`inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-1 rounded-full ${
        entry.free ? (light ? "bg-emerald-400/20 text-emerald-200 ring-1 ring-emerald-300/40" : "bg-emerald-50 text-emerald-700") : light ? "bg-amber-400/20 text-amber-200 ring-1 ring-amber-300/40" : "bg-amber-50 text-amber-800"
      }`}
    >
      <Ticket className="w-3 h-3" aria-hidden="true" />
      {entry.free ? "دخول مجاني" : entry.label.replace("الدخول ", "")}
    </span>
  );
}

export function BeachSpotlight({ item, distance: d, onOpen }: { item: ExploreItem; distance?: Distance; onOpen: () => void }) {
  const [hover, setHover] = useState(false);
  const photos = item.photos.length ? item.photos : FALLBACK;
  const photo = usePhotoCycle(photos.length, hover, 0);
  const tilt = useTilt();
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
      className="ms-card ms-in group relative grid md:grid-cols-[1.2fr_1fr] rounded-[30px] overflow-hidden cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-cyan-700/40 text-white"
      style={{ background: "linear-gradient(135deg,#062635,#0B3B4A 55%,#0E5566)" }}
    >
      <div className="relative h-60 md:h-auto md:min-h-[320px] overflow-hidden bg-slate-900">
        <PhotoStack r={{ name: item.name, photos }} photo={photo} hover={hover} eager tall />
        <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-l from-[#062635] via-[#062635]/10 to-transparent" />
        <span className="absolute top-6 start-4 z-10 inline-flex items-center gap-1.5 text-xs font-black px-3 py-1.5 rounded-full bg-[#F2C46D] text-[#3B2A06] shadow-lg">
          <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
          الأقرب إليك
        </span>
      </div>
      <div className="relative p-6 sm:p-8 flex flex-col justify-center gap-4">
        {/* Soft waves behind the text */}
        <svg aria-hidden="true" className="beach-wave absolute bottom-0 inset-x-0 w-full h-24 text-cyan-300/10" viewBox="0 0 600 100" preserveAspectRatio="none">
          <path fill="currentColor" d="M0 60 C 100 20 200 100 300 60 S 500 20 600 60 V100 H0Z" />
          <path fill="currentColor" d="M0 75 C 120 45 240 105 360 75 S 520 45 600 75 V100 H0Z" opacity=".6" />
        </svg>
        <div className="relative flex flex-wrap items-center gap-2">
          {item.tag && <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-cyan-400/20 text-cyan-100 ring-1 ring-cyan-300/30">{item.tag}</span>}
          <Entry entry={item.entry} light />
          {d && <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-white/10" dir="ltr">{distLabel(d)}</span>}
        </div>
        <div className="relative">
          <h2 className="text-3xl sm:text-[34px] font-black tracking-[-0.02em] leading-tight">{item.name}</h2>
          <p className="mt-1.5 text-sm font-bold text-white/70 inline-flex items-center gap-1.5"><MapPin className="w-4 h-4" aria-hidden="true" />{item.place}</p>
        </div>
        {item.description && <p className="relative text-sm leading-7 text-white/75 line-clamp-2 max-w-xl">{item.description}</p>}
        {(item.chips ?? []).length > 0 && (
          <div className="relative flex flex-wrap gap-1.5">
            {(item.chips ?? []).slice(0, 4).map((c) => (
              <span key={c} className="inline-flex items-center gap-1 text-[11.5px] font-bold px-2.5 py-1 rounded-full bg-white/10 text-white/85">
                <Check className="w-3 h-3 text-cyan-300" strokeWidth={3} aria-hidden="true" />
                {c}
              </span>
            ))}
          </div>
        )}
        <span className="relative mt-1 inline-flex w-fit items-center gap-2 h-11 ps-5 pe-4 rounded-full bg-white text-[#062635] text-sm font-black group-hover:bg-[#D96B27] group-hover:text-white transition-colors duration-300">
          اكتشف الوجهة
          <ArrowLeft className="w-4 h-4 transition-transform duration-300 group-hover:-translate-x-1" aria-hidden="true" />
        </span>
      </div>
    </article>
  );
}

/** A postcard: the photo fills the card, the name and the facts sit on a frosted strip at the bottom. */
export function BeachCard({ item, index, distance: d, onOpen }: { item: ExploreItem; index: number; distance?: Distance; onOpen: () => void }) {
  const [hover, setHover] = useState(false);
  const photos = item.photos.length ? item.photos : FALLBACK;
  const photo = usePhotoCycle(photos.length, hover, index + 1);
  const tilt = useTilt();
  const chips = (item.chips ?? []).slice(0, 3);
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
      style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}
      className="ms-card ms-in group relative h-[400px] rounded-[28px] overflow-hidden cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-cyan-700/40 bg-slate-900 text-white"
    >
      <PhotoStack r={{ name: item.name, photos }} photo={photo} hover={hover} eager={index < 3} />
      <div className="absolute inset-0 bg-gradient-to-t from-[#041B26] via-[#041B26]/20 to-transparent" />

      <div className="absolute top-6 inset-x-4 z-10 flex items-center justify-between gap-2">
        {item.tag ? <span className="text-[11px] font-black px-2.5 py-1 rounded-full text-white shadow" style={{ background: SEA }}>{item.tag}</span> : <span />}
        {d && <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-md" dir="ltr">{distLabel(d)}</span>}
      </div>

      <div className="absolute bottom-3 inset-x-3 z-10 rounded-[22px] bg-white/10 backdrop-blur-xl ring-1 ring-white/20 p-4 transition-transform duration-500 group-hover:-translate-y-1">
        <h3 className="text-xl font-black leading-tight drop-shadow">{item.name}</h3>
        <div className="mt-1.5 flex items-center gap-2 text-[12.5px] font-bold text-white/80">
          <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{item.place}</span>
          <span className="ms-auto"><Entry entry={item.entry} light /></span>
        </div>
        {chips.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {chips.map((c) => (
              <span key={c} className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-black/25 text-white/90">
                <Waves className="w-3 h-3 text-cyan-300" aria-hidden="true" />
                {c}
              </span>
            ))}
            {(item.chips ?? []).length > 3 && <span className="text-[11px] font-black text-white/60 self-center">+{(item.chips ?? []).length - 3}</span>}
          </div>
        )}
        {/* Grows in under the mouse */}
        <span className="grid grid-rows-[0fr] group-hover:grid-rows-[1fr] transition-[grid-template-rows] duration-500">
          <span className="overflow-hidden">
            <span className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-black text-[#F2C46D]">
              التفاصيل والطريق
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </span>
        </span>
      </div>
    </article>
  );
}
