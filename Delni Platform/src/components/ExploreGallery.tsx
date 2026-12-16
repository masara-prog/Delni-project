import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Images, Loader2, MapPin, Navigation, Search, SearchX, X, type LucideIcon } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { HeroSlideshow } from "@/components/HeroSlideshow";

/** One beach or handicraft as the public pages show it */
export type ExploreItem = {
  id: string;
  name: string;
  /** small line under the name (city, landmark) */
  place: string;
  /** chip on the photo (beach type, landmark) */
  tag?: string;
  /** value the filter chips match */
  group?: string;
  description?: string;
  photos: string[];
  mapsUrl?: string;
  /** coloured fact boxes in the details window */
  facts: { icon: LucideIcon; label: string; value?: string | null }[];
  chips?: string[];
};

/**
 * The public gallery shared by «شواطئ ليبيا» and «الحرف اليدوية الليبية»: a hero slideshow, search and filter chips,
 * cards whose photos change by themselves, and a details window with a photo slideshow.
 */
export function ExploreGallery({
  active,
  badge,
  badgeIcon: BadgeIcon,
  title,
  subtitle,
  heroFallback,
  accent,
  items,
  groupLabel,
  emptyText,
  searchPlaceholder,
}: {
  active: "beaches" | "crafts";
  badge: string;
  badgeIcon: LucideIcon;
  title: string;
  subtitle: string;
  heroFallback: string[];
  accent: string;
  items: ExploreItem[] | null;
  groupLabel: string;
  emptyText: string;
  searchPlaceholder: string;
}) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");
  const [open, setOpen] = useState<ExploreItem | null>(null);

  const groups = useMemo(() => Array.from(new Set((items ?? []).map((i) => i.group).filter((g): g is string => !!g))), [items]);
  const list = useMemo(() => {
    const q = query.trim();
    return (items ?? []).filter((i) => (!group || i.group === group) && (!q || `${i.name} ${i.place} ${i.tag ?? ""} ${i.description ?? ""}`.includes(q)));
  }, [items, query, group]);
  const heroImages = useMemo(() => {
    const photos = (items ?? []).map((i) => i.photos[0]).filter(Boolean);
    return photos.length >= 2 ? photos.slice(0, 5) : heroFallback;
  }, [items, heroFallback]);

  return (
    <div className="min-h-screen bg-[#F7F8FA]" dir="rtl">
      <Header active={active} />

      <div className="relative h-[420px] sm:h-[480px] overflow-hidden bg-[#0B1424]">
        <HeroSlideshow images={heroImages} alt={title} intervalMs={4000} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/10 z-10" />
        <div className="relative z-20 h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-end pb-16 sm:pb-20 text-white">
          <span className="inline-flex w-fit items-center gap-2 text-xs font-black bg-white/15 backdrop-blur-md px-3 py-1.5 rounded-full mb-4">
            <BadgeIcon className="w-4 h-4" aria-hidden="true" />
            {badge}
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight leading-[1.05] drop-shadow-[0_2px_12px_rgba(0,0,0,0.35)]">{title}</h1>
          <p className="mt-4 text-white/90 max-w-2xl text-base sm:text-lg leading-relaxed">{subtitle}</p>
          {items && items.length > 0 && (
            <div className="mt-5 inline-flex w-fit items-center gap-2 text-sm font-black bg-white/15 backdrop-blur-md px-4 py-2 rounded-full">
              <span className="w-2 h-2 rounded-full" style={{ background: accent }} aria-hidden="true" />
              {items.length} {active === "beaches" ? "شاطئ" : "حرفة"}
            </div>
          )}
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-30 pb-16">
        <div className="bg-white rounded-3xl shadow-lg border border-slate-100 p-3 sm:p-4 flex flex-col md:flex-row gap-3 md:items-center">
          <label className="relative flex-1">
            <Search className="absolute top-1/2 -translate-y-1/2 right-4 w-4 h-4 text-slate-400" aria-hidden="true" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full h-12 rounded-2xl bg-slate-50 border border-slate-200 pr-11 pl-4 text-sm font-bold outline-none focus:border-[#00736F] focus:ring-2 focus:ring-[#00736F]/15"
            />
          </label>
          {groups.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1 md:pb-0" role="group" aria-label={groupLabel}>
              {["", ...groups].map((g) => (
                <button
                  key={g || "all"}
                  type="button"
                  onClick={() => setGroup(g)}
                  className={`shrink-0 h-10 px-4 rounded-full text-xs font-black border transition cursor-pointer ${group === g ? "text-white border-transparent shadow" : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"}`}
                  style={group === g ? { background: accent } : undefined}
                >
                  {g || "الكل"}
                </button>
              ))}
            </div>
          )}
        </div>

        {items === null ? (
          <div className="py-24 text-center text-slate-500">
            <Loader2 className="w-8 h-8 mx-auto animate-spin" style={{ color: accent }} aria-hidden="true" />
          </div>
        ) : list.length === 0 ? (
          <div className="py-24 text-center space-y-3">
            <SearchX className="w-10 h-10 mx-auto text-slate-300" aria-hidden="true" />
            <p className="font-black text-slate-700">{items.length === 0 ? emptyText : "لا توجد نتائج مطابقة للبحث"}</p>
          </div>
        ) : (
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {list.map((item, i) => (
              <ExploreCard key={item.id} item={item} index={i} accent={accent} onOpen={() => setOpen(item)} />
            ))}
          </div>
        )}
      </main>

      {open && <ExploreDetails item={open} accent={accent} onClose={() => setOpen(null)} />}
      <Footer />
    </div>
  );
}

function ExploreCard({ item, index, accent, onOpen }: { item: ExploreItem; index: number; accent: string; onOpen: () => void }) {
  const [idx, setIdx] = useState(0);
  const [hover, setHover] = useState(false);
  const photos = item.photos.length ? item.photos : ["/assets/dest-harbor-coast.jpg"];
  useEffect(() => {
    if (photos.length < 2) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const start = setTimeout(() => {
      timer = setInterval(() => setIdx((n) => (n + 1) % photos.length), hover ? 1500 : 3500);
    }, hover ? 0 : (index % 6) * 450);
    return () => {
      clearTimeout(start);
      if (timer) clearInterval(timer);
    };
  }, [photos.length, hover, index]);

  return (
    <article
      onClick={onOpen}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className="group bg-white rounded-3xl overflow-hidden border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition duration-300 cursor-pointer"
    >
      <div className="relative h-60 overflow-hidden bg-slate-100">
        {photos.map((p, n) => (
          <img key={p + n} src={p} alt={n === idx ? item.name : ""} loading="lazy" className={`absolute inset-0 w-full h-full object-cover transition duration-700 ${n === idx ? "opacity-100 scale-105" : "opacity-0 scale-100"}`} />
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
        {photos.length > 1 && (
          <div className="absolute top-3 inset-x-3 flex gap-1">
            {photos.map((_, n) => (
              <button
                key={n}
                type="button"
                aria-label={`الصورة ${n + 1}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setIdx(n);
                }}
                className={`h-1 flex-1 rounded-full transition cursor-pointer ${n === idx ? "bg-white" : "bg-white/40 hover:bg-white/70"}`}
              />
            ))}
          </div>
        )}
        {item.tag && <span className="absolute top-6 right-3 text-[11px] font-black text-white px-3 py-1 rounded-full shadow" style={{ background: accent }}>{item.tag}</span>}
        <span className="absolute top-6 left-3 inline-flex items-center gap-1 text-[11px] font-black bg-black/40 backdrop-blur text-white px-2.5 py-1 rounded-full">
          <Images className="w-3.5 h-3.5" aria-hidden="true" />
          {photos.length}
        </span>
        <div className="absolute bottom-0 inset-x-0 p-4 text-white">
          <h3 className="text-xl font-black leading-tight drop-shadow">{item.name}</h3>
          <p className="mt-1 text-xs text-white/85 flex items-center gap-1"><MapPin className="w-3.5 h-3.5" aria-hidden="true" />{item.place}</p>
        </div>
      </div>
      <div className="p-4 space-y-3">
        {item.description && <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">{item.description}</p>}
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5 min-w-0">
            {(item.chips ?? []).slice(0, 3).map((c) => (
              <span key={c} className="text-[11px] font-bold bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full truncate max-w-[9rem]">{c}</span>
            ))}
          </div>
          <span
            className="shrink-0 text-xs font-black px-3.5 py-2 rounded-full border transition text-[var(--accent)] group-hover:text-white group-hover:bg-[var(--accent)]"
            style={{ borderColor: accent, ["--accent" as string]: accent }}
          >
            التفاصيل
          </span>
        </div>
      </div>
    </article>
  );
}

function ExploreDetails({ item, accent, onClose }: { item: ExploreItem; accent: string; onClose: () => void }) {
  const photos = item.photos.length ? item.photos : ["/assets/dest-harbor-coast.jpg"];
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const next = () => setIdx((n) => (n + 1) % photos.length);
  const prev = () => setIdx((n) => (n - 1 + photos.length) % photos.length);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") next();
      if (e.key === "ArrowRight") prev();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose]);
  useEffect(() => {
    if (paused || photos.length < 2) return;
    const t = setInterval(next, 4000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, photos.length]);

  const facts = item.facts.filter((f) => f.value);
  const tints = ["bg-sky-50 text-sky-700", "bg-amber-50 text-amber-700", "bg-emerald-50 text-emerald-700", "bg-rose-50 text-rose-700"];

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto" dir="rtl" onClick={onClose}>
      <div className="relative w-full max-w-3xl my-auto bg-white rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={item.name}>
        <div className="text-white px-5 py-2.5 text-xs font-black flex items-center justify-between" style={{ background: accent }}>
          <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" aria-hidden="true" />{item.place}</span>
          {item.tag && <span className="bg-white/20 px-3 py-0.5 rounded-full">{item.tag}</span>}
        </div>

        <div className="relative h-72 sm:h-96 bg-black overflow-hidden" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <img src={photos[idx]} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-60" />
          <img key={idx} src={photos[idx]} alt={item.name} onClick={next} className="relative z-10 w-full h-full object-contain cursor-pointer animate-in fade-in duration-500" />
          {photos.length > 1 && (
            <>
              <div className="absolute top-3 inset-x-4 z-20 flex gap-1">
                {photos.map((_, n) => (
                  <button key={n} type="button" aria-label={`الصورة ${n + 1}`} onClick={() => setIdx(n)} className={`h-1 flex-1 rounded-full cursor-pointer ${n === idx ? "bg-white" : "bg-white/40"}`} />
                ))}
              </div>
              <button type="button" onClick={prev} aria-label="السابقة" className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/40 hover:bg-black/60 text-white grid place-items-center cursor-pointer"><ChevronRight className="w-5 h-5" /></button>
              <button type="button" onClick={next} aria-label="التالية" className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/40 hover:bg-black/60 text-white grid place-items-center cursor-pointer"><ChevronLeft className="w-5 h-5" /></button>
            </>
          )}
          <button type="button" onClick={onClose} aria-label="إغلاق" className="absolute top-7 left-3 z-30 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-700 grid place-items-center shadow cursor-pointer"><X className="w-5 h-5" /></button>
          <div className="absolute bottom-0 inset-x-0 z-20 p-5 bg-gradient-to-t from-black/80 to-transparent text-white pointer-events-none">
            <h2 className="text-2xl sm:text-3xl font-black drop-shadow">{item.name}</h2>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-5 max-h-[45vh] overflow-y-auto">
          {facts.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {facts.map((f, n) => (
                <div key={f.label} className={`rounded-2xl p-3 ${tints[n % tints.length]}`}>
                  <f.icon className="w-5 h-5" aria-hidden="true" />
                  <div className="mt-1.5 text-[11px] font-bold opacity-80">{f.label}</div>
                  <div className="text-sm font-black text-slate-900 leading-snug">{f.value}</div>
                </div>
              ))}
            </div>
          )}
          {item.description && <p className="text-sm text-slate-700 leading-loose whitespace-pre-line">{item.description}</p>}
          {item.chips && item.chips.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {item.chips.map((c) => (
                <span key={c} className="text-xs font-bold px-3 py-1.5 rounded-full border border-slate-200 bg-slate-50 text-slate-700">{c}</span>
              ))}
            </div>
          )}
        </div>

        {item.mapsUrl && (
          <div className="border-t border-slate-100 p-4 flex justify-end bg-slate-50">
            <a href={item.mapsUrl} target="_blank" rel="noopener noreferrer" className="h-11 px-5 rounded-2xl text-white text-sm font-black inline-flex items-center gap-2 hover:opacity-90 transition" style={{ background: accent }}>
              <Navigation className="w-4 h-4" aria-hidden="true" /> الاتجاهات على الخريطة
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

