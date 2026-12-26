import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Gem, GraduationCap, MapPin, SearchX, Sparkles } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { HeroSlideshow } from "@/components/HeroSlideshow";
import { FilterBar, LocationLine } from "@/components/FilterBar";
import { ExploreDetails, type ExploreItem } from "@/components/ExploreGallery";
import { SoonShowcase } from "@/components/ExploreSignatures";
import { apiGetHandicrafts } from "@/lib/api";
import { CRAFT_META, CRAFT_TYPES, craftMeta, type CraftType } from "@/lib/crafts";
import { formatDistance, orderByDistance, useNearby, type Distance } from "@/lib/nearby";

export const Route = createFileRoute("/handicrafts")({
  head: () => ({
    meta: [
      { title: "الحرف اليدوية الليبية | منصة دلّني" },
      { name: "description", content: "الحرف اليدوية الليبية: الفخار والنسيج والفضة والجلود والسعف والنحاس، في أي مدينة تجدها، وهل تُقدَّم فيها دورات تعليمية." },
    ],
  }),
  component: HandicraftsPage,
});

const HERO = ["/assets/dest-ghadames-alleys.jpg", "/assets/dest-tripoli-medina.jpg", "/assets/dest-tripoli-old-city.jpg", "/assets/dest-gharyan-courtyard.jpg"];

type Craft = ExploreItem & { type: CraftType; courses: boolean };

// Where each family is best known, under its name on the loom
const WHERE: Record<CraftType, string> = {
  "فخار وخزف": "غريان",
  "نسيج وسجاد": "مصراتة ونالوت",
  "الفضة والحلي": "المدينة القديمة",
  "الجلود والأحذية": "غدامس وغات",
  "السعف والخوص": "الواحات",
  "النحاس والنقش": "سوق النحاسين",
};

/**
 * «الحرف اليدوية الليبية»: the six craft families as coloured tiles (they filter the list), the shared filter bar,
 * then the crafts in a bento grid (one large card, the rest around it) instead of a long column.
 */
function HandicraftsPage() {
  const [items, setItems] = useState<Craft[] | null>(null);
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("all");
  const [type, setType] = useState<CraftType | null>(null);
  const [onlyCourses, setOnlyCourses] = useState(false);
  const [open, setOpen] = useState<Craft | null>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setQuery(q);
    apiGetHandicrafts()
      .then((rows) =>
        setItems(
          rows.map((c) => {
            const t = (CRAFT_TYPES as readonly string[]).includes(c.craft_type) ? (c.craft_type as CraftType) : "فخار وخزف";
            const courses = !!c.has_courses;
            return {
              id: String(c.craft_id),
              name: String(c.craft_name || ""),
              place: String(c.city || ""),
              city: c.city || undefined,
              tag: t,
              group: c.city || undefined,
              description: c.description || undefined,
              photos: Array.isArray(c.photos) ? c.photos : [],
              mapsUrl: c.google_maps_url || undefined,
              type: t,
              courses,
              facts: [
                { icon: CRAFT_META[t].icon, label: "نوع الصناعة", value: t },
                { icon: MapPin, label: "المدينة", value: c.city },
                { icon: GraduationCap, label: "الدورات التعليمية", value: courses ? "متاحة" : "غير متاحة" },
              ],
            };
          }),
        ),
      )
      .catch(() => setItems([]));
  }, []);

  const nearby = useNearby(true);
  const origin = nearby.status === "ready" ? nearby.origin : null;

  const cities = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of items ?? []) if (i.city) m.set(i.city, (m.get(i.city) || 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ar"));
  }, [items]);

  // Everything but the type, so each tile can say how many it would show
  const base = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (items ?? []).filter(
      (i) =>
        (city === "all" || i.city === city) &&
        (!onlyCourses || i.courses) &&
        (!q || [i.name, i.place, i.type, i.description ?? ""].some((v) => v.toLowerCase().includes(q))),
    );
  }, [items, query, city, onlyCourses]);
  const typeCount = (t: CraftType) => base.filter((i) => i.type === t).length;
  const matching = useMemo(() => (type ? base.filter((i) => i.type === type) : base), [base, type]);
  const near = useMemo(() => orderByDistance(matching, (i) => i.id, (i) => ({ mapsUrl: i.mapsUrl, city: i.city ?? i.place }), origin, false), [matching, origin]);
  const list = origin ? near.items : matching;

  const filtered = !!query.trim() || city !== "all" || !!type || onlyCourses;
  const clear = () => {
    setQuery("");
    setCity("all");
    setType(null);
    setOnlyCourses(false);
  };
  const withCourses = (items ?? []).filter((i) => i.courses).length;
  const heroImages = useMemo(() => {
    const p = (items ?? []).map((i) => i.photos[0]).filter(Boolean);
    return p.length >= 2 ? p.slice(0, 5) : HERO;
  }, [items]);

  return (
    <div className="min-h-screen bg-[#F7F8FA]" dir="rtl">
      <Header active="crafts" />

      {/* Hero */}
      <div className="relative h-[400px] sm:h-[460px] overflow-hidden bg-[#0B1424]">
        <HeroSlideshow images={heroImages} alt="الحرف اليدوية الليبية" intervalMs={4500} />
        <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#0B1424]/90 via-[#0B1424]/40 to-black/10" />
        <div className="relative z-20 h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-end pb-16 sm:pb-20 text-white">
          <span className="inline-flex w-fit items-center gap-2 text-xs font-black bg-white/15 backdrop-blur-md px-3 py-1.5 rounded-full mb-4 ring-1 ring-white/20">
            <Gem className="w-4 h-4 text-[#F2C46D]" aria-hidden="true" />
            تراث تصنعه الأيدي
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-[-0.02em] leading-[1.05]">الحرف اليدوية الليبية</h1>
          <p className="mt-4 text-white/85 max-w-2xl text-base sm:text-lg leading-relaxed">
            فخار غريان، ومرقوم مصراتة، وفضة طرابلس، وجلود غات: صناعات توارثتها الأجيال. اعرف أين تجدها، وأين تتعلّمها.
          </p>
          {items && items.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2 text-[13px] font-black">
              <span className="bg-white/15 backdrop-blur-md px-3.5 py-1.5 rounded-full tabular-nums ring-1 ring-white/15">{items.length} {items.length >= 3 && items.length <= 10 ? "صناعات" : "صناعة"}</span>
              {cities.length > 0 && <span className="bg-white/15 backdrop-blur-md px-3.5 py-1.5 rounded-full tabular-nums ring-1 ring-white/15">في {cities.length} {cities.length >= 3 && cities.length <= 10 ? "مدن" : "مدينة"}</span>}
              {withCourses > 0 && (
                <span className="px-3.5 py-1.5 rounded-full tabular-nums bg-emerald-500/90 inline-flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4" aria-hidden="true" /> {withCourses} بدورات تعليمية
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-7 relative z-20">
        <FilterBar
          search={{ value: query, onChange: setQuery, placeholder: "ابحث باسم الصناعة أو المدينة…" }}
          selects={[
            {
              icon: MapPin,
              label: "المدينة",
              value: city,
              onChange: setCity,
              options: [{ value: "all", label: "كل المدن" }, ...cities.map(([n, c]) => ({ value: n, label: `${n} (${c})` }))],
            },
          ]}
          toggles={[{ icon: GraduationCap, label: "بدورات تعليمية", on: onlyCourses, onToggle: () => setOnlyCourses(!onlyCourses) }]}
          count={list.length}
          countWord={["صناعة", "صناعات"]}
          onClear={filtered ? clear : null}
          status={<LocationLine nearby={nearby} />}
        />
      </div>

      {/* The six families: the loom of crafts, in the platform's navy, teal and orange; a tile filters the list */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10" aria-labelledby="craft-types">
        <div className="relative overflow-hidden rounded-[30px] text-white bg-[linear-gradient(135deg,#0B1424_0%,#0E2530_55%,#00534F_100%)] shadow-[0_30px_60px_-35px_rgba(11,20,36,.85)]">
          <div aria-hidden="true" className="h-5 cl-band-delni" />
          <div className="px-5 sm:px-7 py-5">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <div className="text-xs font-black text-[#F2C46D] inline-flex items-center gap-1.5"><Sparkles className="w-4 h-4" aria-hidden="true" /> صنعة أيدٍ ليبية</div>
                <h2 id="craft-types" className="text-xl sm:text-2xl font-black">ماذا تبحث أن تقتني؟</h2>
              </div>
              {type && (
                <button type="button" onClick={() => setType(null)} className="ms-auto text-xs font-black text-[#F2C46D] underline underline-offset-2 cursor-pointer">
                  عرض كل الحرف
                </button>
              )}
            </div>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {CRAFT_TYPES.map((t, i) => {
                const m = CRAFT_META[t];
                const on = type === t;
                const n = typeCount(t);
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setType(on ? null : t)}
                    className={`group relative text-start rounded-2xl p-3.5 border transition cursor-pointer overflow-hidden active:scale-[0.98] ${on ? "bg-white text-[#0B1424] border-white shadow-xl -translate-y-0.5" : "bg-white/[0.06] border-white/10 hover:bg-white/[0.11] hover:-translate-y-0.5"}`}
                    style={{ animation: `bp-in-next .45s ${i * 0.05}s both` }}
                  >
                    <span className={`w-10 h-10 rounded-xl grid place-items-center mb-2.5 transition group-hover:rotate-[-6deg] ${on ? "bg-[#D96B27] text-white" : "bg-[#F2C46D]/15 text-[#F2C46D]"}`}>
                      <m.icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <span className="block font-black text-sm leading-tight">{t}</span>
                    <span className={`block text-[11px] mt-0.5 ${on ? "text-slate-500" : "text-white/55"}`}>{WHERE[t]}</span>
                    <span className={`absolute top-3 end-3 text-[11px] font-black tabular-nums ${on ? "text-[#00736F]" : n ? "text-[#F2C46D]" : "text-white/30"}`}>{n || "قريباً"}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div aria-hidden="true" className="h-3 cl-band-delni opacity-70" />
        </div>
      </section>

      {/* The crafts */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 pb-20 sm:pb-28">
        {items === null ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 auto-rows-[240px] gap-4" aria-busy="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className={`rounded-3xl bg-slate-200/70 animate-pulse ${i === 0 ? "sm:col-span-2 sm:row-span-2" : ""}`} />
            ))}
          </div>
        ) : items.length === 0 ? (
          <SoonShowcase
            icon={Gem}
            accent="#00736F"
            title="الحرف الليبية في طريقها إليك"
            text="نعمل على إضافة الحرف اليدوية الليبية: نوعها، وفي أي مدينة تجدها، وهل تُقدَّم فيها دورات تعليمية."
            photos={HERO.map((src, k) => ({ src, label: ["من أسواق ليبيا", "صنعة يدوية", "تراث ليبي", "سوق قديم"][k] ?? "" }))}
          />
        ) : list.length === 0 ? (
          <div className="text-center py-14 px-4 bg-white rounded-3xl ring-1 ring-black/[0.05]">
            <SearchX className="w-10 h-10 mx-auto mb-3 text-slate-400" strokeWidth={1.75} aria-hidden="true" />
            <h2 className="font-black text-slate-800 text-lg">لا توجد صناعة تطابق اختيارك</h2>
            <p className="text-sm text-slate-500 mt-1">{type ? `لم تُضف صناعة من نوع «${type}» بهذه الفلاتر بعد.` : "جرّب مدينة أخرى أو امسح الفلاتر."}</p>
            <button type="button" onClick={clear} className="mt-4 h-10 px-5 rounded-full bg-[#00736F] text-white text-sm font-black cursor-pointer">مسح الفلاتر</button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="text-lg sm:text-xl font-black text-[#0F172A]">{type ? type : "كل الصناعات"}</h2>
              {origin && <span className="text-xs font-bold text-slate-500">الأقرب إليك أولاً</span>}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 auto-rows-[250px] gap-4 [grid-auto-flow:dense]">
              {list.map((item, i) => (
                <CraftCard key={item.id} item={item} index={i} big={i === 0 && list.length >= 3} distance={near.distances.get(item.id)} onOpen={() => setOpen(item)} />
              ))}
            </div>
          </>
        )}
      </main>

      {open && <ExploreDetails item={open} accent={craftMeta(open.type).color} onClose={() => setOpen(null)} />}
      <Footer />
    </div>
  );
}

/** One craft in the bento grid: the photo fills it, the type and courses sit on top, name and city at the bottom. */
function CraftCard({ item, index, big, distance: d, onOpen }: { item: Craft; index: number; big: boolean; distance?: Distance; onOpen: () => void }) {
  const m = CRAFT_META[item.type];
  const photos = item.photos.length ? item.photos : ["/assets/dest-tripoli-medina.jpg"];
  const [hover, setHover] = useState(false);
  const [photo, setPhoto] = useState(0);
  // Under the mouse the photos play, one every 1.6 s
  useEffect(() => {
    if (!hover || photos.length < 2) return;
    const t = setInterval(() => setPhoto((p) => (p + 1) % photos.length), 1600);
    return () => clearInterval(t);
  }, [hover, photos.length]);

  return (
    <button
      type="button"
      onClick={onOpen}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => {
        setHover(false);
        setPhoto(0);
      }}
      aria-label={`${item.name}، ${item.type}، ${item.place}`}
      className={`craft-card group relative overflow-hidden rounded-[28px] text-start cursor-pointer bg-[#0B1424] shadow-[0_18px_40px_-28px_rgba(11,20,36,0.7)] ring-1 ring-black/5 transition-[transform,box-shadow] duration-500 hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(11,20,36,0.8)] focus-visible:outline-none focus-visible:ring-4 ${big ? "sm:col-span-2 sm:row-span-2" : ""}`}
      style={{ animationDelay: `${Math.min(index, 8) * 70}ms`, ["--tw-ring-color" as string]: `${m.color}55` }}
    >
      {photos.map((src, n) => (
        <img
          key={src + n}
          src={src}
          alt=""
          loading={index < 3 ? "eager" : "lazy"}
          decoding="async"
          className={`absolute inset-0 w-full h-full object-cover transition-[opacity,transform] duration-[900ms] ease-out group-hover:scale-[1.06] ${n === photo ? "opacity-100" : "opacity-0"}`}
        />
      ))}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/0" />

      <div className="absolute top-3 inset-x-3 flex items-start justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-black ps-1 pe-2.5 py-1 rounded-full bg-white/95 backdrop-blur" style={{ color: m.color }}>
          <span className="w-6 h-6 rounded-full grid place-items-center text-white" style={{ background: m.color }}>
            <m.icon className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
          {item.type}
        </span>
        {item.courses && (
          <span className="inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-1 rounded-full bg-emerald-500 text-white shadow-[0_8px_18px_-8px_rgba(16,185,129,0.9)]">
            <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" /> دورات تعليمية
          </span>
        )}
      </div>

      {big && (
        <span className="absolute top-14 start-3 inline-flex items-center gap-1 text-[10.5px] font-black px-2 py-0.5 rounded-full bg-[#F2C46D] text-[#0F172A]">
          <Sparkles className="w-3 h-3" aria-hidden="true" /> صناعة مميزة
        </span>
      )}

      <div className="absolute bottom-0 inset-x-0 p-4 sm:p-5 text-white">
        <h3 className={`font-black leading-tight tracking-[-0.01em] ${big ? "text-2xl sm:text-3xl" : "text-lg"}`}>{item.name}</h3>
        <div className="mt-1.5 flex items-center gap-2 text-[12.5px] font-bold text-white/85">
          <span className="inline-flex items-center gap-1 min-w-0">
            <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{item.place}</span>
          </span>
          {d && (
            <span className="shrink-0 text-[11px] font-black px-2 py-0.5 rounded-full bg-white/15 backdrop-blur" dir="ltr">
              {d.approx && d.km < 1 ? "في مدينتك" : formatDistance(d.km, d.approx, true)}
            </span>
          )}
        </div>
        {item.description && (
          <p className={`text-[12.5px] leading-6 text-white/80 overflow-hidden transition-all duration-500 ${big ? "hidden sm:block mt-2.5 max-h-24 line-clamp-3" : "max-h-0 opacity-0 group-hover:max-h-16 group-hover:opacity-100 group-hover:mt-2 line-clamp-2"}`}>
            {item.description}
          </p>
        )}
        <span className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-black text-white/95">
          التفاصيل
          <ArrowLeft className="w-4 h-4 transition-transform duration-300 group-hover:-translate-x-1" aria-hidden="true" />
        </span>
      </div>
    </button>
  );
}
