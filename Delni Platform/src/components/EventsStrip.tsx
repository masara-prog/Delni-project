import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BadgePercent, CalendarDays, ChevronLeft, ChevronRight, Hourglass, MapPin, Megaphone, Plus, Sparkles, X } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { AdRequestButton } from "@/components/AdRequestGate";
import { apiGetEvents, eventDates, eventTypeInfo, libyaToday, money, type DelniEvent } from "@/lib/events";

const MONTHS_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const MONTHS_EN = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

/** Whether the event is running today (Libya time). */
export function eventIsOn(e: Pick<DelniEvent, "start_date" | "end_date">): boolean {
  const today = libyaToday();
  return e.start_date <= today && today <= e.end_date;
}

const reducedMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Days from today (Libya time) to the event's first day; 0 or less means it has started. */
function daysUntil(start: string): number {
  const a = Date.parse(`${libyaToday()}T00:00:00Z`);
  const b = Date.parse(`${start}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

/** «غداً» / «بعد يومين» / «بعد 5 أيام» / «بعد 12 يوماً» */
function startsIn(days: number, isAr: boolean): string {
  if (!isAr) return days === 1 ? "Tomorrow" : `In ${days} days`;
  if (days === 1) return "غداً";
  if (days === 2) return "بعد يومين";
  if (days <= 10) return `بعد ${days} أيام`;
  return `بعد ${days} يوماً`;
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
  const days = on ? 0 : daysUntil(event.start_date);
  const photos = [event.cover_image, event.image_2, event.image_3, event.image_4].filter((x): x is string => !!x);
  const [shot, setShot] = useState(0);
  useEffect(() => {
    if (photos.length < 2 || reducedMotion()) return;
    // Each card keeps its own rhythm so the row never changes all at once
    const offset = [...event.event_id].reduce((n, c) => n + c.charCodeAt(0), 0) % 5;
    const timer = setInterval(() => !document.hidden && setShot((i) => (i + 1) % photos.length), 3600 + offset * 350);
    return () => clearInterval(timer);
  }, [photos.length, event.event_id]);
  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen())}
      className={`group bg-white rounded-[28px] overflow-hidden cursor-pointer flex flex-col outline-none focus-visible:ring-4 focus-visible:ring-[#00736F]/30 ring-1 ring-slate-200/70 hover:ring-[#00736F]/30 shadow-[0_1px_0_rgba(15,23,42,0.04)] hover:shadow-[0_28px_50px_-30px_rgba(11,20,36,0.6)] hover:-translate-y-1 transition duration-300 ${className}`}
    >
      <div className="relative h-48 overflow-hidden bg-slate-900">
        {photos.map((src, i) => i > shot + 1 && i !== photos.length - 1 ? null : (
          <img
            key={src + i}
            src={src}
            alt={i === 0 ? event.title : ""}
            loading="lazy"
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${i === shot ? "opacity-100 ev-kenburns" : "opacity-0"}`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/20" />
        {/* Calendar block */}
        <div className="absolute top-3 start-3 w-14 rounded-2xl bg-white text-center shadow-lg overflow-hidden">
          <div className="bg-[#D96B27] text-white text-[10px] font-black py-0.5">{isAr ? MONTHS_AR[(m || 1) - 1] : MONTHS_EN[(m || 1) - 1]}</div>
          <div className="text-2xl font-black text-[#0F172A] leading-8 tabular-nums">{d}</div>
        </div>
        {(event.discount_percentage ?? 0) > 0 && (
          <span className="ev-badge absolute top-3 end-3 inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-1 rounded-full bg-[#D96B27] text-white shadow">
            <BadgePercent className="w-3.5 h-3.5" aria-hidden="true" />
            {isAr ? `خصم ${event.discount_percentage}%` : `${event.discount_percentage}% off`}
          </span>
        )}
        <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-black px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-md text-white">
            <type.icon className="w-3.5 h-3.5" aria-hidden="true" />
            {isAr ? type.ar : type.en}
          </span>
          {on ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black px-2.5 py-1 rounded-full bg-emerald-500 text-white">
              <span className="relative flex w-2 h-2">
                <span className="absolute inset-0 rounded-full bg-white/80 animate-ping" />
                <span className="relative w-2 h-2 rounded-full bg-white" />
              </span>
              {isAr ? "يحدث الآن" : "On now"}
            </span>
          ) : days > 0 ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-1 rounded-full bg-amber-400 text-[#0F172A]">
              <Hourglass className="w-3.5 h-3.5" aria-hidden="true" />
              {startsIn(days, isAr)}
            </span>
          ) : null}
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
              <span className="text-slate-500 font-bold">{isAr ? "الدخول مجاني، بدون تذاكر" : "Free entry, no tickets"}</span>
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

/** Kinds of events to explore, shown to fill the row while few events are published. */
const DISCOVER = [
  { type: "مهرجان", ar: "مهرجانات تراثية", en: "Heritage festivals", img: "/assets/libya/ghadames-palms.jpg" },
  { type: "حفل", ar: "حفلات وأمسيات", en: "Concerts and evenings", img: "/assets/libya/sabratha-theatre.jpg" },
  { type: "معرض", ar: "معارض المدينة", en: "City exhibitions", img: "/assets/libya/event-martyrs-square-tripoli.jpg" },
  { type: "حديقة", ar: "حدائق ونزهات", en: "Parks and outings", img: "/assets/libya/event-tripoli-zoo-gazelles.jpg" },
];

/**
 * Home page row «ليبيا بعيون ليبية»: approved events on the home page, sliding one card at a time.
 * It pauses while the pointer or focus is on it, and does not move when the system asks for reduced motion.
 * The close button hides it for this page view only; it is back on the next visit.
 */
export function EventsStrip() {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";
  const [events, setEvents] = useState<DelniEvent[] | null>(null);
  const [hidden, setHidden] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const [isPaused, setIsPaused] = useState(false);
  const [active, setActive] = useState(0);
  const [count, setCount] = useState(0);
  const pause = (v: boolean) => {
    paused.current = v;
    setIsPaused(v);
  };

  useEffect(() => {
    try {
      sessionStorage.removeItem("dalni_events_strip_hidden"); // an older version kept it hidden for the whole visit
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
    const row = rowRef.current;
    if (!row || !events) return;
    const cards = () => Array.from(row.querySelectorAll<HTMLElement>("[data-card]"));
    // Dots and autoplay only when the row is wider than the screen
    const measure = () => setCount(row.scrollWidth - row.clientWidth > 8 ? cards().length : 0);
    measure();
    window.addEventListener("resize", measure);
    const onScroll = () => {
      const width = (cards()[0]?.offsetWidth ?? 320) + 16;
      setActive(Math.min(cards().length - 1, Math.round(Math.abs(row.scrollLeft) / width)));
    };
    row.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      row.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
    };
  }, [events]);

  const goTo = (i: number) => {
    const row = rowRef.current;
    const card = row?.querySelectorAll<HTMLElement>("[data-card]")[i];
    if (!row || !card) return;
    const width = (row.querySelector<HTMLElement>("[data-card]")?.offsetWidth ?? 320) + 16;
    row.scrollTo({ left: i * width * (dir === "rtl" ? -1 : 1), behavior: "smooth" });
  };

  useEffect(() => {
    if (!events || count < 2) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => !paused.current && !document.hidden && step(1), 4500);
    return () => clearInterval(timer);
  }, [events, count, step]);

  if (hidden || events === null) return null;
  const close = () => setHidden(true);

  // No approved events yet: only a slim invitation for organisers
  if (events.length === 0) {
    return (
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" dir={dir}>
        <div className="rounded-3xl bg-[#0B1424] text-white p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <span className="w-12 h-12 shrink-0 rounded-2xl bg-white/10 grid place-items-center"><Megaphone className="w-6 h-6" aria-hidden="true" /></span>
          <div className="flex-1">
            <h2 className="text-lg font-black">{isAr ? "لديك معرض أو مهرجان أو حفل؟" : "Organising an exhibition, festival or concert?"}</h2>
            <p className="text-sm text-white/75 mt-0.5">{isAr ? "اعرضه لزوار دلّني وبِع تذاكره عبر المنصة، مقابل خصم بسيط لرواد دلّني. أضفه من حساب شريك إعلاني." : "Show it to Delni visitors and sell tickets, for a small discount for Delni users. Add it from an advertiser account."}</p>
          </div>
          <AdRequestButton className="press h-11 px-5 rounded-full bg-[#D96B27] hover:bg-[#C45C1C] text-white text-sm font-black inline-flex items-center transition-colors">
            {isAr ? "اطلب عرضاً ترويجياً" : "Request a promotion"}
          </AdRequestButton>
        </div>
      </section>
    );
  }

  return (
    <section
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14"
      dir={dir}
      aria-label={isAr ? "ليبيا بعيون ليبية" : "Libya through Libyan eyes"}
      onMouseEnter={() => pause(true)}
      onMouseLeave={() => pause(false)}
      onFocus={() => pause(true)}
      onBlur={() => pause(false)}
      onTouchStart={() => pause(true)}
    >
      <div className="flex items-end justify-between gap-4 mb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#B4541A] bg-[#FFF4EC] px-3 py-1 rounded-full">
            <span className="relative flex w-2 h-2">
              <span className="absolute inset-0 rounded-full bg-[#D96B27]/70 animate-ping" />
              <span className="relative w-2 h-2 rounded-full bg-[#D96B27]" />
            </span>
            {isAr ? "عروض وفعاليات" : "Offers & events"}
          </span>
          <h2 className="mt-2 text-xl sm:text-2xl font-black text-[#0F172A] tracking-tight">
            {isAr ? "ليبيا بعيون ليبية" : "Libya through Libyan eyes"}
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            {isAr ? "معارض ومهرجانات وحفلات وعروض أزياء وأماكن للزيارة، مع خصم لرواد دلّني." : "Exhibitions, festivals, concerts, fashion shows and places to visit, with a Delni discount."}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link to="/events" className="hidden sm:inline-flex h-10 px-4 rounded-full bg-white hover:bg-slate-100 text-[13px] font-black text-[#00736F] items-center transition-colors">
            {isAr ? "عرض الكل" : "See all"}
          </Link>
          <button type="button" onClick={() => step(-1)} aria-label={isAr ? "السابق" : "Previous"} className={`${count ? "hidden md:grid" : "hidden"} w-10 h-10 rounded-full bg-white hover:bg-slate-100 place-items-center cursor-pointer`}>
            {isAr ? <ChevronRight className="w-5 h-5" aria-hidden="true" /> : <ChevronLeft className="w-5 h-5" aria-hidden="true" />}
          </button>
          <button type="button" onClick={() => step(1)} aria-label={isAr ? "التالي" : "Next"} className={`${count ? "hidden md:grid" : "hidden"} w-10 h-10 rounded-full bg-white hover:bg-slate-100 place-items-center cursor-pointer`}>
            {isAr ? <ChevronLeft className="w-5 h-5" aria-hidden="true" /> : <ChevronRight className="w-5 h-5" aria-hidden="true" />}
          </button>
          <button type="button" onClick={close} aria-label={isAr ? "إخفاء العروض" : "Hide offers"} title={isAr ? "إخفاء العروض" : "Hide"} className="w-10 h-10 rounded-full bg-white hover:bg-rose-50 hover:text-rose-600 text-slate-500 grid place-items-center cursor-pointer transition-colors">
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div ref={rowRef} className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 no-scrollbar">
        {events.map((e, i) => (
          <div key={e.event_id} data-card className="snap-start shrink-0 w-[82%] sm:w-[320px] animate-fade-up" style={{ animationDelay: `${Math.min(i, 5) * 70}ms` }}>
            <EventCard event={e} className="h-full" onOpen={() => (window.location.href = `/events?open=${encodeURIComponent(e.event_id)}`)} />
          </div>
        ))}
        {events.length < 3 &&
          DISCOVER.slice(0, 4 - events.length).map((k, i) => (
            <a
              key={k.type}
              href={`/events?type=${encodeURIComponent(k.type)}`}
              data-card
              className="group snap-start shrink-0 w-[70%] sm:w-[230px] lg:w-auto lg:flex-1 lg:min-w-[180px] relative rounded-[28px] overflow-hidden bg-slate-900 min-h-[340px] animate-fade-up outline-none focus-visible:ring-4 focus-visible:ring-[#00736F]/30 hover:-translate-y-1 transition duration-300"
              style={{ animationDelay: `${(events.length + i) * 70}ms` }}
            >
              <img src={k.img} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-[1200ms]" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <span className="absolute top-3 start-3 inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-md text-white">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                {isAr ? "اكتشف" : "Discover"}
              </span>
              <div className="absolute bottom-0 inset-x-0 p-4 text-white">
                <h3 className="text-lg font-black leading-snug">{isAr ? k.ar : k.en}</h3>
                <span className="mt-2 inline-flex items-center gap-1 text-[13px] font-black text-white/85 group-hover:text-white group-hover:gap-2 transition-all">
                  {isAr ? "تصفّح الفعاليات" : "Browse events"}
                  <ChevronLeft className={`w-4 h-4 ${isAr ? "" : "rotate-180"}`} aria-hidden="true" />
                </span>
              </div>
            </a>
          ))}
        <AdRequestButton
          card
          className="ev-cta group snap-start shrink-0 w-[82%] sm:w-[260px] rounded-[28px] border-2 border-dashed border-[#D96B27]/40 hover:border-[#D96B27] bg-white/70 p-6 flex flex-col justify-center gap-3 text-center transition-colors"
        >
          <span className="ev-float relative mx-auto w-14 h-14 rounded-2xl bg-[#FFF4EC] text-[#D96B27] grid place-items-center">
            <Megaphone className="w-7 h-7" aria-hidden="true" />
            <span className="absolute -top-1.5 -end-1.5 w-6 h-6 rounded-full bg-[#D96B27] text-white grid place-items-center shadow">
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </span>
          <span className="text-base font-black text-[#0F172A]">{isAr ? "لديك فعالية؟" : "Have an event?"}</span>
          <span className="text-[13px] text-slate-600">{isAr ? "أنشئ حساب شريك إعلاني وأضف إعلانك من لوحتك، وبِع تذاكرها عبر المنصة." : "Create an advertiser account, add your ad from your dashboard and sell tickets."}</span>
          <span className="mx-auto mt-1 h-10 px-4 rounded-full bg-[#D96B27] group-hover:bg-[#C45C1C] text-white text-[13px] font-black inline-flex items-center gap-1 transition-colors">
            {isAr ? "اطلب عرضاً ترويجياً" : "Request a promotion"}
            <ChevronLeft className={`w-4 h-4 transition-transform ${isAr ? "group-hover:-translate-x-0.5" : "rotate-180 group-hover:translate-x-0.5"}`} aria-hidden="true" />
          </span>
        </AdRequestButton>
      </div>

      {count > 1 && (
        <div className="mt-4 flex items-center justify-center gap-1.5" role="tablist" aria-label={isAr ? "التنقل بين البطاقات" : "Cards"}>
          {Array.from({ length: count }, (_, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={isAr ? `البطاقة ${i + 1}` : `Card ${i + 1}`}
              onClick={() => goTo(i)}
              className={`relative h-2 rounded-full overflow-hidden cursor-pointer transition-all duration-300 ${i === active ? "w-8 bg-slate-200" : "w-2 bg-slate-300 hover:bg-slate-400"}`}
            >
              {i === active && !reducedMotion() && (
                <span key={active} className="ev-progress absolute inset-y-0 start-0 bg-[#D96B27] rounded-full" style={{ animationPlayState: isPaused ? "paused" : "running" }} />
              )}
              {i === active && reducedMotion() && <span className="absolute inset-0 bg-[#D96B27] rounded-full" />}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
