import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { BadgePercent, Car, ChevronLeft, ChevronRight, CreditCard, Images, MapPin, Navigation, Sparkles, Store, Trees, Wifi } from "lucide-react";
import { FavoriteButton } from "@/components/FavoriteButton";
import { formatDistance } from "@/lib/nearby";

/* The restaurants page cards: a wide card for the nearest place and a grid card for the rest.
   Both change their photos like stories, lift and tilt a little under the mouse, and show only what helps the
   tourist decide: the kind of food, where, how far, the hours and the Delni discount. */

export type CardRestaurant = {
  id: string;
  name: string;
  type: string;
  category: string;
  city: string;
  photos: string[];
  specialty: string;
  discountPct?: number;
  features: string[];
  branches: { name: string; city: string; main?: boolean }[];
};
export type CardDistance = { km: number; approx: boolean };
export type NearestBranch = { branch: { name: string; city: string; main?: boolean }; km: number; approx: boolean };

export const CATEGORY_LOOK: Record<string, { ar: string; en: string; tone: string }> = {
  traditional: { ar: "شعبي وتراثي", en: "Traditional", tone: "bg-amber-600" },
  seafood: { ar: "مأكولات بحرية", en: "Seafood", tone: "bg-sky-600" },
  fastfood: { ar: "وجبات سريعة", en: "Fast food", tone: "bg-[#D96B27]" },
  international: { ar: "مطاعم عالمية", en: "International", tone: "bg-violet-600" },
  cafe: { ar: "مقهى", en: "Café", tone: "bg-emerald-700" },
};

const FEATURE_ICONS: { match: string; icon: typeof Wifi; ar: string; en: string }[] = [
  { match: "واي فاي", icon: Wifi, ar: "واي فاي", en: "Wi-Fi" },
  { match: "مواقف", icon: Car, ar: "مواقف", en: "Parking" },
  { match: "دفع", icon: CreditCard, ar: "بطاقات", en: "Cards" },
  { match: "خارجية", icon: Trees, ar: "جلسات خارجية", en: "Outdoor" },
];

/** Cycles a card's photos; faster under the mouse. Each card starts a little after the one before it. */
export function usePhotoCycle(count: number, hover: boolean, index: number) {
  const [photo, setPhoto] = useState(0);
  useEffect(() => {
    if (count <= 1) return;
    let t: ReturnType<typeof setInterval>;
    const start = setTimeout(() => {
      t = setInterval(() => setPhoto((p) => (p + 1) % count), hover ? 1400 : 3800);
    }, hover ? 0 : 650 * (index % 6));
    return () => {
      clearTimeout(start);
      clearInterval(t);
    };
  }, [hover, count, index]);
  return photo;
}

/** A small tilt and a light that follow the mouse (nothing on touch or with reduced motion: see .ms-card). */
export function useTilt() {
  const ref = useRef<HTMLElement>(null);
  const move = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    ref.current.style.setProperty("--rx", `${(-y * 4).toFixed(2)}deg`);
    ref.current.style.setProperty("--ry", `${(x * 5).toFixed(2)}deg`);
    ref.current.style.setProperty("--gx", `${((x + 0.5) * 100).toFixed(0)}%`);
    ref.current.style.setProperty("--gy", `${((y + 0.5) * 100).toFixed(0)}%`);
  };
  const reset = () => {
    ref.current?.style.setProperty("--rx", "0deg");
    ref.current?.style.setProperty("--ry", "0deg");
  };
  return { ref, move, reset };
}

/** Reveals the cards as they scroll into view. */
export function useSeen<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  // Runs after every render, because the element appears only once the list has loaded (a skeleton comes first)
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    if (typeof IntersectionObserver === "undefined") return setSeen(true);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setSeen(true), io.disconnect()), { rootMargin: "0px 0px -60px 0px" });
    io.observe(el);
    return () => io.disconnect();
  });
  return { ref, seen };
}

export function PhotoStack({ r, photo, hover, eager, tall }: { r: { name: string; photos: string[] }; photo: number; hover: boolean; eager: boolean; tall?: boolean }) {
  // Only the photos shown so far and the next one are loaded: a list of 40 cards used to download every photo of every card at once
  const [upTo, setUpTo] = useState(1);
  useEffect(() => setUpTo((u) => Math.max(u, photo + 1)), [photo]);
  return (
    <>
      {r.photos.map((src, i) => i > upTo ? null : (
        <img
          key={src + i}
          src={src}
          alt={i === 0 ? r.name : ""}
          loading={eager ? "eager" : "lazy"}
          draggable={false}
          className={`absolute inset-0 w-full h-full object-cover transition-[opacity,transform] duration-[900ms] ease-out ${i === photo ? "opacity-100" : "opacity-0"} ${hover ? (tall ? "scale-105" : "scale-110") : "scale-100"}`}
        />
      ))}
      {r.photos.length > 1 && (
        <div className="absolute top-2.5 inset-x-4 flex gap-1 z-10" dir="ltr">
          {r.photos.map((_, i) => (
            <span key={i} className="flex-1 h-1 rounded-full bg-white/35 overflow-hidden">
              <span className={`block h-full bg-white rounded-full ${i === photo ? (hover ? "ms-bar-fast" : "ms-bar") : i < photo ? "w-full" : "w-0"}`} />
            </span>
          ))}
        </div>
      )}
      <div aria-hidden className="ms-shine absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
    </>
  );
}

function FeatureIcons({ features, isAr, light }: { features: string[]; isAr: boolean; light?: boolean }) {
  const shown = FEATURE_ICONS.filter((f) => features.some((x) => x.includes(f.match))).slice(0, 4);
  if (!shown.length) return null;
  return (
    <span className="flex items-center gap-1.5">
      {shown.map((f) => (
        <span key={f.match} title={isAr ? f.ar : f.en} className={`w-7 h-7 rounded-full grid place-items-center ${light ? "bg-white/15 text-white" : "bg-[#F1F5F4] text-[#00736F]"}`}>
          <f.icon className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="sr-only">{isAr ? f.ar : f.en}</span>
        </span>
      ))}
    </span>
  );
}

function branchLine(n: NearestBranch | undefined, count: number, isAr: boolean) {
  if (count <= 1) return null;
  if (!n) return isAr ? `${count} فروع` : `${count} branches`;
  const label = n.branch.main ? (isAr ? "الفرع الرئيسي" : "Main branch") : n.branch.name;
  return isAr ? `${count} فروع · الأقرب: ${label} (${formatDistance(n.km, n.approx, true)})` : `${count} branches · nearest: ${label} (${formatDistance(n.km, n.approx, false)})`;
}

/** The nearest place, wide: photos on one side, the reasons to go on the other. */
export function SpotlightRestaurant({ r, distance, nearest, isAr, onOpen }: { r: CardRestaurant; distance?: CardDistance; nearest?: NearestBranch; isAr: boolean; onOpen: () => void }) {
  const [hover, setHover] = useState(false);
  const photo = usePhotoCycle(r.photos.length, hover, 0);
  const tilt = useTilt();
  const look = CATEGORY_LOOK[r.category] ?? CATEGORY_LOOK.traditional;
  const branches = branchLine(nearest, r.branches.length, isAr);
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
        <PhotoStack r={r} photo={photo} hover={hover} eager tall />
        <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-l from-[#0B1424] via-[#0B1424]/10 to-transparent" />
        <div className="absolute top-6 end-4 z-10" onClick={(e) => e.stopPropagation()}>
          <FavoriteButton itemType="restaurant" itemId={r.id} itemTitle={r.name} size="sm" />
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
        </div>
        <div className="relative">
          <h3 className="text-2xl sm:text-[28px] font-black tracking-[-0.02em] leading-[1.15]">{r.name}</h3>
          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[13px] font-bold text-white/80">
            <span className="inline-flex items-center gap-1"><MapPin className="w-4 h-4" aria-hidden="true" />{r.city}</span>
            {distance && <span className="px-2 py-0.5 rounded-full bg-white/15 text-xs font-black">{formatDistance(distance.km, distance.approx, isAr)}</span>}
          </p>
          {branches && <p className="mt-1.5 text-[12.5px] font-bold text-[#F2C46D] inline-flex items-center gap-1.5"><Store className="w-3.5 h-3.5" aria-hidden="true" />{branches}</p>}
        </div>
        {r.specialty && <p className="relative text-[13px] leading-6 text-white/70 line-clamp-2 max-w-xl">{r.specialty}</p>}
        <div className="relative flex flex-wrap items-center gap-2.5">
          <FeatureIcons features={r.features} isAr={isAr} light />
        </div>
        <div className="relative flex flex-wrap items-center gap-3 pt-1">
          <span className="press inline-flex items-center gap-1.5 h-11 px-5 rounded-full bg-[#D96B27] group-hover:bg-[#C45C1C] text-white font-black text-[13px] transition-colors">
            {isAr ? "التفاصيل والفروع" : "Details & branches"}
            <ChevronLeft className={`w-4 h-4 transition-transform group-hover:-translate-x-1 ${isAr ? "" : "rotate-180"}`} aria-hidden="true" />
          </span>
          {(r.discountPct ?? 0) > 0 && (
            <span className="inline-flex items-center gap-1.5 text-[13px] font-black text-[#F2C46D]">
              <BadgePercent className="w-4.5 h-4.5" aria-hidden="true" />
              {isAr ? `خصم ${r.discountPct}% لرواد دلّني` : `${r.discountPct}% off with Delni`}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

/** A grid card. */
export function RestaurantCard({ r, index, seen, distance, nearest, isAr, onOpen, className = "" }: { r: CardRestaurant; index: number; seen: boolean; distance?: CardDistance; nearest?: NearestBranch; isAr: boolean; onOpen: () => void; className?: string }) {
  const [hover, setHover] = useState(false);
  const photo = usePhotoCycle(r.photos.length, hover, index + 1);
  const tilt = useTilt();
  const look = CATEGORY_LOOK[r.category] ?? CATEGORY_LOOK.traditional;
  const branches = branchLine(nearest, r.branches.length, isAr);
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
        <PhotoStack r={r} photo={photo} hover={hover} eager={index < 6} />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06121F]/85 via-transparent to-black/10" />
        <span className={`absolute top-5 start-3.5 z-10 text-[11px] font-black px-2.5 py-1 rounded-full text-white ${look.tone}`}>{isAr ? look.ar : look.en}</span>
        <div className="absolute top-4 end-3 z-10" onClick={(e) => e.stopPropagation()}>
          <FavoriteButton itemType="restaurant" itemId={r.id} itemTitle={r.name} size="sm" />
        </div>
        {r.photos.length > 1 && (
          <span className="absolute bottom-3 end-3 z-10 inline-flex items-center gap-1 text-[11px] font-black px-2 py-1 rounded-full bg-black/45 text-white backdrop-blur-md tabular-nums">
            <Images className="w-3.5 h-3.5" aria-hidden="true" />{r.photos.length}
          </span>
        )}
        {(r.discountPct ?? 0) > 0 && (
          <span className="absolute bottom-3 start-3 z-10 inline-flex items-center gap-1 text-[12px] font-black px-2.5 py-1 rounded-full bg-[#F2C46D] text-[#3B2A06] shadow-[0_8px_20px_-8px_rgba(242,196,109,.9)]">
            <BadgePercent className="w-3.5 h-3.5" aria-hidden="true" />
            {isAr ? `خصم ${r.discountPct}%` : `${r.discountPct}% off`}
          </span>
        )}
      </div>
      <div className="p-4 flex-1 flex flex-col gap-2">
        <div>
          <h3 className="text-[16px] font-black text-[#0F172A] leading-tight truncate group-hover:text-[#00736F] transition-colors">{r.name}</h3>
          <p className="mt-1 flex items-center gap-2 text-[12px] font-bold text-slate-600 min-w-0">
            <span className="inline-flex items-center gap-1 min-w-0"><MapPin className="w-3.5 h-3.5 shrink-0 text-[#00736F]" aria-hidden="true" /><span className="truncate">{r.city}</span></span>
            {distance && <span className="shrink-0 text-[11px] font-black px-2 py-0.5 rounded-full bg-teal-50 text-[#00736F]">{formatDistance(distance.km, distance.approx, isAr)}</span>}
          </p>
          {branches && <p className="mt-1 text-[12px] font-bold text-[#0B4F57] inline-flex items-center gap-1.5"><Store className="w-3.5 h-3.5 text-[#D96B27]" aria-hidden="true" /><span className="line-clamp-1">{branches}</span></p>}
        </div>
        {r.specialty && <p className="text-[12px] leading-[1.35rem] text-slate-500 line-clamp-2">{r.specialty}</p>}
        <div className="mt-auto pt-2 flex items-center justify-between gap-2 border-t border-slate-100">
          <FeatureIcons features={r.features} isAr={isAr} />
          <span className="shrink-0 inline-flex items-center gap-0.5 text-[11.5px] font-black text-[#D96B27]">
            {isAr ? "التفاصيل" : "Details"}
            <ChevronLeft className={`w-4 h-4 transition-transform group-hover:-translate-x-1 ${isAr ? "" : "rotate-180 group-hover:translate-x-1"}`} aria-hidden="true" />
          </span>
        </div>
      </div>
    </article>
  );
}

/**
 * A row of cards side by side, as on the malls page: it scrolls by dragging, with the wheel or with its arrows, and the
 * cards rise in one after the other the first time it comes into view. `children` gets whether the row has been seen
 * and a check that tells a click from the end of a drag.
 */
export function ShelfRow({ title, sub, icon = "pin", isAr, index = 0, children }: { title: string; sub: string; icon?: "pin" | "results"; isAr: boolean; index?: number; children: (seen: boolean, wasDrag: () => boolean) => ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") return setSeen(true);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setSeen(true), io.disconnect()), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const measure = () => {
    const el = track.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const pos = Math.abs(el.scrollLeft); // negative in right-to-left
    const start = pos < 8;
    const end = pos > max - 8;
    // Measured after every render: the same result must keep the same object, or the row would re-render without end
    // (and closing a details window would crash and rebuild the whole page)
    setEdges((was) => (was.start === start && was.end === end ? was : { start, end }));
  };
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  });

  const step = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    el.scrollBy({ left: Math.max(el.clientWidth * 0.8, 280) * dir * (rtl ? -1 : 1), behavior: "smooth" });
  };

  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !track.current) return;
    drag.current = { x: e.clientX, left: track.current.scrollLeft, moved: false };
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || !track.current) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 6) {
      d.moved = true;
      track.current.scrollLeft = d.left - dx;
    }
  };
  const onUp = () => setTimeout(() => (drag.current = null), 0);
  const wasDrag = () => !!drag.current?.moved;
  const scrollable = !(edges.start && edges.end);

  return (
    <section aria-label={title} className="ms-row" style={{ animationDelay: `${index * 90}ms` }}>
      <div className="flex items-end justify-between gap-4 mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-10 h-10 shrink-0 rounded-2xl bg-gradient-to-br from-[#D96B27] to-[#F2A65A] text-white grid place-items-center shadow-[0_12px_24px_-12px_rgba(217,107,39,.8)]">
            {icon === "results" ? <Sparkles className="w-[18px] h-[18px]" aria-hidden="true" /> : <MapPin className="w-[18px] h-[18px]" aria-hidden="true" />}
          </span>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-black text-[#0F172A] tracking-[-0.01em] truncate">{title}</h2>
            <p className="text-[11.5px] font-bold text-slate-500 truncate">{sub}</p>
          </div>
        </div>
        {scrollable && (
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            {[
              { dir: -1 as const, off: edges.start, Icon: isAr ? ChevronRight : ChevronLeft, label: isAr ? "السابق" : "Previous" },
              { dir: 1 as const, off: edges.end, Icon: isAr ? ChevronLeft : ChevronRight, label: isAr ? "التالي" : "Next" },
            ].map(({ dir, off, Icon, label }) => (
              <button
                key={dir}
                type="button"
                onClick={() => step(dir)}
                disabled={off}
                aria-label={label}
                className="w-9 h-9 rounded-full bg-white ring-1 ring-slate-200 text-slate-700 grid place-items-center cursor-pointer shadow-sm hover:bg-[#0F172A] hover:text-white hover:ring-[#0F172A] active:scale-95 transition disabled:opacity-35 disabled:cursor-default disabled:hover:bg-white disabled:hover:text-slate-700 disabled:hover:ring-slate-200"
              >
                <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="relative">
        <div aria-hidden className={`pointer-events-none absolute inset-y-0 start-0 w-10 z-10 bg-gradient-to-l rtl:bg-gradient-to-r from-transparent to-[#F7F8FA] transition-opacity duration-300 ${edges.start ? "opacity-0" : "opacity-100"}`} />
        <div aria-hidden className={`pointer-events-none absolute inset-y-0 end-0 w-10 z-10 bg-gradient-to-r rtl:bg-gradient-to-l from-transparent to-[#F7F8FA] transition-opacity duration-300 ${edges.end ? "opacity-0" : "opacity-100"}`} />
        <div
          ref={track}
          onScroll={measure}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerLeave={onUp}
          className="ms-track flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth scroll-px-4 sm:scroll-px-6 lg:scroll-px-8 -mx-4 px-4 pt-3 pb-7 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 select-none"
        >
          {children(seen, wasDrag)}
        </div>
      </div>
    </section>
  );
}
