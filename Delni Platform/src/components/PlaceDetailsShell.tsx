import { BackClose } from "@/components/BackClose";
import { useEffect, useState, type ReactNode } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight, Info, LayoutGrid, MapPin, Navigation, Sparkles, X, type LucideIcon } from "lucide-react";

/** One coloured fact tile (city, hours, stars…) */
export type DetailFact = { icon: LucideIcon; label: string; value?: ReactNode; sub?: ReactNode };

const TINTS = ["bg-sky-50 text-sky-700", "bg-amber-50 text-amber-700", "bg-emerald-50 text-emerald-700", "bg-rose-50 text-rose-700", "bg-violet-50 text-violet-700", "bg-teal-50 text-teal-700"];

/** Google Maps link from a saved link or a free-text place */
export function mapsHref(q?: string | null): string {
  const v = String(q ?? "").trim();
  if (!v) return "";
  return /^https?:\/\//i.test(v) ? v : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v)}`;
}

/**
 * The details window of every place on the platform, in the beaches design: the photos on one side (a slow zoom,
 * arrows, thumbnails with a progress bar, arrow keys), the text on the other (name, a badge line, coloured fact tiles,
 * the description, "what you find there" chips, extra sections) and the main buttons pinned at the bottom.
 */
export function PlaceDetailsShell({
  title,
  place,
  tag,
  photos: given,
  fallbackPhotos = ["/assets/dest-harbor-coast.jpg"],
  accent,
  onClose,
  topActions,
  badges,
  facts = [],
  description,
  chips = [],
  chipsTitle = "ماذا تجد هناك",
  highlight,
  children,
  mapsUrl,
  mapsLabel = "الاتجاهات على خرائط Google",
  footer,
}: {
  title: string;
  /** small line on the photo (city, address) */
  place?: string;
  /** chip on the photo (type, category) */
  tag?: string;
  photos: string[];
  fallbackPhotos?: string[];
  accent: string;
  onClose: () => void;
  /** round buttons next to the close button (favourite, share) */
  topActions?: ReactNode;
  /** a line of badges under the name (stars, discount, open now) */
  badges?: ReactNode;
  facts?: DetailFact[];
  description?: string | null;
  chips?: string[];
  chipsTitle?: string;
  /** a card right under the name (the Delni discount pass) */
  highlight?: ReactNode;
  /** extra sections under the chips (branches, nearby places, experiences) */
  children?: ReactNode;
  mapsUrl?: string | null;
  mapsLabel?: string;
  /** more buttons in the bottom bar (call, WhatsApp) */
  footer?: ReactNode;
}) {
  const photos = given.filter(Boolean).length ? given.filter(Boolean) : fallbackPhotos;
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const next = () => setIdx((n) => (n + 1) % photos.length);
  const prev = () => setIdx((n) => (n - 1 + photos.length) % photos.length);

  useEffect(() => setIdx(0), [title]);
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
  }, [onClose, photos.length]);
  useEffect(() => {
    if (paused || photos.length < 2) return;
    const t = setInterval(next, 4500);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, photos.length, idx]);

  const [moreText, setMoreText] = useState(false);
  const [moreChips, setMoreChips] = useState(false);
  useEffect(() => {
    setMoreText(false);
    setMoreChips(false);
  }, [title]);
  const longText = (description ?? "").length > 220;
  const CHIP_LIMIT = 12;
  const tabs = [
    { id: "overview", label: "نظرة عامة", icon: LayoutGrid, count: 0 },
    ...(chips.length > 0 ? [{ id: "features", label: chipsTitle.length > 12 ? "المزايا" : chipsTitle, icon: Sparkles, count: chips.length }] : []),
    ...(children ? [{ id: "more", label: "المزيد", icon: MapPin, count: 0 }] : []),
  ];
  const [tab, setTab] = useState("overview");
  useEffect(() => setTab("overview"), [title]);
  const chipsShown = moreChips ? chips : chips.slice(0, CHIP_LIMIT);
  const shownFacts = facts.filter((f) => f.value !== undefined && f.value !== null && f.value !== "");
  const href = mapsHref(mapsUrl);

  return (
    <div className="fixed inset-0 z-[100] bg-[#06121F]/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in" dir="rtl" onClick={onClose}>
      <BackClose onClose={onClose} />
      <div
        className="xd-card relative w-full max-w-5xl my-auto bg-white rounded-[30px] overflow-hidden shadow-[0_50px_120px_-40px_rgba(0,0,0,.8)] grid md:grid-cols-[1.1fr_1fr]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{ ["--accent" as string]: accent }}
      >
        {/* Photos: one large with a slow zoom, thumbnails under it */}
        <div className="relative bg-slate-950 min-h-[300px] md:min-h-[600px] overflow-hidden" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          {photos.map((src, n) => (
            <img loading="lazy" decoding="async"
              key={src + n}
              src={src}
              alt={n === idx ? title : ""}
              onClick={next}
              className={`absolute inset-0 w-full h-full object-cover cursor-pointer transition-opacity duration-700 ${n === idx ? "opacity-100 xd-ken" : "opacity-0"}`}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30 pointer-events-none" />

          <div className="absolute top-4 inset-x-4 z-20 flex items-center justify-between gap-2">
            {place ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-black text-white px-3 py-1.5 rounded-full bg-black/30 backdrop-blur-md ring-1 ring-white/20 min-w-0">
                <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{place}</span>
              </span>
            ) : <span />}
            {tag && <span className="shrink-0 text-xs font-black text-white px-3 py-1.5 rounded-full ring-1 ring-white/25" style={{ background: accent }}>{tag}</span>}
          </div>

          {photos.length > 1 && (
            <>
              <button type="button" onClick={prev} aria-label="الصورة السابقة" className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/15 hover:bg-white text-white hover:text-slate-900 backdrop-blur-md ring-1 ring-white/30 grid place-items-center cursor-pointer transition active:scale-90"><ChevronRight className="w-5 h-5" aria-hidden="true" /></button>
              <button type="button" onClick={next} aria-label="الصورة التالية" className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/15 hover:bg-white text-white hover:text-slate-900 backdrop-blur-md ring-1 ring-white/30 grid place-items-center cursor-pointer transition active:scale-90"><ChevronLeft className="w-5 h-5" aria-hidden="true" /></button>
              <div className="absolute bottom-4 inset-x-4 z-20 flex gap-2 justify-center">
                {photos.map((src, n) => (
                  <button key={n} type="button" onClick={() => setIdx(n)} aria-label={`الصورة ${n + 1}`}
                    className={`relative w-14 h-10 rounded-lg overflow-hidden cursor-pointer transition ${n === idx ? "ring-2 ring-white scale-105" : "opacity-60 hover:opacity-100"}`}>
                    <img loading="lazy" decoding="async" src={src} alt="" className="w-full h-full object-cover" />
                    {n === idx && !paused && <span key={idx} className="xd-bar absolute bottom-0 start-0 h-0.5 bg-white" />}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Text side */}
        <div className="relative flex flex-col md:max-h-[600px]">
          <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
            {topActions}
            <button type="button" onClick={onClose} aria-label="إغلاق" className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 grid place-items-center cursor-pointer transition hover:rotate-90 duration-300"><X className="w-5 h-5" aria-hidden="true" /></button>
          </div>
          <div className="p-6 sm:p-7 pb-4 space-y-5 overflow-y-auto">
            <div className="xd-in pe-24" style={{ animationDelay: "80ms" }}>
              <h2 className="text-[26px] sm:text-3xl font-black text-slate-900 leading-tight tracking-[-0.02em]">{title}</h2>
              {badges && <div className="mt-3 flex flex-wrap items-center gap-2">{badges}</div>}
            </div>

            {highlight && <div className="xd-in" style={{ animationDelay: "120ms" }}>{highlight}</div>}

            {/* Tabs: the overview, what the place offers, and the extras (branches, nearby, experiences) */}
            {tabs.length > 1 && (
              <div className="xd-in sticky -top-1 z-10 -mx-1 px-1 py-1 bg-white/90 backdrop-blur" style={{ animationDelay: "150ms" }}>
                <div className="relative grid p-1 rounded-2xl bg-slate-100" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }} role="tablist" aria-label="أقسام التفاصيل">
                  <span aria-hidden="true" className="absolute top-1 bottom-1 rounded-xl bg-white shadow-sm transition-all duration-300" style={{ width: `calc((100% - 8px) / ${tabs.length})`, insetInlineStart: `calc(4px + (100% - 8px) / ${tabs.length} * ${Math.max(0, tabs.findIndex((t) => t.id === tab))})`, transitionTimingFunction: "cubic-bezier(.2,.8,.2,1)" }} />
                  {tabs.map((t) => (
                    <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
                      className={`relative h-9 rounded-xl text-[12.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${tab === t.id ? "text-slate-900" : "text-slate-500 hover:text-slate-800"}`}>
                      <t.icon className="w-3.5 h-3.5" style={tab === t.id ? { color: accent } : undefined} aria-hidden="true" />
                      {t.label}
                      {t.count ? <span className="text-[10.5px] font-bold text-slate-400 tabular-nums">{t.count}</span> : null}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div key={tab} className="space-y-5" style={{ animation: "xd-in .35s cubic-bezier(.2,.8,.2,1) both" }}>
              {tab === "overview" && (
                <>
                  {shownFacts.length > 0 && (
                    <dl className="grid grid-cols-2 gap-2">
                      {shownFacts.map((f) => (
                        <div key={f.label} className="flex items-start gap-2.5 rounded-2xl bg-slate-50 ring-1 ring-slate-100 p-3 transition hover:bg-white hover:ring-slate-200">
                          <span className="w-8 h-8 shrink-0 rounded-xl grid place-items-center" style={{ background: `${accent}14`, color: accent }}><f.icon className="w-4 h-4" aria-hidden="true" /></span>
                          <div className="min-w-0">
                            <dt className="text-[11px] font-bold text-slate-500">{f.label}</dt>
                            <dd className="text-[13px] font-black text-slate-900 leading-snug break-words" dir="auto">{f.value}</dd>
                            {f.sub && <dd className="text-[11px] font-bold text-slate-500 leading-snug">{f.sub}</dd>}
                          </div>
                        </div>
                      ))}
                    </dl>
                  )}
                  {description && (
                    <DetailsSection icon={Info} title="نبذة" delay={0} accent={accent}>
                      <div className="relative">
                        <p className={`text-[14px] text-slate-700 leading-7 whitespace-pre-line ${longText && !moreText ? "line-clamp-4" : ""}`}>{description}</p>
                        {longText && !moreText && <span className="pointer-events-none absolute bottom-0 inset-x-0 h-8 bg-gradient-to-t from-white to-transparent" aria-hidden="true" />}
                      </div>
                      {longText && <MoreButton open={moreText} onClick={() => setMoreText((v) => !v)} accent={accent} />}
                    </DetailsSection>
                  )}
                  {/* A single tab: the extras follow the overview */}
                  {tabs.length === 1 && chips.length > 0 && <ChipList chips={chipsShown} accent={accent} />}
                  {tabs.length === 1 && children && <div className="space-y-3">{children}</div>}
                </>
              )}

              {tab === "features" && (
                <>
                  <ChipList chips={chipsShown} accent={accent} />
                  {chips.length > CHIP_LIMIT && (
                    <MoreButton open={moreChips} onClick={() => setMoreChips((v) => !v)} accent={accent} label={moreChips ? "عرض أقل" : `عرض ${chips.length - CHIP_LIMIT} أخرى`} />
                  )}
                </>
              )}

              {tab === "more" && <div className="space-y-3">{children}</div>}
            </div>
          </div>

          {(href || footer) && (
            <div className="mt-auto p-4 sm:p-5 border-t border-slate-100 flex flex-wrap sm:flex-nowrap gap-2">
              {footer}
              {href && (
                <a href={href} target="_blank" rel="noopener noreferrer"
                  className="group relative overflow-hidden h-11 basis-full sm:basis-auto sm:flex-[1.6] rounded-2xl text-white text-sm font-black inline-flex items-center justify-center gap-2 transition active:scale-[0.98] shadow-[0_14px_30px_-16px_var(--accent)]" style={{ background: accent }}>
                  <span aria-hidden className="budget-shine absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                  <Navigation className="relative w-4 h-4 transition-transform group-hover:-rotate-12" aria-hidden="true" />
                  <span className="relative">{mapsLabel === "الاتجاهات على خرائط Google" ? "الاتجاهات" : mapsLabel}</span>
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** A soft button for the bottom bar (call, WhatsApp) */
export function DetailsButton({ href, icon: Icon, label, tone = "slate", external }: { href: string; icon: LucideIcon; label: string; tone?: "slate" | "green"; external?: boolean }) {
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`flex-1 h-11 rounded-2xl text-sm font-black inline-flex items-center justify-center gap-2 transition active:scale-[0.98] ${tone === "green" ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100" : "bg-slate-100 text-slate-800 hover:bg-slate-200"}`}
    >
      <Icon className="w-4 h-4" aria-hidden="true" />
      <span className="truncate" dir="auto">{label}</span>
    </a>
  );
}

/** A titled block of the details window: a small coloured icon, the title (and a count), then its content */
function DetailsSection({ icon: Icon, title, count, delay, accent, children }: { icon: LucideIcon; title: string; count?: number; delay: number; accent: string; children: ReactNode }) {
  return (
    <section className="xd-in" style={{ animationDelay: `${delay}ms` }}>
      <h3 className="mb-2.5 flex items-center gap-2 text-[13px] font-black text-slate-900">
        <span className="w-6 h-6 rounded-lg grid place-items-center" style={{ background: `${accent}1A`, color: accent }}><Icon className="w-3.5 h-3.5" aria-hidden="true" /></span>
        {title}
        {count !== undefined && <span className="text-[11px] font-bold text-slate-400">({count})</span>}
        <span className="flex-1 h-px bg-slate-100" aria-hidden="true" />
      </h3>
      {children}
    </section>
  );
}

/** «عرض المزيد» / «عرض أقل» */
function MoreButton({ open, onClick, accent, label }: { open: boolean; onClick: () => void; accent: string; label?: string }) {
  return (
    <button type="button" onClick={onClick} aria-expanded={open} className="mt-2 inline-flex items-center gap-1 text-[12px] font-black cursor-pointer transition hover:gap-1.5" style={{ color: accent }}>
      {label ?? (open ? "عرض أقل" : "عرض المزيد")}
      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
    </button>
  );
}

/** The «what you find there» chips */
function ChipList({ chips, accent }: { chips: string[]; accent: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      {chips.map((c) => (
        <span key={c} className="inline-flex items-center gap-1.5 text-xs font-black ps-1.5 pe-3 py-1.5 rounded-full bg-slate-50 ring-1 ring-slate-200 text-slate-700">
          <span className="w-5 h-5 rounded-full grid place-items-center text-white" style={{ background: accent }}><Check className="w-3 h-3" strokeWidth={3} aria-hidden="true" /></span>
          {c}
        </span>
      ))}
    </div>
  );
}
