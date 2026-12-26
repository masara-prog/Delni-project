import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Clock3, Images, Layers, LocateFixed, MapPin, Navigation, ShoppingBag, Sparkles, Store } from "lucide-react";
import { formatDistance, type Distance } from "@/lib/nearby";
import { hoursLabel, openState, serviceInfo, type Mall } from "@/lib/malls";
import { PhotoStack, usePhotoCycle, useTilt } from "@/components/RestaurantCards";

type Props = {
  malls: Mall[];
  distances: Map<string, Distance>;
  /** True once the tourist's position is known: rows go nearest first and the nearest mall is put in the spotlight */
  located: boolean;
  /** A search, a city or a filter is active: the results are shown as one row */
  filtered: boolean;
  isAr: boolean;
  onOpen: (m: Mall) => void;
};

type Shelf = { key: string; title: string; sub: string; malls: Mall[] };

/**
 * The malls page list: the nearest mall in a wide spotlight, then the malls side by side in horizontal rows, one row
 * per city (cities with a single mall share a row). Each row scrolls by dragging, with the wheel or with its arrows.
 */
export function MallShelves({ malls, distances, located, filtered, isAr, onOpen }: Props) {
  const km = (m: Mall) => distances.get(m.id)?.km ?? Number.POSITIVE_INFINITY;

  const shelves = useMemo<Shelf[]>(() => {
    const count = (n: number) => (isAr ? `${n} ${n === 1 ? "مول" : n === 2 ? "مولان" : n <= 10 ? "مولات" : "مولاً"}` : `${n} mall${n === 1 ? "" : "s"}`);
    const openCount = (list: Mall[]) => list.filter((m) => openState(m, isAr).open).length;
    const sub = (list: Mall[]) => {
      const open = openCount(list);
      return `${count(list.length)} · ${open ? (isAr ? `${open} مفتوح الآن` : `${open} open now`) : isAr ? "كلها مغلقة الآن" : "all closed now"}`;
    };
    if (filtered) return [{ key: "results", title: isAr ? "نتائج البحث" : "Results", sub: sub(malls), malls }];

    const byCity = new Map<string, Mall[]>();
    for (const m of malls) byCity.set(m.city.trim() || "—", [...(byCity.get(m.city.trim() || "—") ?? []), m]);
    const groups = [...byCity.entries()].map(([city, list]) => ({ city, list }));
    const closest = (list: Mall[]) => Math.min(...list.map(km));
    groups.sort((a, b) => (located ? closest(a.list) - closest(b.list) : 0) || b.list.length - a.list.length || a.city.localeCompare(b.city, "ar"));

    const singles = groups.filter((g) => g.list.length === 1);
    const rows: Shelf[] = groups
      .filter((g) => g.list.length > 1 || singles.length < 2)
      .map((g) => ({ key: g.city, title: isAr ? `مولات ${g.city}` : `Malls in ${g.city}`, sub: sub(g.list), malls: g.list }));
    if (singles.length >= 2) {
      const list = singles.map((g) => g.list[0]);
      rows.push({
        key: "others",
        title: isAr ? "مدن أخرى" : "Other cities",
        sub: isAr ? `${singles.map((g) => g.city).join("، ")}` : singles.map((g) => g.city).join(", "),
        malls: list,
      });
    }
    return rows;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [malls, distances, located, filtered, isAr]);

  // The spotlight: the nearest open mall (or simply the nearest), only when the position is known and nothing is filtered
  const spotlight = useMemo(() => {
    if (!located || filtered || malls.length < 3) return null;
    const sorted = [...malls].sort((a, b) => km(a) - km(b));
    return sorted.find((m) => openState(m, isAr).open && km(m) < 60) ?? sorted[0];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [malls, distances, located, filtered, isAr]);

  return (
    <div className="space-y-12">
      {spotlight && <Spotlight mall={spotlight} distance={distances.get(spotlight.id)} isAr={isAr} onOpen={() => onOpen(spotlight)} />}
      {shelves.map((s, i) => (
        <ShelfRow key={s.key} shelf={s} index={i} distances={distances} isAr={isAr} onOpen={onOpen} />
      ))}
    </div>
  );
}

/* ---------------- One row ---------------- */

function ShelfRow({ shelf, index, distances, isAr, onOpen }: { shelf: Shelf; index: number; distances: Map<string, Distance>; isAr: boolean; onOpen: (m: Mall) => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const [seen, setSeen] = useState(false);

  // The cards rise in one after the other the first time the row comes into view
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setSeen(true), io.disconnect()), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Which ends of the row are reached, to dim the arrows and the side fades
  const measure = () => {
    const el = track.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const pos = Math.abs(el.scrollLeft); // negative in right-to-left
    setEdges({ start: pos < 8, end: pos > max - 8 });
  };
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [shelf.malls.length]);

  const step = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    const by = Math.max(el.clientWidth * 0.8, 300) * dir * (rtl ? -1 : 1);
    el.scrollBy({ left: by, behavior: "smooth" });
  };

  // Drag to scroll with the mouse (touch scrolls natively); a drag does not open the card under the pointer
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
    <section aria-label={shelf.title} className="ms-row" style={{ animationDelay: `${index * 90}ms` }}>
      <div className="flex items-end justify-between gap-4 mb-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-11 h-11 shrink-0 rounded-2xl bg-gradient-to-br from-[#00736F] to-[#14B8A6] text-white grid place-items-center shadow-[0_12px_24px_-12px_rgba(0,115,111,.8)]">
            {shelf.key === "results" ? <Sparkles className="w-5 h-5" aria-hidden="true" /> : <MapPin className="w-5 h-5" aria-hidden="true" />}
          </span>
          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl font-black text-[#0F172A] tracking-[-0.01em] truncate">{shelf.title}</h2>
            <p className="text-xs font-bold text-slate-500 truncate">{shelf.sub}</p>
          </div>
        </div>
        {scrollable && (
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            {(
              [
                { dir: -1 as const, off: edges.start, Icon: isAr ? ChevronRight : ChevronLeft, label: isAr ? "السابق" : "Previous" },
                { dir: 1 as const, off: edges.end, Icon: isAr ? ChevronLeft : ChevronRight, label: isAr ? "التالي" : "Next" },
              ]
            ).map(({ dir, off, Icon, label }) => (
              <button
                key={dir}
                type="button"
                onClick={() => step(dir)}
                disabled={off}
                aria-label={label}
                className="w-10 h-10 rounded-full bg-white ring-1 ring-slate-200 text-slate-700 grid place-items-center cursor-pointer shadow-sm hover:bg-[#0F172A] hover:text-white hover:ring-[#0F172A] active:scale-95 transition disabled:opacity-35 disabled:cursor-default disabled:hover:bg-white disabled:hover:text-slate-700 disabled:hover:ring-slate-200"
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="relative">
        {/* Soft fades on the sides while there is more to scroll */}
        <div aria-hidden className={`pointer-events-none absolute inset-y-0 start-0 w-12 z-10 bg-gradient-to-l rtl:bg-gradient-to-r from-transparent to-[#F7F8FA] transition-opacity duration-300 ${edges.start ? "opacity-0" : "opacity-100"}`} />
        <div aria-hidden className={`pointer-events-none absolute inset-y-0 end-0 w-12 z-10 bg-gradient-to-r rtl:bg-gradient-to-l from-transparent to-[#F7F8FA] transition-opacity duration-300 ${edges.end ? "opacity-0" : "opacity-100"}`} />
        <div
          ref={track}
          onScroll={measure}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerLeave={onUp}
          className="ms-track flex gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth scroll-px-4 sm:scroll-px-6 lg:scroll-px-8 -mx-4 px-4 pt-3 pb-8 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 select-none"
        >
          {shelf.malls.map((m, i) => (
            <MallCard key={m.id} mall={m} index={i} seen={seen} isAr={isAr} distance={distances.get(m.id)} onOpen={() => !wasDrag() && onOpen(m)} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- The spotlight ---------------- */

// Same motion as the hotel and restaurant spotlights: story photos (faster under the mouse), a small tilt and a light
function Spotlight({ mall: m, distance: d, isAr, onOpen }: { mall: Mall; distance?: Distance; isAr: boolean; onOpen: () => void }) {
  const [hover, setHover] = useState(false);
  const photo = usePhotoCycle(m.photos.length, hover, 0);
  const tilt = useTilt();
  const state = openState(m, isAr);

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
      className="ms-card ms-in group relative rounded-[30px] overflow-hidden bg-[#0B1424] text-white cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-[#00736F]/40 grid md:grid-cols-[1.15fr_1fr] min-h-[300px]"
    >
      <div className="relative h-60 md:h-auto overflow-hidden bg-slate-900">
        <PhotoStack r={m} photo={photo} hover={hover} eager tall />
        <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-l from-[#0B1424] via-[#0B1424]/10 to-transparent" />
        <span className="absolute top-6 start-4 z-10 inline-flex items-center gap-1.5 text-xs font-black px-3 py-1.5 rounded-full bg-[#D96B27] shadow-lg">
          <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
          {isAr ? "الأقرب إليك" : "Nearest to you"}
        </span>
      </div>
      <div className="relative p-6 sm:p-8 flex flex-col justify-center gap-4">
        <div aria-hidden className="ms-glow absolute -top-20 -end-20 w-64 h-64 rounded-full bg-[#14B8A6]/25 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-2 text-xs font-black">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full ${state.open ? "bg-emerald-500" : "bg-white/15"}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${state.open ? "bg-white animate-pulse" : "bg-rose-400"}`} />
            {state.label}
          </span>
          {d && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10" dir="ltr">
              <Navigation className="w-3 h-3" aria-hidden="true" />
              {d.approx && d.km < 1 ? (isAr ? "في مدينتك" : "In your city") : formatDistance(d.km, d.approx, isAr)}
            </span>
          )}
        </div>
        <div className="relative">
          <h2 className="text-3xl sm:text-4xl font-black tracking-[-0.02em] leading-tight">{m.name}</h2>
          <p className="mt-1 text-sm font-bold text-white/70 inline-flex items-center gap-1.5"><MapPin className="w-4 h-4" aria-hidden="true" />{m.city}</p>
        </div>
        {m.description && <p className="relative text-sm leading-7 text-white/75 line-clamp-2">{m.description}</p>}
        <div className="relative flex flex-wrap gap-2 text-xs font-black">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10"><Clock3 className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />{state.hint}</span>
          {m.storesCount ? <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10"><Store className="w-3.5 h-3.5 text-violet-300" aria-hidden="true" />{isAr ? `${m.storesCount} محلاً` : `${m.storesCount} stores`}</span> : null}
          {m.floorsCount ? <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10"><Layers className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />{isAr ? `${m.floorsCount} طوابق` : `${m.floorsCount} floors`}</span> : null}
        </div>
        <span className="relative mt-1 inline-flex w-fit items-center gap-2 h-11 ps-5 pe-4 rounded-full bg-white text-[#0F172A] text-sm font-black group-hover:bg-[#D96B27] group-hover:text-white transition-colors duration-300">
          {isAr ? "اكتشف المول" : "Explore the mall"}
          <ArrowLeft className={`w-4 h-4 transition-transform duration-300 ${isAr ? "group-hover:-translate-x-1" : "rotate-180 group-hover:translate-x-1"}`} aria-hidden="true" />
        </span>
      </div>
    </article>
  );
}

/* ---------------- One card ---------------- */

/**
 * A mall in a row: the photos play like a story, the card lifts with a soft coloured shadow and tilts a little towards
 * the mouse; under the photo, the hours (never cut), the size and three services.
 */
function MallCard({ mall: m, index, seen, isAr, distance: d, onOpen }: { mall: Mall; index: number; seen: boolean; isAr: boolean; distance?: Distance; onOpen: () => void }) {
  const [photo, setPhoto] = useState(0);
  const [hover, setHover] = useState(false);
  const card = useRef<HTMLElement>(null);
  const state = openState(m, isAr);
  const count = m.photos.length;

  // The photos change on their own (faster under the mouse); each card starts a little later than the one before it
  useEffect(() => {
    if (count <= 1) return;
    let t: ReturnType<typeof setInterval>;
    const start = setTimeout(() => {
      t = setInterval(() => setPhoto((p) => (p + 1) % count), hover ? 1400 : 3600);
    }, hover ? 0 : 700 * (index % 5));
    return () => {
      clearTimeout(start);
      clearInterval(t);
    };
  }, [hover, count, index]);

  // A small tilt that follows the mouse (none on touch, none with reduced motion: see .ms-card in styles.css)
  const tilt = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || !card.current) return;
    const r = card.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    card.current.style.setProperty("--rx", `${(-y * 5).toFixed(2)}deg`);
    card.current.style.setProperty("--ry", `${(x * 6).toFixed(2)}deg`);
    card.current.style.setProperty("--gx", `${((x + 0.5) * 100).toFixed(0)}%`);
    card.current.style.setProperty("--gy", `${((y + 0.5) * 100).toFixed(0)}%`);
  };
  const untilt = () => {
    setHover(false);
    card.current?.style.setProperty("--rx", "0deg");
    card.current?.style.setProperty("--ry", "0deg");
  };

  return (
    <article
      ref={card}
      onClick={onOpen}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen())}
      onPointerEnter={() => setHover(true)}
      onPointerMove={tilt}
      onPointerLeave={untilt}
      role="button"
      tabIndex={0}
      style={{ animationDelay: `${Math.min(index, 6) * 90}ms` }}
      className={`ms-card ${seen ? "ms-in" : "opacity-0"} group relative shrink-0 snap-start w-[82vw] max-w-[320px] sm:w-[310px] bg-white rounded-[26px] overflow-hidden cursor-pointer flex flex-col outline-none ring-1 ring-slate-200/80 focus-visible:ring-4 focus-visible:ring-[#00736F]/30`}
    >
      {/* Photos */}
      <div className="relative h-52 overflow-hidden bg-slate-900">
        {m.photos.map((src, i) => i > photo + 1 && i !== m.photos.length - 1 ? null : (
          <img
            key={src + i}
            src={src}
            alt={i === 0 ? m.name : ""}
            loading={index < 4 ? "eager" : "lazy"}
            draggable={false}
            className={`absolute inset-0 w-full h-full object-cover transition-[opacity,transform] duration-[900ms] ease-out ${i === photo ? "opacity-100" : "opacity-0"} ${hover ? "scale-110" : "scale-100"}`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-[#06121F]/90 via-[#06121F]/20 to-black/10" />
        {/* The light that follows the mouse */}
        <div aria-hidden className="ms-shine absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {count > 1 && (
          <div className="absolute top-2.5 inset-x-4 flex gap-1" dir="ltr">
            {m.photos.map((_, i) => (
              <span key={i} className="flex-1 h-1 rounded-full bg-white/35 overflow-hidden">
                <span className={`block h-full bg-white rounded-full ${i === photo ? (hover ? "ms-bar-fast" : "ms-bar") : i < photo ? "w-full" : "w-0"}`} />
              </span>
            ))}
          </div>
        )}

        <span className={`absolute top-5 start-3.5 inline-flex items-center gap-1.5 text-[11px] font-black px-2.5 py-1 rounded-full backdrop-blur-md ${state.open ? "bg-emerald-500/95 text-white" : "bg-white/90 text-slate-800"}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${state.open ? "bg-white animate-pulse" : "bg-rose-500"}`} />
          {state.label}
        </span>
        {count > 1 && (
          <span className="absolute top-5 end-3.5 inline-flex items-center gap-1 text-[11px] font-black px-2 py-1 rounded-full bg-black/45 text-white backdrop-blur-md tabular-nums">
            <Images className="w-3.5 h-3.5" aria-hidden="true" />
            {count}
          </span>
        )}

        <div className="absolute bottom-0 inset-x-0 p-4 text-white">
          <h3 className="text-[21px] font-black leading-tight drop-shadow-md truncate">{m.name}</h3>
          <div className="mt-1 flex items-center gap-2 text-[12.5px] font-bold">
            <span className="inline-flex items-center gap-1 text-white/85 min-w-0">
              <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{m.city}</span>
            </span>
            {d && (
              <span className="shrink-0 text-[11px] font-black px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-md" dir="ltr">
                {d.approx && d.km < 1 ? (isAr ? "في مدينتك" : "In your city") : formatDistance(d.km, d.approx, isAr)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="p-4 flex-1 flex flex-col gap-3">
        <div className="flex items-center gap-2 text-[12.5px] font-black text-slate-800">
          <span className={`w-8 h-8 shrink-0 rounded-xl grid place-items-center ${state.open ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"}`}>
            <Clock3 className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block truncate" dir="auto">{hoursLabel(m, isAr)}</span>
            <span className={`block text-[11px] font-bold ${state.open ? "text-emerald-700" : "text-slate-500"}`}>{state.hint}</span>
          </span>
        </div>

        {(m.storesCount || m.floorsCount) && (
          <div className="flex gap-2 text-[11.5px] font-black">
            {m.storesCount ? <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-50 text-violet-700"><Store className="w-3.5 h-3.5" aria-hidden="true" />{isAr ? `${m.storesCount} محلاً` : `${m.storesCount} stores`}</span> : null}
            {m.floorsCount ? <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700"><Layers className="w-3.5 h-3.5" aria-hidden="true" />{isAr ? `${m.floorsCount} ${m.floorsCount <= 10 ? "طوابق" : "طابقاً"}` : `${m.floorsCount} floors`}</span> : null}
          </div>
        )}

        {m.services.length > 0 && (
          <ul className="flex items-center gap-1.5" aria-label={isAr ? "الخدمات" : "Services"}>
            {m.services.slice(0, 5).map((s) => {
              const info = serviceInfo(s);
              return (
                <li key={s} title={info.label(isAr)} className="w-8 h-8 rounded-full bg-[#F4F6F8] text-[#00736F] grid place-items-center transition-transform duration-300 group-hover:-translate-y-0.5">
                  <info.icon className="w-4 h-4" aria-hidden="true" />
                  <span className="sr-only">{info.label(isAr)}</span>
                </li>
              );
            })}
            {m.services.length > 5 && <li className="text-[11px] font-black text-[#00736F] ps-1">+{m.services.length - 5}</li>}
          </ul>
        )}

        <div className="mt-auto pt-3 border-t border-dashed border-slate-200 flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
            <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
            {m.services.length ? (isAr ? `${m.services.length} خدمة` : `${m.services.length} services`) : isAr ? "مركز تسوّق" : "Shopping centre"}
          </span>
          <span className="inline-flex items-center gap-1.5 h-9 ps-4 pe-3 rounded-full bg-[#0F172A] group-hover:bg-[#D96B27] text-white text-[13px] font-black transition-colors duration-300">
            {isAr ? "التفاصيل" : "Details"}
            <ArrowLeft className={`w-4 h-4 transition-transform duration-300 ${isAr ? "group-hover:-translate-x-1" : "rotate-180 group-hover:translate-x-1"}`} aria-hidden="true" />
          </span>
        </div>
      </div>
    </article>
  );
}
