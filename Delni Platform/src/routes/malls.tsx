import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Clock3,
  Images,
  Layers,
  Loader2,
  LocateFixed,
  MapPin,
  Search,
  SearchX,
  ShoppingBag,
  Store,
  X,
} from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { HeroSlideshow } from "@/components/HeroSlideshow";
import { MallDetailsModal } from "@/components/MallDetailsModal";
import { NearbyPromoAds } from "@/components/NearbyPromoAds";
import { MallPulse, SoonShowcase } from "@/components/ExploreSignatures";
import { useLanguage } from "@/lib/i18n";
import { apiGetMalls } from "@/lib/api";
import { formatDistance, LIBYA_CITIES, orderByDistance, useNearby, type Distance } from "@/lib/nearby";
import { hoursLabel, mapMall, openState, serviceInfo, MALL_SERVICES, type Mall } from "@/lib/malls";

export const Route = createFileRoute("/malls")({
  head: () => ({
    meta: [
      { title: "المولات والمراكز التجارية في ليبيا | منصة دلّني" },
      { name: "description", content: "المولات والمراكز التجارية القريبة منك في ليبيا: ساعات العمل، الخدمات، الصور والموقع على الخريطة." },
    ],
  }),
  component: MallsPage,
});

const HERO_FALLBACK = ["/assets/libya/mall-benghazi-shopping-center.jpg", "/assets/libya/mall-benghazi-covered-market.jpg", "/assets/libya/mall-tripoli-medina-souq.jpg"];

function MallsPage() {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";
  const [malls, setMalls] = useState<Mall[] | null>(null);
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("all");
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [service, setService] = useState<string | null>(null);
  const [selected, setSelected] = useState<Mall | null>(null);
  // Re-reads "open now" every minute while the page is open
  const [, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    apiGetMalls()
      .then((rows) => alive && setMalls(rows.map(mapMall).filter((m) => m.id && m.status !== "موقوف")))
      .catch(() => alive && setMalls([]));
    const timer = setInterval(() => setTick((t) => t + 1), 60_000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  // ?q= from the home search, ?open=<id> from a "nearby" link
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setQuery(q);
  }, []);
  useEffect(() => {
    if (!malls?.length) return;
    const id = new URLSearchParams(window.location.search).get("open");
    const found = id && malls.find((m) => m.id === id);
    if (found) {
      setSelected(found);
      const url = new URL(window.location.href);
      url.searchParams.delete("open");
      window.history.replaceState(null, "", url.toString());
    }
  }, [malls]);

  // The list is ordered by distance from the start, so the tourist's position is asked for when the page opens
  const wantsLocation = true;
  const nearby = useNearby(wantsLocation);
  const origin = wantsLocation && nearby.status === "ready" ? nearby.origin : null;

  const cities = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of malls ?? []) if (m.city.trim()) counts.set(m.city.trim(), (counts.get(m.city.trim()) || 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ar"));
  }, [malls]);

  // Service chips: the services that the listed malls really offer, most common first
  const serviceChips = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of malls ?? []) for (const s of m.services) counts.set(s, (counts.get(s) || 0) + 1);
    const known = MALL_SERVICES.map((s) => s.ar);
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || known.indexOf(a[0]) - known.indexOf(b[0]))
      .slice(0, 6)
      .map(([name]) => name);
  }, [malls]);

  const matching = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (malls ?? []).filter((m) => {
      if (city !== "all" && m.city.trim() !== city) return false;
      if (service && !m.services.includes(service)) return false;
      if (onlyOpen && !openState(m, isAr).open) return false;
      if (q && ![m.name, m.city, m.description, ...m.services].some((v) => v.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [malls, query, city, service, onlyOpen, isAr]);

  const near = useMemo(() => orderByDistance(matching, (m) => m.id, (m) => ({ mapsUrl: m.mapsUrl, city: m.city }), origin, false), [matching, origin]);

  // Always nearest first; until the position is known (or if it is refused) the list is alphabetical
  const list = useMemo(
    () => (origin ? near.items : [...near.items].sort((a, b) => a.name.localeCompare(b.name, isAr ? "ar" : "en"))),
    [near, origin, isAr],
  );

  const activeFilters = [!!query.trim(), city !== "all", onlyOpen, !!service].filter(Boolean).length;
  const clearFilters = () => {
    setQuery("");
    setCity("all");
    setOnlyOpen(false);
    setService(null);
  };

  const heroImages = useMemo(() => {
    const photos = (malls ?? []).map((m) => m.photos[0]).filter((p) => p && !HERO_FALLBACK.includes(p));
    return photos.length >= 2 ? photos.slice(0, 5) : HERO_FALLBACK;
  }, [malls]);

  const openNow = (malls ?? []).filter((m) => openState(m, isAr).open).length;
  // The city line: each city with its malls and how many are open now
  const cityLine = useMemo(() => {
    const m = new Map<string, { name: string; count: number; open: number }>();
    for (const x of malls ?? []) {
      const c = m.get(x.city) ?? { name: x.city, count: 0, open: 0 };
      c.count += 1;
      if (openState(x, isAr).open) c.open += 1;
      m.set(x.city, c);
    }
    return [...m.values()].sort((a, b) => b.count - a.count);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [malls, isAr, openNow]);

  return (
    <div className="min-h-screen bg-[#F7F8FA]" dir={dir}>
      <Header active="malls" />

      {/* Hero */}
      <div className="relative h-[420px] sm:h-[480px] overflow-hidden bg-[#0B1424]">
        <HeroSlideshow images={heroImages} alt={isAr ? "المولات والمراكز التجارية في ليبيا" : "Malls in Libya"} intervalMs={4000} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/10 z-10" />
        <div className="relative z-20 h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-end pb-16 sm:pb-20 text-white">
          <span className="inline-flex w-fit items-center gap-2 text-xs font-black bg-white/15 backdrop-blur-md px-3 py-1.5 rounded-full mb-4">
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            {isAr ? "تسوّق في ليبيا" : "Shopping in Libya"}
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight leading-[1.05] drop-shadow-[0_2px_12px_rgba(0,0,0,0.35)]">
            {isAr ? "المولات والمراكز التجارية" : "Malls & shopping centres"}
          </h1>
          <p className="mt-4 text-white/90 max-w-2xl text-base sm:text-lg leading-relaxed">
            {isAr
              ? "أقرب المولات إليك أولاً، مع ساعات العمل والخدمات المتوفرة والطريق على الخريطة."
              : "The malls nearest to you first, with opening hours, services and directions."}
          </p>
          {malls && malls.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2 text-sm font-black">
              <span className="bg-white/15 backdrop-blur-md px-3.5 py-1.5 rounded-full tabular-nums">
                {isAr ? `${malls.length} ${malls.length <= 10 ? "مولات" : "مولاً"}` : `${malls.length} malls`}
              </span>
              <span className={`px-3.5 py-1.5 rounded-full tabular-nums ${openNow > 0 ? "bg-emerald-500/90" : "bg-white/15 backdrop-blur-md"}`}>
                {openNow > 0 ? (isAr ? `${openNow} مفتوح الآن` : `${openNow} open now`) : isAr ? "كلها مغلقة الآن" : "All closed right now"}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Filters: search and city, then "open now" and the services the malls really offer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 sm:-mt-8 relative z-20 mb-8">
        <div className="bg-white rounded-3xl p-3 sm:p-4 shadow-[0_18px_40px_-24px_rgba(11,20,36,0.45)] text-[#0F172A] space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <label className="flex-1 bg-[#F4F6F8] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#00736F]/30 transition h-14 px-3 rounded-2xl flex items-center gap-2.5 cursor-text">
              <Search className="w-5 h-5 text-[#00736F] shrink-0" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label={isAr ? "ابحث عن مول أو خدمة" : "Search a mall or service"}
                placeholder={isAr ? "ابحث باسم المول أو خدمة مثل سينما…" : "Search a mall or a service like cinema…"}
                className="flex-1 min-w-0 h-full text-sm font-bold outline-none bg-transparent"
              />
              {query && (
                <button type="button" onClick={() => setQuery("")} aria-label={isAr ? "مسح البحث" : "Clear search"} className="w-8 h-8 shrink-0 grid place-items-center rounded-full text-slate-500 hover:bg-slate-200 cursor-pointer">
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </label>
            <label className="sm:w-56 bg-[#F4F6F8] h-14 px-3 rounded-2xl flex items-center gap-2.5 cursor-pointer">
              <MapPin className="w-5 h-5 text-[#00736F] shrink-0" aria-hidden="true" />
              <select value={city} onChange={(e) => setCity(e.target.value)} aria-label={isAr ? "المدينة" : "City"} className="flex-1 min-w-0 h-full text-sm font-bold outline-none bg-transparent cursor-pointer">
                <option value="all">{isAr ? "كل المدن" : "All cities"}</option>
                {cities.map(([name, n]) => (
                  <option key={name} value={name}>{name} ({n})</option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={onlyOpen}
              onClick={() => setOnlyOpen(!onlyOpen)}
              className={`h-9 px-3.5 rounded-full text-[13px] font-black inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${onlyOpen ? "bg-emerald-600 border-emerald-600 text-white" : "bg-white border-slate-200 text-slate-700 hover:border-emerald-500"}`}
            >
              <Clock3 className="w-3.5 h-3.5" aria-hidden="true" />
              {isAr ? "مفتوح الآن" : "Open now"}
            </button>
            {serviceChips.map((s) => {
              const info = serviceInfo(s);
              const on = service === s;
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setService(on ? null : s)}
                  className={`h-9 px-3.5 rounded-full text-[13px] font-black inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${on ? "bg-[#00736F] border-[#00736F] text-white" : "bg-white border-slate-200 text-slate-700 hover:border-[#00736F]/50"}`}
                >
                  <info.icon className="w-3.5 h-3.5" aria-hidden="true" />
                  {info.label(isAr)}
                </button>
              );
            })}
            {activeFilters > 0 && (
              <button type="button" onClick={clearFilters} className="ms-auto text-xs font-black text-slate-600 hover:text-[#B91C1C] underline underline-offset-2 cursor-pointer">
                {isAr ? "مسح الفلاتر" : "Clear filters"}
              </button>
            )}
          </div>

          {/* Where "nearest" is measured from */}
          <div role="status" className="text-xs font-bold flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-600">
            {nearby.status === "idle" || nearby.status === "locating" ? (
              <span className="inline-flex items-center gap-1.5"><Loader2 className="w-3.5 h-3.5 animate-spin text-[#00736F]" aria-hidden="true" />{isAr ? "نحدد موقعك لنعرض الأقرب إليك…" : "Finding your location…"}</span>
            ) : nearby.status === "ready" ? (
              <>
                <span className="inline-flex items-center gap-1.5 text-[#00736F]">
                  <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
                  {nearby.source?.kind === "city"
                    ? isAr ? `الأقرب إليك أولاً، من مدينة ${nearby.source.name}` : `Nearest first, from ${nearby.source.name}`
                    : isAr ? "الأقرب إليك أولاً، حسب موقعك الحالي" : "Nearest to you first"}
                </span>
                <button type="button" onClick={nearby.locate} className="underline underline-offset-2 cursor-pointer">{isAr ? "تحديث" : "Update"}</button>
              </>
            ) : (
              <>
                <span>{isAr ? "لم نتمكن من معرفة موقعك. اختر مدينتك لنرتّب المولات من الأقرب:" : "We could not get your location. Pick your city:"}</span>
                <select value="" onChange={(e) => e.target.value && nearby.chooseCity(e.target.value)} className="h-8 px-2 rounded-lg border border-amber-200 bg-white text-xs font-bold cursor-pointer">
                  <option value="">{isAr ? "اختر مدينتك" : "Choose your city"}</option>
                  {LIBYA_CITIES.map((c) => (
                    <option key={c.ar} value={c.ar}>{isAr ? c.ar : c.en}</option>
                  ))}
                </select>
              </>
            )}
          </div>
        </div>
      </div>

      {/* The page's signature: Libya's clock and the line of cities */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
        <MallPulse total={malls?.length ?? 0} open={openNow} cities={cityLine} active={city} onPick={setCity} isAr={isAr} />
      </div>

      {/* Results */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 sm:pb-28">
        {malls === null ? (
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
        ) : malls.length === 0 ? (
          <SoonShowcase
            icon={ShoppingBag}
            accent="#00736F"
            title={isAr ? "مولات ليبيا في طريقها إليك" : "Libya's malls are on their way"}
            text={isAr ? "نعمل على إضافة المراكز التجارية في المدن الليبية: مواعيدها، وخدماتها، وأقربها إليك، وهل هي مفتوحة الآن." : "We are adding the shopping centres of Libyan cities: hours, services, the nearest to you and whether they are open now."}
            photos={[
              { src: HERO_FALLBACK[0], label: isAr ? "بنغازي" : "Benghazi" },
              { src: HERO_FALLBACK[2], label: isAr ? "سوق المدينة القديمة" : "Old city souq" },
              { src: HERO_FALLBACK[1], label: isAr ? "السوق المسقوف" : "Covered market" },
            ]}
          />
        ) : list.length === 0 ? (
          <div className="text-center py-14 px-4 bg-white rounded-3xl">
            <SearchX className="w-10 h-10 mx-auto mb-3 text-slate-400" strokeWidth={1.75} aria-hidden="true" />
            <h2 className="font-black text-slate-800 text-lg">{isAr ? "لا توجد مولات تطابق هذه الفلاتر" : "No malls match these filters"}</h2>
            <button type="button" onClick={clearFilters} className="mt-4 h-10 px-5 rounded-full bg-[#00736F] text-white text-sm font-black cursor-pointer">
              {isAr ? "مسح الفلاتر" : "Clear filters"}
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {list.map((m, i) => (
              <MallCard key={m.id} mall={m} index={i} isAr={isAr} distance={near.distances.get(m.id)} onOpen={() => setSelected(m)} />
            ))}
          </div>
        )}
      </main>

      <MallDetailsModal mall={selected} onClose={() => setSelected(null)} />

      {/* Hotels and restaurants near the tourist, as a rotating promotion */}
      <NearbyPromoAds page="mall" origin={origin} isAr={isAr} />
      <Footer />
    </div>
  );
}

/**
 * One mall in the list: the photo fills the top with the name over it; hovering plays the mall's photos like a story,
 * the key numbers sit in small coloured tiles, then the services and the details button.
 */
function MallCard({ mall: m, index, isAr, distance: d, onOpen }: { mall: Mall; index: number; isAr: boolean; distance?: Distance; onOpen: () => void }) {
  const [photo, setPhoto] = useState(0);
  const [hover, setHover] = useState(false);
  const state = openState(m, isAr);
  const count = m.photos.length;

  // The photos change on their own (faster under the mouse); each card starts a little later than the one before it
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

  const tiles = [
    { icon: Clock3, tone: "bg-amber-50 text-amber-700", label: isAr ? "الدوام" : "Hours", value: hoursLabel(m, isAr) },
    m.storesCount ? { icon: Store, tone: "bg-violet-50 text-violet-700", label: isAr ? "المحلات" : "Stores", value: isAr ? `${m.storesCount} محلاً` : `${m.storesCount}` } : null,
    m.floorsCount ? { icon: Layers, tone: "bg-sky-50 text-sky-700", label: isAr ? "الطوابق" : "Floors", value: isAr ? `${m.floorsCount} طوابق` : `${m.floorsCount}` } : null,
  ].filter(Boolean) as { icon: typeof Clock3; tone: string; label: string; value: string }[];

  return (
    <article
      onClick={onOpen}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen())}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      role="button"
      tabIndex={0}
      style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}
      className="animate-fade-up group relative bg-white rounded-[28px] overflow-hidden cursor-pointer flex flex-col outline-none ring-1 ring-slate-200/80 hover:ring-[#00736F]/40 focus-visible:ring-4 focus-visible:ring-[#00736F]/30 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.15)] hover:shadow-[0_30px_60px_-30px_rgba(0,115,111,0.55)] hover:-translate-y-1.5 transition-[transform,box-shadow] duration-500"
    >
      {/* Photos */}
      <div className="relative h-64 overflow-hidden bg-slate-900">
        {m.photos.map((src, i) => (
          <img
            key={src + i}
            src={src}
            alt={i === 0 ? m.name : ""}
            loading="lazy"
            className={`absolute inset-0 w-full h-full object-cover transition-[opacity,transform] duration-[900ms] ease-out ${i === photo ? "opacity-100" : "opacity-0"} ${hover ? "scale-110" : "scale-100"}`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-[#06121F]/90 via-[#06121F]/25 to-black/20" />

        {count > 1 && (
          <div className="absolute top-2.5 inset-x-4 flex gap-1" dir="ltr">
            {m.photos.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPhoto(i);
                }}
                aria-label={isAr ? `الصورة ${i + 1}` : `Photo ${i + 1}`}
                className="flex-1 py-1.5 cursor-pointer group/bar"
              >
                <span className={`block h-1 rounded-full transition-colors duration-300 ${i === photo ? "bg-white" : "bg-white/40 group-hover/bar:bg-white/70"}`} />
              </button>
            ))}
          </div>
        )}

        <span className={`absolute top-5 start-4 inline-flex items-center gap-1.5 text-[11px] font-black px-2.5 py-1 rounded-full backdrop-blur-md ${state.open ? "bg-emerald-500/95 text-white" : "bg-white/90 text-slate-800"}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${state.open ? "bg-white animate-pulse" : "bg-rose-500"}`} />
          {state.label}
        </span>
        {count > 1 && (
          <span className="absolute top-5 end-4 inline-flex items-center gap-1 text-[11px] font-black px-2 py-1 rounded-full bg-black/45 text-white backdrop-blur-md tabular-nums">
            <Images className="w-3.5 h-3.5" aria-hidden="true" />
            {count}
          </span>
        )}

        <div className="absolute bottom-0 inset-x-0 p-4 text-white">
          <h2 className="text-2xl font-black leading-tight drop-shadow-md">{m.name}</h2>
          <div className="mt-1.5 flex items-center gap-2 text-[13px] font-bold">
            <span className="inline-flex items-center gap-1 text-white/85 min-w-0">
              <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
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
      <div className="p-4 flex-1 flex flex-col gap-3.5">
        <div className={`grid gap-2 ${tiles.length === 3 ? "grid-cols-3" : tiles.length === 2 ? "grid-cols-2" : "grid-cols-1"}`}>
          {tiles.map((t) => (
            <div key={t.label} className={`rounded-2xl px-2.5 py-2 ${t.tone}`}>
              <div className="flex items-center gap-1 text-[10.5px] font-black opacity-80">
                <t.icon className="w-3.5 h-3.5" aria-hidden="true" />
                {t.label}
              </div>
              <div className="mt-0.5 text-[12.5px] font-black text-[#0F172A] truncate" dir="auto">{t.value}</div>
            </div>
          ))}
        </div>

        {m.services.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label={isAr ? "الخدمات" : "Services"}>
            {m.services.slice(0, 4).map((s) => {
              const info = serviceInfo(s);
              return (
                <li key={s} className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 bg-white border border-slate-200 px-2 py-1 rounded-full">
                  <info.icon className="w-3.5 h-3.5 text-[#00736F]" aria-hidden="true" />
                  {info.label(isAr)}
                </li>
              );
            })}
            {m.services.length > 4 && <li className="text-[11px] font-black text-[#00736F] bg-[#00736F]/10 px-2 py-1 rounded-full">+{m.services.length - 4}</li>}
          </ul>
        )}

        <div className="mt-auto pt-3 border-t border-dashed border-slate-200 flex items-center justify-between gap-3">
          <span className={`text-xs font-bold ${state.open ? "text-emerald-700" : "text-slate-500"}`}>{state.hint}</span>
          <span className="inline-flex items-center gap-1.5 h-9 ps-4 pe-3 rounded-full bg-[#0F172A] group-hover:bg-[#D96B27] text-white text-[13px] font-black transition-colors duration-300">
            {isAr ? "التفاصيل" : "Details"}
            <ArrowLeft className={`w-4 h-4 transition-transform duration-300 ${isAr ? "group-hover:-translate-x-1" : "rotate-180 group-hover:translate-x-1"}`} aria-hidden="true" />
          </span>
        </div>
      </div>
    </article>
  );
}
