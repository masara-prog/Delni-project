import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BadgePercent, CalendarDays, ChevronLeft, ChevronRight, MapPin, Megaphone, Sparkles, Ticket, X } from "lucide-react";
import { HeroSlideshow } from "@/components/HeroSlideshow";
import { useLanguage } from "@/lib/i18n";
import { apiGetEvents, eventDates, eventTypeInfo, libyaToday, money, type DelniEvent } from "@/lib/events";

const MONTHS_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const MONTHS_EN = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

/** Whether the event is running today (Libya time). */
export function eventIsOn(e: Pick<DelniEvent, "start_date" | "end_date">): boolean {
  const today = libyaToday();
  return e.start_date <= today && today <= e.end_date;
}

/** One event card: a calendar date block, the photo, type, Delni discount, place and the starting ticket price. */
export function EventCard({ event, onOpen, className = "" }: { event: DelniEvent; onOpen: () => void; className?: string }) {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const type = eventTypeInfo(event.event_type);
  const on = eventIsOn(event);
  // The day shown on the block: today for a running event, otherwise its first day
  const shown = on ? libyaToday() : event.start_date;
  const [, m, d] = shown.split("-").map(Number);
  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen())}
      className={`group bg-white rounded-[28px] overflow-hidden cursor-pointer flex flex-col outline-none focus-visible:ring-4 focus-visible:ring-[#00736F]/30 ring-1 ring-slate-200/70 hover:ring-[#00736F]/30 shadow-[0_1px_0_rgba(15,23,42,0.04)] hover:shadow-[0_28px_50px_-30px_rgba(11,20,36,0.6)] hover:-translate-y-1 transition duration-300 ${className}`}
    >
      <div className="relative h-48 overflow-hidden bg-slate-900">
        <img src={event.cover_image} alt={event.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-[1.06] transition-transform duration-700" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/20" />
        {/* Calendar block */}
        <div className="absolute top-3 start-3 w-14 rounded-2xl bg-white text-center shadow-lg overflow-hidden">
          <div className="bg-[#D96B27] text-white text-[10px] font-black py-0.5">{isAr ? MONTHS_AR[(m || 1) - 1] : MONTHS_EN[(m || 1) - 1]}</div>
          <div className="text-2xl font-black text-[#0F172A] leading-8 tabular-nums">{d}</div>
        </div>
        {(event.discount_percentage ?? 0) > 0 && (
          <span className="absolute top-3 end-3 inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-1 rounded-full bg-[#D96B27] text-white shadow">
            <BadgePercent className="w-3.5 h-3.5" aria-hidden="true" />
            {isAr ? `خصم ${event.discount_percentage}%` : `${event.discount_percentage}% off`}
          </span>
        )}
        <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-black px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-md text-white">
            <type.icon className="w-3.5 h-3.5" aria-hidden="true" />
            {isAr ? type.ar : type.en}
          </span>
          {on && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black px-2.5 py-1 rounded-full bg-emerald-500 text-white">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              {isAr ? "يحدث الآن" : "On now"}
            </span>
          )}
        </div>
      </div>
      <div className="p-4 flex-1 flex flex-col">
        <h3 className="text-[17px] font-black text-[#0F172A] leading-snug line-clamp-2 group-hover:text-[#00736F] transition-colors">{event.title}</h3>
        <p className="mt-1.5 text-[13px] text-slate-600 inline-flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#00736F] shrink-0" aria-hidden="true" />
          <span className="truncate">{event.venue_name} · {event.city}</span>
        </p>
        <p className="mt-1 text-[12px] text-slate-500 inline-flex items-center gap-1.5">
          <CalendarDays className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{eventDates(event, isAr)}</span>
        </p>
        <div className="mt-auto pt-4 flex items-center justify-between gap-2">
          <span className="text-[13px] font-black text-[#0F172A]">
            {event.sells_tickets && event.min_price !== null ? (
              event.min_price === 0 ? (isAr ? "دخول مجاني بحجز" : "Free, booking needed") : (
                <>
                  <span className="text-[11px] text-slate-500 font-bold">{isAr ? "تذاكر من " : "From "}</span>
                  <span className="text-[#00736F] text-base">{money(event.min_price)}</span>
                </>
              )
            ) : (
              <span className="text-slate-500 font-bold">{isAr ? "للتعريف، بدون تذاكر" : "No tickets needed"}</span>
            )}
          </span>
          <span className="h-9 px-3.5 rounded-full bg-[#0B1424] group-hover:bg-[#D96B27] text-white text-xs font-black inline-flex items-center gap-1 transition-colors">
            {event.sells_tickets ? (isAr ? "احجز" : "Book") : isAr ? "التفاصيل" : "Details"}
            <ChevronLeft className={`w-4 h-4 ${isAr ? "" : "rotate-180"}`} aria-hidden="true" />
          </span>
        </div>
      </div>
    </article>
  );
}

const HIDDEN_KEY = "dalni_events_strip_hidden";

/**
 * Home page row «عروض وفعاليات»: approved events on the home page, sliding one card at a time.
 * It pauses while the pointer or focus is on it, and does not move when the system asks for reduced motion.
 * The close button hides it for this visit.
 */
export function EventsStrip() {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";
  const [events, setEvents] = useState<DelniEvent[] | null>(null);
  const [hidden, setHidden] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);
  const paused = useRef(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(HIDDEN_KEY)) setHidden(true);
    } catch {}
    apiGetEvents().then((list) => setEvents((list ?? []).filter((e) => e.show_on_home)));
  }, []);

  const step = useCallback(
    (direction: 1 | -1) => {
      const row = rowRef.current;
      if (!row) return;
      const card = row.querySelector<HTMLElement>("[data-card]");
      const width = (card?.offsetWidth ?? 320) + 16;
      // In RTL the row scrolls towards negative values
      const sign = dir === "rtl" ? -1 : 1;
      const max = row.scrollWidth - row.clientWidth;
      const atEnd = Math.abs(row.scrollLeft) >= max - 8;
      if (direction === 1 && atEnd) row.scrollTo({ left: 0, behavior: "smooth" });
      else row.scrollBy({ left: direction * width * sign, behavior: "smooth" });
    },
    [dir],
  );

  useEffect(() => {
    if (!events || events.length < 2) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => !paused.current && !document.hidden && step(1), 4500);
    return () => clearInterval(timer);
  }, [events, step]);

  if (hidden || events === null) return null;

  const close = () => {
    setHidden(true);
    try {
      sessionStorage.setItem(HIDDEN_KEY, "1");
    } catch {}
  };

  const maxDiscount = events.reduce((m, e) => Math.max(m, e.discount_percentage ?? 0), 0);
  const cities = new Set(events.map((e) => e.city).filter(Boolean)).size;
  const hasEvents = events.length > 0;

  return (
    <section
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14"
      dir={dir}
      aria-label={isAr ? "فعاليات وسياحة في ليبيا" : "Events and tourism in Libya"}
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
      onFocus={() => (paused.current = true)}
      onBlur={() => (paused.current = false)}
      onTouchStart={() => (paused.current = true)}
    >
      <div className="relative overflow-hidden rounded-[36px] bg-[#0B1424] text-white shadow-[0_40px_80px_-40px_rgba(11,20,36,0.7)]">
        {/* Real Libyan places, slowly cross-fading behind the banner */}
        <div className="absolute inset-0" aria-hidden="true">
          <HeroSlideshow images={PROMO_IMAGES} intervalMs={5000} brightness="brightness-75" />
          <div className="absolute inset-0 z-[2] bg-gradient-to-r from-[#0B1424]/95 via-[#0B1424]/75 to-[#0B1424]/35 rtl:bg-gradient-to-l" />
          <div className="absolute inset-0 z-[2] bg-gradient-to-t from-[#0B1424] via-transparent to-transparent" />
        </div>

        <button
          type="button"
          onClick={close}
          aria-label={isAr ? "إخفاء القسم" : "Hide section"}
          title={isAr ? "إخفاء" : "Hide"}
          className="absolute top-4 end-4 z-20 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md grid place-items-center cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        <div className="relative z-10 px-6 sm:px-10 pt-10 sm:pt-14 pb-8">
          <span className="inline-flex items-center gap-2 text-xs font-black text-[#FFD9BF] bg-white/10 backdrop-blur-md px-3.5 py-1.5 rounded-full">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            {isAr ? "دلّني يروّج للسياحة في ليبيا" : "Delni promotes tourism in Libya"}
          </span>
          <h2 className="mt-4 max-w-3xl text-3xl sm:text-5xl font-black leading-[1.15] tracking-tight">
            {isAr ? (
              <>ليبيا تستحق أن <span className="text-[#F59E5B]">تُعاش</span>، لا أن تُرى فقط</>
            ) : (
              <>Libya is meant to be <span className="text-[#F59E5B]">lived</span>, not just seen</>
            )}
          </h2>
          <p className="mt-4 max-w-xl text-[15px] sm:text-base text-white/80 leading-relaxed">
            {isAr
              ? "معارض ومهرجانات وحفلات مالوف ومتاحف وحدائق في مدن ليبيا. احجز تذكرتك من دلّني، واستفد من خصم خاص لرواد المنصة."
              : "Exhibitions, festivals, Malouf concerts, museums and parks across Libya. Book through Delni and get a discount for Delni users."}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link to="/events" className="press h-12 px-6 rounded-full bg-[#D96B27] hover:bg-[#C45C1C] text-white text-sm font-black inline-flex items-center gap-2 transition-colors">
              <Ticket className="w-4 h-4" aria-hidden="true" />
              {isAr ? "استكشف الفعاليات" : "Explore events"}
            </Link>
            <Link to="/events/request" className="press h-12 px-6 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md text-white text-sm font-black inline-flex items-center gap-2 transition-colors">
              <Megaphone className="w-4 h-4" aria-hidden="true" />
              {isAr ? "اطلب عرضاً لجهتك" : "Submit your event"}
            </Link>
          </div>

          {hasEvents && (
            <dl className="mt-7 flex flex-wrap gap-x-8 gap-y-3 text-white">
              <div>
                <dt className="text-[11px] font-bold text-white/60">{isAr ? "فعاليات معروضة" : "Events listed"}</dt>
                <dd className="text-2xl font-black tabular-nums">{events.length}</dd>
              </div>
              {cities > 0 && (
                <div>
                  <dt className="text-[11px] font-bold text-white/60">{isAr ? "مدن" : "Cities"}</dt>
                  <dd className="text-2xl font-black tabular-nums">{cities}</dd>
                </div>
              )}
              {maxDiscount > 0 && (
                <div>
                  <dt className="text-[11px] font-bold text-white/60">{isAr ? "خصم رواد دلّني" : "Delni discount"}</dt>
                  <dd className="text-2xl font-black tabular-nums text-[#F59E5B]">{isAr ? `حتى ${maxDiscount}%` : `up to ${maxDiscount}%`}</dd>
                </div>
              )}
            </dl>
          )}
        </div>

        {hasEvents ? (
          <div className="relative z-10 pb-8">
            <div className="px-6 sm:px-10 mb-3 flex items-center justify-between gap-3">
              <h3 className="text-base font-black text-white/90">{isAr ? "ماذا يحدث في ليبيا؟" : "What's on in Libya"}</h3>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => step(-1)} aria-label={isAr ? "السابق" : "Previous"} className="hidden md:grid w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 place-items-center cursor-pointer">
                  {isAr ? <ChevronRight className="w-5 h-5" aria-hidden="true" /> : <ChevronLeft className="w-5 h-5" aria-hidden="true" />}
                </button>
                <button type="button" onClick={() => step(1)} aria-label={isAr ? "التالي" : "Next"} className="hidden md:grid w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 place-items-center cursor-pointer">
                  {isAr ? <ChevronLeft className="w-5 h-5" aria-hidden="true" /> : <ChevronRight className="w-5 h-5" aria-hidden="true" />}
                </button>
              </div>
            </div>
            <div ref={rowRef} className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth px-6 sm:px-10 pb-2 no-scrollbar">
              {events.map((e, i) => (
                <div key={e.event_id} data-card className="snap-start shrink-0 w-[82%] sm:w-[300px] animate-fade-up" style={{ animationDelay: `${Math.min(i, 5) * 70}ms` }}>
                  <EventCard event={e} className="h-full" onOpen={() => (window.location.href = `/events?open=${encodeURIComponent(e.event_id)}`)} />
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* No approved events yet: places where Libya's events happen */
          <div className="relative z-10 px-6 sm:px-10 pb-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {VENUES.map((v) => (
              <Link
                key={v.ar}
                to="/events"
                className="group relative h-36 rounded-3xl overflow-hidden ring-1 ring-white/15"
              >
                <img src={v.img} alt={isAr ? v.ar : v.en} loading="lazy" className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                <div className="absolute bottom-3 inset-x-4">
                  <p className="text-[15px] font-black">{isAr ? v.ar : v.en}</p>
                  <p className="text-[12px] text-white/75 inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3" aria-hidden="true" />
                    {isAr ? v.cityAr : v.cityEn}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

const PROMO_IMAGES = [
  "/assets/libya/sabratha-theatre.jpg",
  "/assets/libya/event-martyrs-square-tripoli.jpg",
  "/assets/libya/ghadames-palms.jpg",
  "/assets/libya/leptis-severus-arch.jpg",
  "/assets/libya/ubari-lake-dunes.jpg",
];

const VENUES = [
  { ar: "مسرح صبراتة الأثري", en: "Sabratha Roman Theatre", cityAr: "صبراتة", cityEn: "Sabratha", img: "/assets/libya/sabratha-theatre.jpg" },
  { ar: "ميدان الشهداء", en: "Martyrs' Square", cityAr: "طرابلس", cityEn: "Tripoli", img: "/assets/libya/event-martyrs-square-tripoli.jpg" },
  { ar: "حديقة الحيوان", en: "Tripoli Zoo", cityAr: "طرابلس", cityEn: "Tripoli", img: "/assets/libya/event-tripoli-zoo-gazelles.jpg" },
];
