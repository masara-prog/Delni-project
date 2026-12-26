import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, MapPin, Ticket, Waves } from "lucide-react";
import { formatDistance, type Distance } from "@/lib/nearby";
import { PhotoStack, usePhotoCycle, useTilt } from "@/components/RestaurantCards";
import type { ExploreItem } from "@/components/ExploreGallery";

/*
 * The beaches page: five picks in a mosaic, then sliding rows of postcards. The cards move like the hotel and restaurant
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

/** A postcard: the photo fills the card, the name and the facts sit on a frosted strip at the bottom. */
export function BeachCard({ item, index, distance: d, onOpen, className = "h-[400px]", big = false }: { item: ExploreItem; index: number; distance?: Distance; onOpen: () => void; className?: string; big?: boolean }) {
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
      className={`ms-card ms-in group relative ${className} rounded-[28px] overflow-hidden cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-cyan-700/40 bg-slate-900 text-white`}
    >
      <PhotoStack r={{ name: item.name, photos }} photo={photo} hover={hover} eager={index < 3} />
      <div className="absolute inset-0 bg-gradient-to-t from-[#041B26] via-[#041B26]/20 to-transparent" />

      <div className="absolute top-6 inset-x-4 z-10 flex items-center justify-between gap-2">
        {item.tag ? <span className="text-[11px] font-black px-2.5 py-1 rounded-full text-white shadow" style={{ background: SEA }}>{item.tag}</span> : <span />}
        {d && <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-md" dir="ltr">{distLabel(d)}</span>}
      </div>

      <div className="absolute bottom-3 inset-x-3 z-10 rounded-[22px] bg-white/10 backdrop-blur-xl ring-1 ring-white/20 p-4 transition-transform duration-500 group-hover:-translate-y-1">
        <h3 className={`${big ? "text-2xl sm:text-3xl" : "text-xl"} font-black leading-tight drop-shadow`}>{item.name}</h3>
        {big && item.description && <p className="hidden sm:block mt-2 text-[13px] leading-6 text-white/80 line-clamp-2 max-w-xl">{item.description}</p>}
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

/** One row of beaches that slides sideways (snap), with its title, count and arrows; keeps the page short. */
export function BeachRail({ title, sub, icon: Icon, items, distances, onOpen }: { title: string; sub: string; icon: typeof Waves; items: ExploreItem[]; distances: Map<string, Distance>; onOpen: (i: ExploreItem) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const update = () => {
    const el = ref.current;
    if (!el) return;
    const x = Math.abs(el.scrollLeft); // RTL scrolls to negative values
    setEdge({ start: x < 8, end: x + el.clientWidth >= el.scrollWidth - 8 });
  };
  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [items.length]);
  // In RTL the next cards are to the left: «التالي» scrolls left
  const go = (dir: 1 | -1) => ref.current?.scrollBy({ left: -dir * Math.round(ref.current.clientWidth * 0.8), behavior: "smooth" });
  if (!items.length) return null;
  return (
    <section aria-label={title}>
      <div className="flex items-end justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-2xl grid place-items-center text-white shadow-[0_10px_22px_-12px_rgba(14,116,144,.9)]" style={{ background: SEA }}>
            <Icon className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-[#0F172A] tracking-[-0.01em]">
              {title} <span className="text-sm font-black text-slate-400 tabular-nums">{items.length}</span>
            </h2>
            <p className="text-[12.5px] font-bold text-slate-500">{sub}</p>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-2">
          <button type="button" onClick={() => go(-1)} disabled={edge.start} aria-label="السابق" className="w-10 h-10 rounded-full bg-white ring-1 ring-slate-200 grid place-items-center text-slate-700 hover:bg-[#0E7490] hover:text-white hover:ring-transparent disabled:opacity-35 disabled:pointer-events-none cursor-pointer transition active:scale-90">
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => go(1)} disabled={edge.end} aria-label="التالي" className="w-10 h-10 rounded-full bg-white ring-1 ring-slate-200 grid place-items-center text-slate-700 hover:bg-[#0E7490] hover:text-white hover:ring-transparent disabled:opacity-35 disabled:pointer-events-none cursor-pointer transition active:scale-90">
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="relative">
        <div ref={ref} onScroll={update} className="flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-smooth -mx-4 px-4 sm:mx-0 sm:px-0 pb-2">
          {items.map((item, i) => (
            <div key={item.id} className="snap-start shrink-0 w-[78%] sm:w-[300px] lg:w-[calc((100%-3rem)/4)]">
              <BeachCard item={item} index={i} distance={distances.get(item.id)} onOpen={() => onOpen(item)} className="h-[360px]" />
            </div>
          ))}
        </div>
        {/* Soft fade where more cards wait */}
        {!edge.end && <div aria-hidden className="hidden sm:block pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#F7F8FA] to-transparent" />}
      </div>
    </section>
  );
}
