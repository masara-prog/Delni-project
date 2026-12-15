import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { BadgePercent, CalendarDays, Megaphone, MapPin, QrCode, Search, SearchX, Sparkles, Wallet, X } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { HeroSlideshow } from "@/components/HeroSlideshow";
import { EventCard, eventIsOn } from "@/components/EventsStrip";
import { EventDetailsModal } from "@/components/EventDetailsModal";
import { useLanguage } from "@/lib/i18n";
import { apiGetEvents, EVENT_TYPES, libyaToday, type DelniEvent } from "@/lib/events";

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
function EventsPage() {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";
  const [events, setEvents] = useState<DelniEvent[] | null>(null);
  const [type, setType] = useState<string | null>(null);
  const [city, setCity] = useState("all");
  const [query, setQuery] = useState("");
  const [when, setWhen] = useState<"all" | "now" | "week" | "month">("all");
  const [selected, setSelected] = useState<DelniEvent | null>(null);

  useEffect(() => {
    apiGetEvents().then((list) => setEvents(list ?? []));
    // ?q= from the home page search bar
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q");
    if (q) setQuery(q);
    // ?type= from the home page section «ليبيا بعيون ليبية»
    const t = params.get("type");
    if (t && EVENT_TYPES.some((x) => x.ar === t)) setType(t);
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
  const types = useMemo(() => EVENT_TYPES.map((t) => ({ ...t, count: all.filter((e) => e.event_type === t.ar).length })).filter((t) => t.count > 0 || t.ar === type), [all, type]);
  // Date filter: running today, or starting within the next 7 / 30 days (or already running)
  const inWhen = (e: DelniEvent) => {
    if (when === "all") return true;
    if (when === "now") return eventIsOn(e);
    const today = libyaToday();
    const limit = new Date(Date.parse(today) + (when === "week" ? 7 : 30) * 86400000).toISOString().slice(0, 10);
    return e.end_date >= today && e.start_date <= limit;
  };
  const shown = useMemo(() => {
    const q = query.trim();
    return all.filter(
      (e) =>
        (!type || e.event_type === type) &&
        (city === "all" || e.city === city) &&
        (!q || [e.title, e.venue_name, e.city, e.organizer_name, e.description].some((v) => (v || "").includes(q))) &&
        inWhen(e),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, type, city, query, when]);
  const onNow = shown.filter(eventIsOn);
  const soon = shown.filter((e) => !eventIsOn(e)).sort((a, b) => a.start_date.localeCompare(b.start_date));
  const filtering = !!type || city !== "all" || !!query.trim() || when !== "all";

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

      {/* Hero: same size and layout as the hotels, restaurants and malls pages */}
      <div className="relative h-[420px] sm:h-[480px] overflow-hidden bg-[#0B1424]">
        <HeroSlideshow images={HERO_IMAGES} alt={isAr ? "الفعاليات في ليبيا" : "Events in Libya"} brightness="brightness-90" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/10 z-10" />
        <div className="relative z-20 h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-end pb-16 sm:pb-20 text-white">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight leading-[1.05] drop-shadow-[0_2px_12px_rgba(0,0,0,0.35)]">
            {isAr ? "فعاليات ليبيا" : "Events in Libya"}
          </h1>
          <p className="mt-4 text-white/95 max-w-2xl text-base sm:text-lg leading-relaxed">
            {isAr
              ? "معارض ومهرجانات وحفلات المالوف والمتاحف والحدائق في المدن الليبية. احجز تذكرتك من هنا وادفع عند الدخول، بخصم لرواد دلّني."
              : "Exhibitions, festivals, Malouf concerts, museums and parks across Libya. Book here and pay at the entrance, with a Delni discount."}
          </p>
        </div>
      </div>

      {/* Filter panel: search, city and date on top; kinds of events below (same pattern as the restaurants page) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 sm:-mt-8 relative z-20 mb-2">
        <div className="bg-white rounded-3xl p-3 sm:p-4 shadow-[0_18px_40px_-24px_rgba(11,20,36,0.45)] text-[#0F172A] space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
            <label className="sm:col-span-2 lg:col-span-6 bg-[#F4F6F8] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#00736F]/30 transition p-3 rounded-2xl flex items-center gap-2.5 cursor-text">
              <span className="w-10 h-10 shrink-0 rounded-xl bg-[#00736F]/10 text-[#00736F] grid place-items-center"><Search className="w-5 h-5" aria-hidden="true" /></span>
              <span className="flex-1 min-w-0">
                <span className="text-xs font-bold text-slate-600 block mb-0.5">{isAr ? "ابحث عن فعالية" : "Search events"}</span>
                <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
                  placeholder={isAr ? "اسم الفعالية أو المكان أو الجهة..." : "Name, venue or organiser..."}
                  className="w-full h-7 text-sm font-bold text-[#0F172A] outline-none bg-transparent" />
              </span>
              {query && (
                <button type="button" onClick={() => setQuery("")} aria-label={isAr ? "مسح البحث" : "Clear search"} className="w-8 h-8 shrink-0 grid place-items-center rounded-full text-slate-500 hover:bg-slate-200 cursor-pointer">
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </label>
            <label className="lg:col-span-3 bg-[#F4F6F8] p-3 rounded-2xl flex items-center gap-2.5 cursor-pointer">
              <span className="w-10 h-10 shrink-0 rounded-xl bg-[#00736F]/10 text-[#00736F] grid place-items-center"><MapPin className="w-5 h-5" aria-hidden="true" /></span>
              <span className="flex-1 min-w-0">
                <span className="text-xs font-bold text-slate-600 block mb-0.5">{isAr ? "المدينة" : "City"}</span>
                <select value={city} onChange={(e) => setCity(e.target.value)} className="w-full h-7 text-sm font-bold text-[#0F172A] outline-none bg-transparent cursor-pointer">
                  <option value="all">{isAr ? "كل المدن" : "All cities"}</option>
                  {cities.map((c) => <option key={c} value={c}>{c} ({all.filter((e) => e.city === c).length})</option>)}
                </select>
              </span>
            </label>
            <label className="lg:col-span-3 bg-[#F4F6F8] p-3 rounded-2xl flex items-center gap-2.5 cursor-pointer">
              <span className="w-10 h-10 shrink-0 rounded-xl bg-[#D96B27]/10 text-[#D96B27] grid place-items-center"><CalendarDays className="w-5 h-5" aria-hidden="true" /></span>
              <span className="flex-1 min-w-0">
                <span className="text-xs font-bold text-slate-600 block mb-0.5">{isAr ? "الموعد" : "When"}</span>
                <select value={when} onChange={(e) => setWhen(e.target.value as typeof when)} className="w-full h-7 text-sm font-bold text-[#0F172A] outline-none bg-transparent cursor-pointer">
                  <option value="all">{isAr ? "كل المواعيد" : "Any time"}</option>
                  <option value="now">{isAr ? "يحدث الآن" : "Happening now"}</option>
                  <option value="week">{isAr ? "خلال 7 أيام" : "Next 7 days"}</option>
                  <option value="month">{isAr ? "خلال 30 يوماً" : "Next 30 days"}</option>
                </select>
              </span>
            </label>
          </div>

          {/* Kinds of events */}
          <div className="flex flex-wrap items-center gap-2">
            {[{ ar: "", en: "All", count: all.length, icon: Sparkles }, ...types].map((t) => {
              const on = (type || "") === t.ar;
              return (
                <button key={t.ar || "all"} type="button" aria-pressed={on} onClick={() => setType(t.ar || null)}
                  className={`h-9 px-3.5 rounded-full text-[13px] font-black inline-flex items-center gap-1.5 border transition cursor-pointer ${on ? "bg-[#00736F] text-white border-[#00736F]" : "bg-white text-slate-700 border-slate-200 hover:border-[#00736F]/40"}`}>
                  <t.icon className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.ar ? (isAr ? t.ar : t.en) : isAr ? "الكل" : "All"}
                  <span className={`text-[11px] tabular-nums px-1.5 rounded-full ${on ? "bg-white/20" : "bg-slate-100 text-slate-500"}`}>{t.count}</span>
                </button>
              );
            })}
            {filtering && (
              <button type="button" onClick={() => { setType(null); setCity("all"); setQuery(""); setWhen("all"); }} className="ms-auto h-9 px-3.5 rounded-full text-[13px] font-black text-[#D96B27] hover:bg-[#FFF4EC] cursor-pointer">
                {isAr ? "مسح الفلاتر" : "Clear filters"}
              </button>
            )}
          </div>
        </div>
      </div>

      <main id="events-list" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12 scroll-mt-24">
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
              <button type="button" onClick={() => { setType(null); setCity("all"); setQuery(""); setWhen("all"); }} className="mt-4 h-10 px-5 rounded-full bg-[#00736F] text-white text-sm font-black cursor-pointer">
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
