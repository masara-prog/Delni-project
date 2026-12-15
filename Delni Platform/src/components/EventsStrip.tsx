import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BadgePercent, CalendarDays, ChevronLeft, ChevronRight, MapPin, Megaphone, X } from "lucide-react";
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
    if (!events || events.length < 2) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => !paused.current && !document.hidden && step(1), 4500);
    return () => clearInterval(timer);
  }, [events, step]);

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
            <p className="text-sm text-white/75 mt-0.5">{isAr ? "اعرضه لزوار دلّني وبِع تذاكره عبر المنصة، مقابل خصم بسيط لرواد دلّني. الطلب متاح للجميع، بحساب أو بدون حساب." : "Show it to Delni visitors and sell tickets, in return for a small discount for Delni users. Anyone can apply, with or without an account."}</p>
          </div>
          <Link to="/events/request" className="press h-11 px-5 rounded-full bg-[#D96B27] hover:bg-[#C45C1C] text-white text-sm font-black inline-flex items-center transition-colors">
            {isAr ? "اطلب عرضاً ترويجياً" : "Request a promotion"}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14"
      dir={dir}
      aria-label={isAr ? "ليبيا بعيون ليبية" : "Libya through Libyan eyes"}
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
      onFocus={() => (paused.current = true)}
      onBlur={() => (paused.current = false)}
      onTouchStart={() => (paused.current = true)}
    >
      <div className="flex items-end justify-between gap-4 mb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#B4541A] bg-[#FFF4EC] px-3 py-1 rounded-full">
            <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
            {isAr ? "عروض وفعاليات" : "Offers & events"}
          </span>
          <h2 className="mt-2 text-2xl sm:text-3xl font-black text-[#0F172A] tracking-tight">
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
          <button type="button" onClick={() => step(-1)} aria-label={isAr ? "السابق" : "Previous"} className="hidden md:grid w-10 h-10 rounded-full bg-white hover:bg-slate-100 place-items-center cursor-pointer">
            {isAr ? <ChevronRight className="w-5 h-5" aria-hidden="true" /> : <ChevronLeft className="w-5 h-5" aria-hidden="true" />}
          </button>
          <button type="button" onClick={() => step(1)} aria-label={isAr ? "التالي" : "Next"} className="hidden md:grid w-10 h-10 rounded-full bg-white hover:bg-slate-100 place-items-center cursor-pointer">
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
        <Link
          to="/events/request"
          data-card
          className="snap-start shrink-0 w-[82%] sm:w-[260px] rounded-3xl border-2 border-dashed border-slate-300 hover:border-[#D96B27] bg-white/60 p-6 flex flex-col justify-center gap-3 text-center transition-colors"
        >
          <span className="mx-auto w-12 h-12 rounded-2xl bg-[#FFF4EC] text-[#D96B27] grid place-items-center"><Megaphone className="w-6 h-6" aria-hidden="true" /></span>
          <span className="text-base font-black text-[#0F172A]">{isAr ? "لديك فعالية؟" : "Have an event?"}</span>
          <span className="text-[13px] text-slate-600">{isAr ? "اطلب عرضها في دلّني وبِع تذاكرها عبر المنصة. متاح للجميع، بحساب أو بدون حساب." : "Ask to list it on Delni and sell its tickets. Open to everyone, with or without an account."}</span>
          <span className="text-[13px] font-black text-[#D96B27]">{isAr ? "اطلب عرضاً ترويجياً" : "Request a promotion"}</span>
        </Link>
      </div>
    </section>
  );
}
