import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Images, Ticket, Loader2, LocateFixed, MapPin, Navigation, Search, SearchX, X, type LucideIcon } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { HeroSlideshow } from "@/components/HeroSlideshow";
import { formatDistance, LIBYA_CITIES, orderByDistance, useNearby, type Distance } from "@/lib/nearby";
import { CoastStrip, CraftLoom, SoonShowcase } from "@/components/ExploreSignatures";

/** One beach or handicraft as the public pages show it */
export type ExploreItem = {
  id: string;
  name: string;
  /** small line under the name (city, landmark) */
  place: string;
  /** the city, for "nearest first" when the record has no map link */
  city?: string;
  /** chip on the photo (beach type, landmark) */
  tag?: string;
  /** value the filter list matches (city, landmark) */
  group?: string;
  description?: string;
  photos: string[];
  mapsUrl?: string;
  /** coloured fact boxes (cards and details window) */
  facts: { icon: LucideIcon; label: string; value?: string | null }[];
  chips?: string[];
  /** beaches: free or paid entry, shown on the card and in the details */
  entry?: { free: boolean; label: string };
};

const TINTS = ["bg-sky-50 text-sky-700", "bg-amber-50 text-amber-700", "bg-emerald-50 text-emerald-700", "bg-rose-50 text-rose-700"];

/**
 * The public gallery shared by «شواطئ ليبيا» and «الحرف اليدوية الليبية», in the malls page's design: a hero slideshow,
 * the white filter bar (search, city / landmark list, feature chips, nearest first from the tourist's position), cards
 * whose photos change by themselves with coloured fact tiles, and a details window with a photo slideshow.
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
  const [group, setGroup] = useState("all");
  const [chip, setChip] = useState<string | null>(null);
  // Handicrafts: the craft family picked on the loom, and the words that find it
  const [family, setFamily] = useState<{ key: string; words: string[] } | null>(null);
  const [open, setOpen] = useState<ExploreItem | null>(null);
  const unit = active === "beaches" ? "شاطئ" : "حرفة";

  // ?q= from the home search
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setQuery(q);
  }, []);

  // Ordered by distance from the start, like the malls: the tourist's position is asked for when the page opens
  const nearby = useNearby(true);
  const origin = nearby.status === "ready" ? nearby.origin : null;

  const groups = useMemo(() => {
    const counts = new Map<string, number>();
    for (const i of items ?? []) if (i.group?.trim()) counts.set(i.group.trim(), (counts.get(i.group.trim()) || 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ar"));
  }, [items]);

  // Feature / material chips: the most common ones in the listed records
  const chipOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const i of items ?? []) for (const c of i.chips ?? []) counts.set(c, (counts.get(c) || 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([c]) => c);
  }, [items]);

  const matching = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (items ?? []).filter((i) => {
      if (group !== "all" && i.group?.trim() !== group) return false;
      if (chip && !(i.chips ?? []).includes(chip)) return false;
      if (family && !family.words.some((w) => [i.name, i.description ?? "", ...(i.chips ?? [])].join(" ").includes(w))) return false;
      if (q && ![i.name, i.place, i.tag ?? "", i.description ?? "", ...(i.chips ?? [])].some((v) => v.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [items, query, group, chip, family]);

  const near = useMemo(() => orderByDistance(matching, (i) => i.id, (i) => ({ mapsUrl: i.mapsUrl, city: i.city ?? i.place }), origin, false), [matching, origin]);
  // nearest first once the position is known; until then the order they were added (the server sends the newest last)
  const list = useMemo(() => (origin ? near.items : matching), [near, origin, matching]);

  const activeFilters = [!!query.trim(), group !== "all", !!chip, !!family].filter(Boolean).length;
  const clearFilters = () => {
    setQuery("");
    setGroup("all");
    setChip(null);
    setFamily(null);
  };

  // The signature pieces read the records: beaches by city, crafts by their texts
  const beachesByCity = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const i of items ?? []) if (i.group?.trim()) m.set(i.group.trim(), [...(m.get(i.group.trim()) ?? []), i.name]);
    return m;
  }, [items]);
  const craftTexts = useMemo(() => (items ?? []).map((i) => [i.name, i.description ?? "", ...(i.chips ?? [])].join(" ")), [items]);

  const heroImages = useMemo(() => {
    const photos = (items ?? []).map((i) => i.photos[0]).filter(Boolean);
    return photos.length >= 2 ? photos.slice(0, 5) : heroFallback;
  }, [items, heroFallback]);

  return (
    <div className="min-h-screen bg-[#F7F8FA]" dir="rtl">
      <Header active={active} />

      {/* Hero */}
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
            <div className="mt-5 flex flex-wrap gap-2 text-sm font-black">
              <span className="bg-white/15 backdrop-blur-md px-3.5 py-1.5 rounded-full tabular-nums">{items.length} {unit}</span>
              {groups.length > 0 && (
                <span className="px-3.5 py-1.5 rounded-full tabular-nums text-white" style={{ background: `${accent}E6` }}>
                  {active === "beaches" ? `في ${groups.length} ${groups.length <= 10 ? "مدن" : "مدينة"}` : `من ${groups.length} ${groups.length <= 10 ? "معالم" : "معلماً"}`}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Filters: search and city / landmark, then the feature chips and where "nearest" is measured from */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 sm:-mt-8 relative z-20 mb-8">
        <div className="bg-white rounded-3xl p-3 sm:p-4 shadow-[0_18px_40px_-24px_rgba(11,20,36,0.45)] text-[#0F172A] space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <label className="flex-1 bg-[#F4F6F8] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#00736F]/30 transition h-14 px-3 rounded-2xl flex items-center gap-2.5 cursor-text">
              <Search className="w-5 h-5 shrink-0" style={{ color: accent }} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label={searchPlaceholder}
                placeholder={searchPlaceholder}
                className="flex-1 min-w-0 h-full text-sm font-bold outline-none bg-transparent"
              />
              {query && (
                <button type="button" onClick={() => setQuery("")} aria-label="مسح البحث" className="w-8 h-8 shrink-0 grid place-items-center rounded-full text-slate-500 hover:bg-slate-200 cursor-pointer">
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </label>
            <label className="sm:w-60 bg-[#F4F6F8] h-14 px-3 rounded-2xl flex items-center gap-2.5 cursor-pointer">
              <MapPin className="w-5 h-5 shrink-0" style={{ color: accent }} aria-hidden="true" />
              <select value={group} onChange={(e) => setGroup(e.target.value)} aria-label={groupLabel} className="flex-1 min-w-0 h-full text-sm font-bold outline-none bg-transparent cursor-pointer">
                <option value="all">{active === "beaches" ? "كل المدن" : "كل المعالم"}</option>
                {groups.map(([name, n]) => (
                  <option key={name} value={name}>{name} ({n})</option>
                ))}
              </select>
            </label>
          </div>

          {(chipOptions.length > 0 || activeFilters > 0) && (
            <div className="flex flex-wrap items-center gap-2">
              {chipOptions.map((c) => {
                const on = chip === c;
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setChip(on ? null : c)}
                    className={`h-9 px-3.5 rounded-full text-[13px] font-black inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${on ? "text-white border-transparent" : "bg-white border-slate-200 text-slate-700 hover:border-slate-400"}`}
                    style={on ? { background: accent } : undefined}
                  >
                    <BadgeIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    {c}
                  </button>
                );
              })}
              {activeFilters > 0 && (
                <button type="button" onClick={clearFilters} className="ms-auto text-xs font-black text-slate-600 hover:text-[#B91C1C] underline underline-offset-2 cursor-pointer">
                  مسح الفلاتر
                </button>
              )}
            </div>
          )}

          <div role="status" className="text-xs font-bold flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-600">
            {nearby.status === "idle" || nearby.status === "locating" ? (
              <span className="inline-flex items-center gap-1.5"><Loader2 className="w-3.5 h-3.5 animate-spin" style={{ color: accent }} aria-hidden="true" />نحدد موقعك لنعرض الأقرب إليك…</span>
            ) : nearby.status === "ready" ? (
              <>
                <span className="inline-flex items-center gap-1.5" style={{ color: accent }}>
                  <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
                  {nearby.source?.kind === "city" ? `الأقرب إليك أولاً، من مدينة ${nearby.source.name}` : "الأقرب إليك أولاً، حسب موقعك الحالي"}
                </span>
                <button type="button" onClick={nearby.locate} className="underline underline-offset-2 cursor-pointer">تحديث</button>
              </>
            ) : (
              <>
                <span>لم نتمكن من معرفة موقعك. اختر مدينتك لنرتّب النتائج من الأقرب:</span>
                <select value="" onChange={(e) => e.target.value && nearby.chooseCity(e.target.value)} className="h-8 px-2 rounded-lg border border-amber-200 bg-white text-xs font-bold cursor-pointer">
                  <option value="">اختر مدينتك</option>
                  {LIBYA_CITIES.map((c) => (
                    <option key={c.ar} value={c.ar}>{c.ar}</option>
                  ))}
                </select>
              </>
            )}
          </div>
        </div>
      </div>

      {/* The page's signature: the coast for beaches, the loom of crafts for handicrafts */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
        {active === "beaches" ? (
          <CoastStrip counts={beachesByCity} active={group} onPick={setGroup} />
        ) : (
          <CraftLoom texts={craftTexts} active={family?.key ?? null} onPick={(key, words) => setFamily(key ? { key, words } : null)} />
        )}
      </div>

      {/* Results */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 sm:pb-28">
        {items === null ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="bg-white rounded-3xl overflow-hidden">
                <div className="h-52 bg-slate-200 animate-pulse" />
                <div className="p-5 space-y-3">
                  <div className="h-5 w-2/3 bg-slate-200 rounded animate-pulse" />
                  <div className="h-4 w-1/2 bg-slate-100 rounded animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <SoonShowcase
            icon={BadgeIcon}
            accent={accent}
            title={active === "beaches" ? "شواطئ ليبيا في طريقها إليك" : "الحرف الليبية في طريقها إليك"}
            text={emptyText}
            photos={heroFallback.map((src, k) => ({ src, label: active === "beaches" ? ["ساحل صبراتة", "ساحل لبدة", "ساحل المتوسط", "ميناء طرابلس"][k] ?? "" : ["من أسواق ليبيا", "صنعة يدوية", "تراث ليبي", "سوق قديم"][k] ?? "" }))}
          />
        ) : list.length === 0 ? (
          <div className="text-center py-14 px-4 bg-white rounded-3xl">
            <SearchX className="w-10 h-10 mx-auto mb-3 text-slate-400" strokeWidth={1.75} aria-hidden="true" />
            <h2 className="font-black text-slate-800 text-lg">لا توجد نتائج تطابق هذه الفلاتر</h2>
            <button type="button" onClick={clearFilters} className="mt-4 h-10 px-5 rounded-full text-white text-sm font-black cursor-pointer" style={{ background: accent }}>
              مسح الفلاتر
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {list.map((item, i) => (
              <ExploreCard key={item.id} item={item} index={i} accent={accent} distance={near.distances.get(item.id)} onOpen={() => setOpen(item)} />
            ))}
          </div>
        )}
      </main>

      {open && <ExploreDetails item={open} accent={accent} onClose={() => setOpen(null)} />}
      <Footer />
    </div>
  );
}

/**
 * One beach or craft, like a mall card: the photo fills the top with the name over it and plays the photos like a story
 * (faster under the mouse), the key facts sit in small coloured tiles, then the chips and the details button.
 */
function ExploreCard({ item, index, accent, distance: d, onOpen }: { item: ExploreItem; index: number; accent: string; distance?: Distance; onOpen: () => void }) {
  const [photo, setPhoto] = useState(0);
  const [hover, setHover] = useState(false);
  const photos = item.photos.length ? item.photos : ["/assets/dest-harbor-coast.jpg"];
  const count = photos.length;

  useEffect(() => {
    if (count <= 1) return;
    let t: ReturnType<typeof setInterval>;
    const start = setTimeout(() => {
      t = setInterval(() => setPhoto((p) => (p + 1) % count), hover ? 1500 : 3500);
    }, hover ? 0 : 600 * (index % 4));
    return () => {
      clearTimeout(start);
      clearInterval(t);
    };
  }, [hover, count, index, photo]);

  // Up to three facts as tiles (the place is already under the name)
  const tiles = item.facts.filter((f) => f.value && f.value !== item.place).slice(0, 3);

  return (
    <article
      onClick={onOpen}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen())}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      role="button"
      tabIndex={0}
      style={{ animationDelay: `${Math.min(index, 8) * 70}ms`, ["--accent" as string]: accent }}
      className="animate-fade-up group relative bg-white rounded-[28px] overflow-hidden cursor-pointer flex flex-col outline-none ring-1 ring-slate-200/80 hover:ring-slate-300 focus-visible:ring-4 focus-visible:ring-slate-300 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.15)] hover:shadow-[0_30px_60px_-30px_rgba(11,20,36,0.55)] hover:-translate-y-1.5 transition-[transform,box-shadow] duration-500"
    >
      {/* Photos */}
      <div className="relative h-64 overflow-hidden bg-slate-900">
        {photos.map((src, i) => (
          <img
            key={src + i}
            src={src}
            alt={i === 0 ? item.name : ""}
            loading="lazy"
            className={`absolute inset-0 w-full h-full object-cover transition-[opacity,transform] duration-[900ms] ease-out ${i === photo ? "opacity-100" : "opacity-0"} ${hover ? "scale-110" : "scale-100"}`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-[#06121F]/90 via-[#06121F]/25 to-black/20" />
        {item.entry && (
          <span className={`absolute bottom-[4.6rem] end-3 z-10 text-[11px] font-black px-2.5 py-1 rounded-full text-white shadow ${item.entry.free ? "bg-emerald-500" : "bg-amber-500"}`}>{item.entry.label}</span>
        )}

        {count > 1 && (
          <div className="absolute top-2.5 inset-x-4 flex gap-1" dir="ltr">
            {photos.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPhoto(i);
                }}
                aria-label={`الصورة ${i + 1}`}
                className="flex-1 py-1.5 cursor-pointer group/bar"
              >
                <span className={`block h-1 rounded-full transition-colors duration-300 ${i === photo ? "bg-white" : "bg-white/40 group-hover/bar:bg-white/70"}`} />
              </button>
            ))}
          </div>
        )}

        {item.tag && (
          <span className="absolute top-5 start-4 text-[11px] font-black px-2.5 py-1 rounded-full text-white shadow" style={{ background: accent }}>
            {item.tag}
          </span>
        )}
        {count > 1 && (
          <span className="absolute top-5 end-4 inline-flex items-center gap-1 text-[11px] font-black px-2 py-1 rounded-full bg-black/45 text-white backdrop-blur-md tabular-nums">
            <Images className="w-3.5 h-3.5" aria-hidden="true" />
            {count}
          </span>
        )}

        <div className="absolute bottom-0 inset-x-0 p-4 text-white">
          <h2 className="text-2xl font-black leading-tight drop-shadow-md">{item.name}</h2>
          <div className="mt-1.5 flex items-center gap-2 text-[13px] font-bold">
            <span className="inline-flex items-center gap-1 text-white/85 min-w-0">
              <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.place}</span>
            </span>
            {d && (
              <span className="shrink-0 text-[11px] font-black px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-md" dir="ltr">
                {d.approx && d.km < 1 ? "في مدينتك" : formatDistance(d.km, d.approx, true)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="p-4 flex-1 flex flex-col gap-3.5">
        {tiles.length > 0 && (
          <div className={`grid gap-2 ${tiles.length === 3 ? "grid-cols-3" : tiles.length === 2 ? "grid-cols-2" : "grid-cols-1"}`}>
            {tiles.map((t, n) => (
              <div key={t.label} className={`rounded-2xl px-2.5 py-2 ${TINTS[n % TINTS.length]}`}>
                <div className="flex items-center gap-1 text-[10.5px] font-black opacity-80">
                  <t.icon className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.label}
                </div>
                <div className="mt-0.5 text-[12.5px] font-black text-[#0F172A] truncate" dir="auto">{t.value}</div>
              </div>
            ))}
          </div>
        )}

        {item.chips && item.chips.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="المميزات">
            {item.chips.slice(0, 4).map((c) => (
              <li key={c} className="text-[11px] font-bold text-slate-700 bg-white border border-slate-200 px-2 py-1 rounded-full">{c}</li>
            ))}
            {item.chips.length > 4 && (
              <li className="text-[11px] font-black px-2 py-1 rounded-full" style={{ color: accent, background: `${accent}1A` }}>+{item.chips.length - 4}</li>
            )}
          </ul>
        )}

        <div className="mt-auto pt-3 border-t border-dashed border-slate-200 flex items-center justify-between gap-3">
          <span className="text-xs font-bold text-slate-500 line-clamp-1 min-w-0">{item.description || item.place}</span>
          <span className="shrink-0 inline-flex items-center gap-1.5 h-9 ps-4 pe-3 rounded-full bg-[#0F172A] group-hover:bg-[var(--accent)] text-white text-[13px] font-black transition-colors duration-300">
            التفاصيل
            <ArrowLeft className="w-4 h-4 transition-transform duration-300 group-hover:-translate-x-1" aria-hidden="true" />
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
    const t = setInterval(next, 4500);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, photos.length, idx]);

  const facts = item.facts.filter((f) => f.value);
  const tints = ["bg-sky-50 text-sky-700", "bg-amber-50 text-amber-700", "bg-emerald-50 text-emerald-700", "bg-rose-50 text-rose-700"];

  return (
    <div className="fixed inset-0 z-[100] bg-[#06121F]/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in" dir="rtl" onClick={onClose}>
      <div
        className="xd-card relative w-full max-w-5xl my-auto bg-white rounded-[30px] overflow-hidden shadow-[0_50px_120px_-40px_rgba(0,0,0,.8)] grid md:grid-cols-[1.1fr_1fr]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={item.name}
        style={{ ["--accent" as string]: accent }}
      >
        {/* Photos: one large with a slow zoom, thumbnails under it */}
        <div className="relative bg-slate-950 min-h-[300px] md:min-h-[560px] overflow-hidden" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          {photos.map((src, n) => (
            <img
              key={src + n}
              src={src}
              alt={n === idx ? item.name : ""}
              onClick={next}
              className={`absolute inset-0 w-full h-full object-cover cursor-pointer transition-opacity duration-700 ${n === idx ? "opacity-100 xd-ken" : "opacity-0"}`}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30 pointer-events-none" />

          <div className="absolute top-4 inset-x-4 z-20 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-black text-white px-3 py-1.5 rounded-full bg-black/30 backdrop-blur-md ring-1 ring-white/20">
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />{item.place}
            </span>
            {item.tag && <span className="text-xs font-black text-white px-3 py-1.5 rounded-full ring-1 ring-white/25" style={{ background: accent }}>{item.tag}</span>}
          </div>

          {photos.length > 1 && (
            <>
              <button type="button" onClick={prev} aria-label="الصورة السابقة" className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/15 hover:bg-white text-white hover:text-slate-900 backdrop-blur-md ring-1 ring-white/30 grid place-items-center cursor-pointer transition active:scale-90"><ChevronRight className="w-5 h-5" aria-hidden="true" /></button>
              <button type="button" onClick={next} aria-label="الصورة التالية" className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/15 hover:bg-white text-white hover:text-slate-900 backdrop-blur-md ring-1 ring-white/30 grid place-items-center cursor-pointer transition active:scale-90"><ChevronLeft className="w-5 h-5" aria-hidden="true" /></button>
              <div className="absolute bottom-4 inset-x-4 z-20 flex gap-2 justify-center">
                {photos.map((src, n) => (
                  <button key={n} type="button" onClick={() => setIdx(n)} aria-label={`الصورة ${n + 1}`}
                    className={`relative w-14 h-10 rounded-lg overflow-hidden cursor-pointer transition ${n === idx ? "ring-2 ring-white scale-105" : "opacity-60 hover:opacity-100"}`}>
                    <img src={src} alt="" className="w-full h-full object-cover" />
                    {n === idx && !paused && <span key={idx} className="xd-bar absolute bottom-0 start-0 h-0.5 bg-white" />}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Text side */}
        <div className="relative flex flex-col max-h-none md:max-h-[560px]">
          <button type="button" onClick={onClose} aria-label="إغلاق" className="absolute top-4 left-4 z-10 w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 grid place-items-center cursor-pointer transition hover:rotate-90 duration-300"><X className="w-5 h-5" aria-hidden="true" /></button>
          <div className="p-6 sm:p-7 pb-4 space-y-5 overflow-y-auto">
            <div className="xd-in pe-10" style={{ animationDelay: "80ms" }}>
              <h2 className="text-[26px] sm:text-3xl font-black text-slate-900 leading-tight tracking-[-0.02em]">{item.name}</h2>
              {item.entry && (
                <div className={`mt-3 inline-flex items-center gap-2.5 ps-1.5 pe-4 py-1.5 rounded-full ${item.entry.free ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200" : "bg-amber-50 text-amber-900 ring-1 ring-amber-200"}`}>
                  <span className={`w-7 h-7 rounded-full grid place-items-center text-white ${item.entry.free ? "bg-emerald-500" : "bg-amber-500"}`}><Ticket className="w-3.5 h-3.5" aria-hidden="true" /></span>
                  <span className="text-sm font-black">{item.entry.label}</span>
                </div>
              )}
            </div>

            {facts.length > 0 && (
              <div className="grid grid-cols-3 gap-2.5">
                {facts.map((f, n) => (
                  <div key={f.label} className={`xd-in rounded-2xl p-3 ${tints[n % tints.length]} transition hover:-translate-y-0.5`} style={{ animationDelay: `${160 + n * 70}ms` }}>
                    <f.icon className="w-5 h-5" aria-hidden="true" />
                    <div className="mt-1.5 text-[11px] font-bold opacity-80">{f.label}</div>
                    <div className="text-sm font-black text-slate-900 leading-snug">{f.value}</div>
                  </div>
                ))}
              </div>
            )}

            {item.description && (
              <p className="xd-in text-[14.5px] text-slate-700 leading-8 whitespace-pre-line" style={{ animationDelay: "320ms" }}>{item.description}</p>
            )}

            {item.chips && item.chips.length > 0 && (
              <div className="xd-in" style={{ animationDelay: "400ms" }}>
                <p className="text-xs font-black text-slate-500 mb-2">ماذا تجد هناك</p>
                <div className="flex flex-wrap gap-2">
                  {item.chips.map((c) => (
                    <span key={c} className="inline-flex items-center gap-1.5 text-xs font-black ps-1.5 pe-3 py-1.5 rounded-full bg-slate-50 ring-1 ring-slate-200 text-slate-700">
                      <span className="w-5 h-5 rounded-full grid place-items-center text-white" style={{ background: accent }}><Check className="w-3 h-3" strokeWidth={3} aria-hidden="true" /></span>
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {item.mapsUrl && (
            <div className="mt-auto p-5 sm:p-6 pt-3 border-t border-slate-100">
              <a href={item.mapsUrl} target="_blank" rel="noopener noreferrer"
                className="group relative overflow-hidden h-12 w-full rounded-2xl text-white text-sm font-black inline-flex items-center justify-center gap-2 transition active:scale-[0.98] shadow-[0_14px_30px_-16px_var(--accent)]" style={{ background: accent }}>
                <span aria-hidden className="budget-shine absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                <Navigation className="relative w-4 h-4 transition-transform group-hover:-rotate-12" aria-hidden="true" />
                <span className="relative">الاتجاهات على خرائط Google</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
