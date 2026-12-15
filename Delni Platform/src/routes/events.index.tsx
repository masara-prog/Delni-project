import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { BadgePercent, CalendarDays, Megaphone, MapPin, QrCode, Search, SearchX, Sparkles, Ticket, Wallet, X } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { HeroSlideshow } from "@/components/HeroSlideshow";
import { EventCard, eventIsOn } from "@/components/EventsStrip";
import { EventDetailsModal } from "@/components/EventDetailsModal";
import { useLanguage } from "@/lib/i18n";
import { apiGetEvents, EVENT_TYPES, eventDates, eventTypeInfo, libyaToday, type DelniEvent } from "@/lib/events";

export const Route = createFileRoute("/events/")({
  head: () => ({
    meta: [
      { title: "العروض والفعاليات في ليبيا | منصة دلّني" },
      { name: "description", content: "معارض ومهرجانات وحفلات وأماكن للزيارة في ليبيا، مع حجز التذاكر وخصم لرواد دلّني." },
    ],
  }),
  component: EventsPage,
});

// Real places that host events in Libya: Tripoli Zoo, Martyrs' Square, the Red Castle museum, the Sabratha theatre
const HERO_IMAGES = ["/assets/libya/event-tripoli-zoo-gazelles.jpg", "/assets/libya/event-martyrs-square-tripoli.jpg", "/assets/dest-tripoli-castle.jpg", "/assets/libya/sabratha-theatre.jpg", "/assets/libya/event-tripoli-zoo-bears.jpg"];
// Shown as the ticket stack while no event is published yet: real venues that host events in Libya
const VENUES = [
  { img: "/assets/dest-tripoli-castle.jpg", name: "متحف السرايا الحمراء، طرابلس", type: "متحف" },
  { img: "/assets/libya/sabratha-theatre.jpg", name: "مسرح صبراتة الأثري", type: "حفلات ومهرجانات" },
  { img: "/assets/libya/event-tripoli-zoo-bears.jpg", name: "حديقة الحيوان، طرابلس", type: "حديقة" },
];
// One colour per kind of event for the category tiles
const TYPE_TONES: Record<string, string> = {
  معرض: "from-sky-500 to-sky-700",
  مهرجان: "from-orange-500 to-rose-600",
  حفل: "from-fuchsia-500 to-purple-700",
  "عرض أزياء": "from-pink-500 to-rose-700",
  متحف: "from-amber-500 to-amber-700",
  حديقة: "from-emerald-500 to-emerald-700",
  "فعالية ثقافية": "from-indigo-500 to-indigo-700",
  "فعالية رياضية": "from-lime-500 to-green-700",
  أخرى: "from-slate-500 to-slate-700",
};

function EventsPage() {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";
  const [events, setEvents] = useState<DelniEvent[] | null>(null);
  const [type, setType] = useState<string | null>(null);
  const [city, setCity] = useState("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<DelniEvent | null>(null);

  useEffect(() => {
    apiGetEvents().then((list) => setEvents(list ?? []));
    // ?q= from the home page search bar
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setQuery(q);
  }, []);

  // ?open=<id> from the home row
  useEffect(() => {
    if (!events?.length) return;
    const id = new URLSearchParams(window.location.search).get("open");
    const found = id && events.find((e) => e.event_id === id);
    if (found) {
      setSelected(found);
      const url = new URL(window.location.href);
      url.searchParams.delete("open");
      window.history.replaceState(null, "", url.toString());
    }
  }, [events]);

  const all = events ?? [];
  const cities = useMemo(() => [...new Set(all.map((e) => e.city))].sort((a, b) => a.localeCompare(b, "ar")), [all]);
  const types = useMemo(() => EVENT_TYPES.map((t) => ({ ...t, count: all.filter((e) => e.event_type === t.ar).length })).filter((t) => t.count > 0), [all]);
  const shown = useMemo(() => {
    const q = query.trim();
    return all.filter(
      (e) =>
        (!type || e.event_type === type) &&
        (city === "all" || e.city === city) &&
        (!q || [e.title, e.venue_name, e.city, e.organizer_name, e.description].some((v) => v.includes(q))),
    );
  }, [all, type, city, query]);
  const onNow = shown.filter(eventIsOn);
  const soon = shown.filter((e) => !eventIsOn(e)).sort((a, b) => a.start_date.localeCompare(b.start_date));
  // The hero spotlights the next event to happen (a running one first)
  const featured = useMemo(() => [...all].sort((a, b) => Number(eventIsOn(b)) - Number(eventIsOn(a)) || a.start_date.localeCompare(b.start_date)).slice(0, 3), [all]);
  const bestDiscount = all.reduce((m, e) => Math.max(m, e.discount_percentage ?? 0), 0);
  const filtering = !!type || city !== "all" || !!query.trim();
  const daysUntil = (iso: string) => Math.round((Date.parse(iso) - Date.parse(libyaToday())) / 86400000);

  const grid = (list: DelniEvent[]) => (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {list.map((e, i) => (
        <div key={e.event_id} className="animate-fade-up" style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}>
          <EventCard event={e} className="h-full" onOpen={() => setSelected(e)} />
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F4EF]" dir={dir}>
      <Header active="events" />

      {/* Hero: the promise on one side, the next events as a stack of tickets on the other */}
      <section className="relative overflow-hidden bg-[#0B1424] text-white h-[480px] sm:h-[520px]">
        <div className="absolute inset-0 opacity-40">
          <HeroSlideshow images={HERO_IMAGES} alt="" intervalMs={4500} />
        </div>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(0,115,111,0.55),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(217,107,39,0.45),transparent_50%)]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full pt-24 pb-12 grid lg:grid-cols-[1.2fr_0.8fr] gap-8 items-center">
          <div>
            <span className="inline-flex items-center gap-2 text-xs font-black bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-full">
              <Sparkles className="w-4 h-4 text-amber-300" aria-hidden="true" />
              {isAr ? "عروض وفعاليات في ليبيا" : "Offers & events in Libya"}
            </span>
            <h1 className="mt-4 text-4xl sm:text-5xl font-black leading-[1.1] tracking-tight">
              {isAr ? (
                <>
                  عِش ليبيا
                  <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-l from-amber-300 to-[#F59E5B]">فعالية بعد فعالية</span>
                </>
              ) : (
                "Live Libya, one event at a time"
              )}
            </h1>
            <p className="mt-4 text-white/80 max-w-xl text-base leading-relaxed">
              {isAr
                ? "معارض ومهرجانات وحفلات المالوف والمتاحف والحدائق. احجز تذكرتك من هنا، وادفع عند الدخول بخصم لرواد دلّني."
                : "Exhibitions, festivals, Malouf concerts, museums and parks. Book here and pay at the entrance with a Delni discount."}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="#events-list" className="press h-12 px-6 rounded-full bg-[#D96B27] hover:bg-[#C45C1C] font-black text-sm inline-flex items-center gap-2 transition-colors">
                <Ticket className="w-4 h-4" aria-hidden="true" /> {isAr ? "تصفّح الفعاليات" : "Browse events"}
              </a>
              <Link to="/events/request" className="press h-12 px-6 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md font-black text-sm inline-flex items-center gap-2 transition-colors">
                <Megaphone className="w-4 h-4" aria-hidden="true" /> {isAr ? "اطلب عرضاً لجهتك" : "List your event"}
              </Link>
            </div>
            <dl className="mt-6 hidden sm:grid grid-cols-3 gap-3 max-w-md">
              {[
                { v: all.length, l: isAr ? "فعالية" : "events" },
                { v: cities.length, l: isAr ? "مدينة" : "cities" },
                { v: bestDiscount ? `${bestDiscount}%` : "—", l: isAr ? "أكبر خصم" : "top discount" },
              ].map((s) => (
                <div key={s.l} className="rounded-2xl bg-white/10 backdrop-blur-md px-3 py-3 text-center">
                  <dt className="sr-only">{s.l}</dt>
                  <dd className="text-2xl font-black tabular-nums" dir="ltr">{s.v}</dd>
                  <dd className="text-[11px] text-white/70 font-bold">{s.l}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Stack of the next events */}
          <div className="relative h-[300px] hidden lg:block" aria-hidden={featured.length === 0}>
            {(featured.length ? featured : VENUES.map((v, i) => ({ event_id: `p${i}`, cover_image: v.img, title: v.name, event_type: v.type }) as unknown as DelniEvent)).map((e, i) => {
              const real = featured.length > 0;
              const pos = ["z-30 rotate-0 translate-x-0 translate-y-0", "z-20 -rotate-6 -translate-x-12 translate-y-5", "z-10 rotate-6 translate-x-10 translate-y-8"][i];
              return (
                <button
                  key={e.event_id}
                  type="button"
                  disabled={!real}
                  onClick={() => real && setSelected(e)}
                  className={`absolute inset-x-8 top-0 mx-auto w-[240px] rounded-[24px] overflow-hidden bg-white text-start shadow-[0_40px_70px_-30px_rgba(0,0,0,0.8)] transition duration-500 hover:-translate-y-2 ${pos} ${real ? "cursor-pointer" : "cursor-default"}`}
                >
                  <img src={e.cover_image} alt="" className="h-36 w-full object-cover" />
                  {real ? (
                    <div className="p-4 text-[#0F172A]">
                      <div className="text-[11px] font-black text-[#D96B27]">{eventTypeInfo(e.event_type).ar} · {eventIsOn(e) ? "يحدث الآن" : daysUntil(e.start_date) === 1 ? "غداً" : `بعد ${daysUntil(e.start_date)} يوماً`}</div>
                      <div className="font-black leading-snug line-clamp-1 mt-0.5">{e.title}</div>
                      <div className="text-xs text-slate-500 mt-1 inline-flex items-center gap-1"><CalendarDays className="w-3.5 h-3.5" />{eventDates(e, true)}</div>
                      {/* Perforation, like a ticket stub */}
                      <div className="mt-3 border-t-2 border-dashed border-slate-200 pt-2 text-xs font-black text-[#00736F]">{isAr ? "اضغط للتفاصيل والحجز" : "Tap for details"}</div>
                    </div>
                  ) : (
                    <div className="p-4 text-[#0F172A]">
                      <div className="text-[11px] font-black text-[#D96B27]">{e.event_type}</div>
                      <div className="font-black leading-snug line-clamp-1 mt-0.5">{e.title}</div>
                      <div className="mt-3 border-t-2 border-dashed border-slate-200 pt-2 text-xs font-bold text-slate-500">{isAr ? "تُعلن فعالياتها هنا بعد موافقة دلّني" : "Its events are listed here once approved"}</div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Kinds of events */}
      {types.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-10">
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
            <button type="button" aria-pressed={!type} onClick={() => setType(null)}
              className={`shrink-0 w-32 rounded-3xl p-4 text-start transition ${!type ? "bg-[#0B1424] text-white shadow-lg" : "bg-white text-[#0F172A] hover:shadow-md"}`}>
              <Sparkles className="w-6 h-6" aria-hidden="true" />
              <div className="mt-3 font-black text-sm">{isAr ? "كل الفعاليات" : "All"}</div>
              <div className={`text-xs font-bold ${!type ? "text-white/70" : "text-slate-500"}`}>{all.length}</div>
            </button>
            {types.map((t) => {
              const on = type === t.ar;
              return (
                <button key={t.ar} type="button" aria-pressed={on} onClick={() => setType(on ? null : t.ar)}
                  className={`shrink-0 w-32 rounded-3xl p-4 text-start text-white bg-gradient-to-br ${TYPE_TONES[t.ar] ?? TYPE_TONES["أخرى"]} transition ${on ? "ring-4 ring-white shadow-xl scale-[1.03]" : "opacity-90 hover:opacity-100 hover:shadow-md"}`}>
                  <t.icon className="w-6 h-6" aria-hidden="true" />
                  <div className="mt-3 font-black text-sm">{isAr ? t.ar : t.en}</div>
                  <div className="text-xs font-bold text-white/80">{t.count}</div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <main id="events-list" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12 scroll-mt-24">
        {/* Search */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <label className="flex-1 bg-white focus-within:ring-2 focus-within:ring-[#00736F]/30 h-14 px-4 rounded-2xl flex items-center gap-2.5 shadow-sm">
            <Search className="w-5 h-5 text-[#00736F] shrink-0" aria-hidden="true" />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label={isAr ? "ابحث عن فعالية" : "Search events"}
              placeholder={isAr ? "ابحث باسم الفعالية أو المكان أو الجهة…" : "Search by name, venue or organiser…"} className="flex-1 min-w-0 h-full text-sm font-bold outline-none bg-transparent" />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label={isAr ? "مسح البحث" : "Clear search"} className="w-8 h-8 grid place-items-center rounded-full text-slate-500 hover:bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </label>
          <label className="sm:w-60 bg-white h-14 px-4 rounded-2xl flex items-center gap-2.5 shadow-sm">
            <MapPin className="w-5 h-5 text-[#00736F] shrink-0" aria-hidden="true" />
            <select value={city} onChange={(e) => setCity(e.target.value)} aria-label={isAr ? "المدينة" : "City"} className="flex-1 h-full text-sm font-bold outline-none bg-transparent cursor-pointer">
              <option value="all">{isAr ? "كل المدن" : "All cities"}</option>
              {cities.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
        </div>

        {events === null ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5" aria-busy="true">
            {[0, 1, 2].map((i) => <div key={i} className="h-96 bg-white rounded-[28px] animate-pulse" />)}
          </div>
        ) : shown.length === 0 ? (
          <div className="text-center py-16 px-4 bg-white rounded-[28px]">
            <SearchX className="w-12 h-12 mx-auto mb-3 text-slate-300" strokeWidth={1.75} aria-hidden="true" />
            <h2 className="font-black text-slate-800 text-lg">{all.length === 0 ? (isAr ? "لا توجد فعاليات معلنة الآن" : "No events right now") : isAr ? "لا توجد فعاليات تطابق البحث" : "No events match"}</h2>
            <p className="text-sm text-slate-600 mt-1">{isAr ? "تُضاف الفعاليات بعد موافقة إدارة دلّني. عُد قريباً." : "Events appear once Delni approves them."}</p>
            {filtering && (
              <button type="button" onClick={() => { setType(null); setCity("all"); setQuery(""); }} className="mt-4 h-10 px-5 rounded-full bg-[#00736F] text-white text-sm font-black cursor-pointer">
                {isAr ? "عرض كل الفعاليات" : "Show all"}
              </button>
            )}
          </div>
        ) : (
          <>
            {onNow.length > 0 && (
              <section className="space-y-5">
                <div className="flex items-end justify-between">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-700"><span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />{isAr ? "مفتوح اليوم" : "Open today"}</span>
                    <h2 className="text-2xl sm:text-3xl font-black text-[#0F172A] mt-1">{isAr ? "يحدث الآن" : "Happening now"}</h2>
                  </div>
                </div>
                {grid(onNow)}
              </section>
            )}
            {soon.length > 0 && (
              <section className="space-y-5">
                <div>
                  <span className="text-xs font-black text-[#D96B27]">{isAr ? "احجز مبكراً" : "Book early"}</span>
                  <h2 className="text-2xl sm:text-3xl font-black text-[#0F172A] mt-1">{isAr ? "قريباً" : "Coming up"}</h2>
                </div>
                {grid(soon)}
              </section>
            )}
          </>
        )}

        {/* Why book through Delni */}
        <section className="grid sm:grid-cols-3 gap-4">
          {[
            { icon: BadgePercent, t: isAr ? "خصم لرواد دلّني" : "Delni discount", d: isAr ? "كل فعالية منشورة تقدّم خصماً يُطبَّق تلقائياً على تذكرتك." : "Every listed event gives a discount, applied to your ticket." },
            { icon: Wallet, t: isAr ? "احجز الآن، ادفع عند الدخول" : "Pay at the entrance", d: isAr ? "لا دفع إلكتروني: تحجز مقعدك وتدفع نقداً عند البوابة." : "No online payment: reserve and pay cash at the gate." },
            { icon: QrCode, t: isAr ? "تذكرة إلكترونية برمز" : "E-ticket with a code", d: isAr ? "اعرض رمز التذكرة من هاتفك، ويؤكد الموظف دخولك فوراً." : "Show the code on your phone and staff confirm your entry." },
          ].map((b) => (
            <div key={b.t} className="rounded-[28px] bg-white p-6">
              <span className="w-12 h-12 rounded-2xl bg-[#00736F]/10 text-[#00736F] grid place-items-center"><b.icon className="w-6 h-6" aria-hidden="true" /></span>
              <h3 className="mt-4 font-black text-[#0F172A]">{b.t}</h3>
              <p className="mt-1 text-sm text-slate-600 leading-relaxed">{b.d}</p>
            </div>
          ))}
        </section>

        {/* For organisers */}
        <section className="relative overflow-hidden rounded-[32px] bg-[#0B1424] text-white grid md:grid-cols-[1fr_0.8fr]">
          <div className="p-7 sm:p-10">
            <span className="text-xs font-black text-amber-300">{isAr ? "للجهات المنظِّمة" : "For organisers"}</span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-black leading-tight">{isAr ? "لديك معرض أو مهرجان أو حفل؟ اعرضه لزوار دلّني" : "Show your event to Delni's visitors"}</h2>
            <ol className="mt-6 space-y-3">
              {(isAr ? ["املأ نموذج الطلب في دقائق", "تراجعه إدارة دلّني وتتصل بك", "يُنشر للسياح وتبيع تذاكرك عبر المنصة"] : ["Fill in the form", "Delni reviews and calls you", "It goes live and sells tickets"]).map((s, i) => (
                <li key={s} className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[#D96B27] grid place-items-center text-sm font-black shrink-0">{i + 1}</span>
                  <span className="font-bold text-white/90">{s}</span>
                </li>
              ))}
            </ol>
            <p className="mt-5 text-sm text-white/60">{isAr ? "لا رسوم: المقابل الوحيد خصم تقدّمه لرواد دلّني." : "No fees: only a discount for Delni users."}</p>
            <Link to="/events/request" className="press mt-6 h-12 px-6 rounded-full bg-[#D96B27] hover:bg-[#C45C1C] font-black text-sm inline-flex items-center gap-2 transition-colors">
              <Megaphone className="w-4 h-4" aria-hidden="true" /> {isAr ? "اطلب عرضاً لجهتك" : "List your event"}
            </Link>
          </div>
          <div className="relative min-h-[220px]">
            <img src="/assets/dest-sabratha-theater.jpg" alt="" className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-l from-transparent to-[#0B1424] md:to-[#0B1424]/90" />
          </div>
        </section>
      </main>

      <EventDetailsModal event={selected} onClose={() => setSelected(null)} />
      <Footer />
    </div>
  );
}
