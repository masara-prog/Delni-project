import { FilterBar } from "@/components/FilterBar";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BadgePercent,
  CalendarDays,
  Clock3,
  MapPin,
  Megaphone,
  QrCode,
  SearchX,
  Sparkles,
  Ticket,
  Wallet,
} from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { HeroSlideshow } from "@/components/HeroSlideshow";
import { eventIsOn } from "@/components/EventsStrip";
import { AdRequestButton } from "@/components/AdRequestGate";
import { EventDetailsModal } from "@/components/EventDetailsModal";
import { useLanguage } from "@/lib/i18n";
import {
  apiGetEvents,
  EVENT_TYPES,
  eventDates,
  eventPhotos,
  eventTime,
  eventTypeInfo,
  libyaToday,
  money,
  type DelniEvent,
} from "@/lib/events";

export const Route = createFileRoute("/events/")({
  head: () => ({
    meta: [
      { title: "العروض والفعاليات في ليبيا | منصة دلّني" },
      {
        name: "description",
        content: "معارض ومهرجانات وحفلات وأماكن للزيارة في ليبيا، مع حجز التذاكر وخصم لرواد دلّني.",
      },
    ],
  }),
  component: EventsPage,
});

// Real places that host events in Libya: Tripoli Zoo, Martyrs' Square, the Red Castle museum, the Sabratha theatre
const HERO_IMAGES = [
  "/assets/libya/event-tripoli-zoo-gazelles.jpg",
  "/assets/libya/event-martyrs-square-tripoli.jpg",
  "/assets/dest-tripoli-castle.jpg",
  "/assets/libya/sabratha-theatre.jpg",
  "/assets/libya/event-tripoli-zoo-bears.jpg",
];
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
  const cities = useMemo(
    () => [...new Set(all.map((e) => e.city))].sort((a, b) => a.localeCompare(b, "ar")),
    [all],
  );
  const types = useMemo(
    () =>
      EVENT_TYPES.map((t) => ({
        ...t,
        count: all.filter((e) => e.event_type === t.ar).length,
      })).filter((t) => t.count > 0 || t.ar === type),
    [all, type],
  );
  // Date filter: running today, or starting within the next 7 / 30 days (or already running)
  const inWhen = (e: DelniEvent) => {
    if (when === "all") return true;
    if (when === "now") return eventIsOn(e);
    const today = libyaToday();
    const limit = new Date(Date.parse(today) + (when === "week" ? 7 : 30) * 86400000)
      .toISOString()
      .slice(0, 10);
    return e.end_date >= today && e.start_date <= limit;
  };
  const shown = useMemo(() => {
    const q = query.trim();
    return all.filter(
      (e) =>
        (!type || e.event_type === type) &&
        (city === "all" || e.city === city) &&
        (!q ||
          [e.title, e.venue_name, e.city, e.organizer_name, e.description].some((v) =>
            (v || "").includes(q),
          )) &&
        inWhen(e),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, type, city, query, when]);
  const ordered = useMemo(
    () =>
      [...shown].sort(
        (x, y) =>
          Number(eventIsOn(y)) - Number(eventIsOn(x)) || x.start_date.localeCompare(y.start_date),
      ),
    [shown],
  );
  const featured = ordered[0] ?? null;
  const rest = ordered.slice(1);
  const onNow = rest.filter(eventIsOn);
  const soon = rest.filter((e) => !eventIsOn(e));
  const filtering = !!type || city !== "all" || !!query.trim() || when !== "all";
  const clearAll = () => (setType(null), setCity("all"), setQuery(""), setWhen("all"));
  const pickType = (t: string) => {
    setType(t);
    document.getElementById("events-list")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const grid = (list: DelniEvent[]) => (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {list.map((e, i) => (
        <div
          key={e.event_id}
          className="animate-fade-up"
          style={{ animationDelay: `${Math.min(i, 8) * 70}ms` }}
        >
          <EventTicket event={e} isAr={isAr} onOpen={() => setSelected(e)} />
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F4EF]" dir={dir}>
      <Header active="events" />

      {/* Hero: same size and layout as the hotels, restaurants and malls pages */}
      <div className="relative h-[420px] sm:h-[480px] overflow-hidden bg-[#0B1424]">
        <HeroSlideshow
          images={HERO_IMAGES}
          alt={isAr ? "الفعاليات في ليبيا" : "Events in Libya"}
          brightness="brightness-90"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/10 z-10" />
        <div className="relative z-20 h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-end pb-16 sm:pb-20 text-white">
          <span className="self-start inline-flex items-center gap-2 h-8 px-3.5 rounded-full bg-white/12 backdrop-blur-md ring-1 ring-white/25 text-[12px] font-black">
            <Sparkles className="w-3.5 h-3.5 text-[#F2C46D]" aria-hidden="true" />
            {isAr ? "ليبيا بعيون ليبية" : "Libya through Libyan eyes"}
          </span>
          <h1 className="mt-3 text-4xl sm:text-5xl md:text-6xl font-black tracking-tight leading-[1.05] drop-shadow-[0_2px_12px_rgba(0,0,0,0.35)]">
            {isAr ? "فعاليات ليبيا" : "Events in Libya"}
          </h1>
          <p className="mt-4 text-white/95 max-w-2xl text-base sm:text-lg leading-relaxed">
            {isAr
              ? "مهرجانات وحفلات مالوف ومعارض ومتاحف وحدائق في المدن الليبية. احجز تذكرتك من هنا وادفع عند الدخول، بخصم لرواد دلّني."
              : "Festivals, Malouf concerts, exhibitions, museums and parks across Libya. Book here and pay at the entrance, with a Delni discount."}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-9 relative z-20">
        <FilterBar
          isAr={isAr}
          search={{
            value: query,
            onChange: setQuery,
            label: isAr ? "ابحث عن فعالية" : "Find an event",
            placeholder: isAr ? "اسم الفعالية أو المكان أو الجهة…" : "Event, venue or organiser…",
          }}
          selects={[
            {
              icon: MapPin,
              label: isAr ? "المدينة" : "City",
              value: city,
              onChange: setCity,
              options: [
                { value: "all", label: isAr ? "كل المدن" : "All cities" },
                ...cities.map((c) => ({
                  value: c,
                  label: `${c} (${all.filter((e) => e.city === c).length})`,
                })),
              ],
            },
            {
              icon: CalendarDays,
              tone: "text-[#D96B27]",
              label: isAr ? "الموعد" : "When",
              value: when,
              onChange: (v) => setWhen(v as typeof when),
              options: [
                { value: "all", label: isAr ? "كل المواعيد" : "Any time" },
                { value: "now", label: isAr ? "يحدث الآن" : "Happening now" },
                { value: "week", label: isAr ? "خلال 7 أيام" : "Next 7 days" },
                { value: "month", label: isAr ? "خلال 30 يوماً" : "Next 30 days" },
              ],
            },
          ]}
          chips={{
            label: isAr ? "نوع الفعالية" : "Kind of event",
            value: type || "all",
            onChange: (id) => setType(id === "all" ? null : id),
            items: [
              { id: "all", label: isAr ? "الكل" : "All", count: all.length, icon: Sparkles },
              ...types.map((t) => ({
                id: t.ar,
                label: isAr ? t.ar : t.en,
                count: t.count,
                icon: t.icon,
              })),
            ],
          }}
          count={shown.length}
          countWord={isAr ? ["فعالية", "فعاليات"] : ["event", "events"]}
          onClear={filtering ? clearAll : null}
        />
      </div>

      <main
        id="events-list"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16 scroll-mt-24"
      >
        {events === null ? (
          <div className="space-y-6" aria-busy="true">
            <div className="h-[420px] bg-white rounded-[32px] animate-pulse" />
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-96 bg-white rounded-[28px] animate-pulse" />
              ))}
            </div>
          </div>
        ) : !featured ? (
          <div className="text-center py-16 px-4 bg-white rounded-[32px] ring-1 ring-slate-200/70">
            <span className="w-16 h-16 mx-auto mb-4 rounded-3xl bg-[#00736F]/10 text-[#00736F] grid place-items-center">
              <SearchX className="w-8 h-8" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <h2 className="font-black text-slate-800 text-lg">
              {all.length === 0
                ? isAr
                  ? "لا توجد فعاليات معلنة الآن"
                  : "No events right now"
                : isAr
                  ? "لا توجد فعاليات تطابق البحث"
                  : "No events match"}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {isAr
                ? "تُضاف الفعاليات بعد موافقة إدارة دلّني. عُد قريباً."
                : "Events appear once Delni approves them."}
            </p>
            {filtering && (
              <button
                type="button"
                onClick={clearAll}
                className="mt-5 h-11 px-6 rounded-full bg-[#00736F] text-white text-sm font-black cursor-pointer"
              >
                {isAr ? "عرض كل الفعاليات" : "Show all"}
              </button>
            )}
          </div>
        ) : (
          <>
            <EventSpotlight event={featured} isAr={isAr} onOpen={() => setSelected(featured)} />
            {onNow.length > 0 && (
              <section className="space-y-6">
                <SectionHead
                  isAr={isAr}
                  kicker={isAr ? "مفتوح اليوم" : "Open today"}
                  live
                  title={isAr ? "يحدث الآن" : "Happening now"}
                />
                {grid(onNow)}
              </section>
            )}
            {soon.length > 0 && (
              <section className="space-y-6">
                <SectionHead
                  isAr={isAr}
                  kicker={isAr ? "احجز مبكراً" : "Book early"}
                  title={isAr ? "قريباً في ليبيا" : "Coming up"}
                />
                {grid(soon)}
              </section>
            )}
          </>
        )}

        {/* Explore by kind: photo tiles of what Libya offers */}
        <section className="space-y-6">
          <SectionHead
            isAr={isAr}
            kicker={isAr ? "اكتشف" : "Discover"}
            title={isAr ? "ماذا تحب أن تعيش؟" : "What would you like to see?"}
          />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {KINDS.map((k, i) => {
              const n = all.filter((e) => e.event_type === k.type).length;
              const info = eventTypeInfo(k.type);
              return (
                <button
                  key={k.type}
                  type="button"
                  onClick={() => pickType(k.type)}
                  className={`group relative overflow-hidden rounded-[26px] text-start cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-[#00736F]/40 ${i < 2 ? "lg:col-span-2 h-52 sm:h-64" : "h-44 sm:h-52"}`}
                >
                  <img
                    src={k.img}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-110"
                  />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                  <span className="absolute top-3 start-3 w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-md ring-1 ring-white/25 text-white grid place-items-center transition group-hover:bg-[#D96B27] group-hover:ring-[#D96B27]">
                    <info.icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className="absolute bottom-0 inset-x-0 p-4 text-white">
                    <span className="block text-lg font-black leading-tight">
                      {isAr ? k.ar : k.en}
                    </span>
                    <span className="mt-1 flex items-center justify-between gap-2 text-[12px] font-bold text-white/80">
                      {n > 0
                        ? isAr
                          ? `${n} ${n >= 3 && n <= 10 ? "فعاليات" : "فعالية"} الآن`
                          : `${n} now`
                        : isAr
                          ? "تابعها قريباً"
                          : "Coming soon"}
                      <ArrowLeft
                        className={`w-4 h-4 transition-transform duration-300 group-hover:-translate-x-1 ${isAr ? "" : "rotate-180"}`}
                        aria-hidden="true"
                      />
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* How a ticket works: three steps on a ticket stub */}
        <section className="relative overflow-hidden rounded-[32px] bg-[#0B1424] text-white p-6 sm:p-10">
          <div
            className="absolute -top-24 -end-24 w-72 h-72 rounded-full bg-[#00736F]/40 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="absolute -bottom-24 -start-24 w-72 h-72 rounded-full bg-[#D96B27]/30 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative">
            <span className="text-xs font-black text-[#F2C46D]">
              {isAr ? "تذكرتك بثلاث خطوات" : "Your ticket in three steps"}
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-black">
              {isAr ? "احجز اليوم، وادفع عند البوابة" : "Book today, pay at the gate"}
            </h2>
            <ol className="mt-8 grid sm:grid-cols-3 gap-4 sm:gap-0">
              {[
                {
                  icon: Ticket,
                  t: isAr ? "اختر الفعالية واليوم" : "Pick the event and day",
                  d: isAr
                    ? "حدد عدد التذاكر ونوعها، ويُطبَّق خصم رواد دلّني تلقائياً."
                    : "Choose how many tickets; the Delni discount is applied.",
                },
                {
                  icon: QrCode,
                  t: isAr ? "استلم تذكرة برمز" : "Get a coded ticket",
                  d: isAr
                    ? "تصلك التذكرة في حسابك، وتستطيع طباعتها أو عرضها من الهاتف."
                    : "It lands in your account to print or show on your phone.",
                },
                {
                  icon: Wallet,
                  t: isAr ? "ادفع نقداً عند الدخول" : "Pay cash at the entrance",
                  d: isAr
                    ? "يؤكد الموظف رمزك، وتدفع عند البوابة. لا دفع إلكتروني."
                    : "Staff confirm the code and you pay at the gate.",
                },
              ].map((s, i) => (
                <li
                  key={s.t}
                  className="relative sm:px-6 first:sm:ps-0 last:sm:pe-0 flex sm:block gap-4"
                >
                  {i > 0 && (
                    <span
                      className="hidden sm:block absolute top-6 -start-px w-px h-[calc(100%-1.5rem)] border-s border-dashed border-white/20"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative shrink-0 w-12 h-12 rounded-2xl bg-white/10 ring-1 ring-white/15 grid place-items-center">
                    <s.icon className="w-6 h-6 text-[#F2C46D]" aria-hidden="true" />
                    <span className="absolute -top-2 -end-2 w-6 h-6 rounded-full bg-[#D96B27] text-[11px] font-black grid place-items-center tabular-nums">
                      {i + 1}
                    </span>
                  </span>
                  <span className="block sm:mt-4">
                    <span className="block font-black">{s.t}</span>
                    <span className="block mt-1 text-sm text-white/70 leading-relaxed">{s.d}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* For organisers */}
        <section className="rounded-[32px] bg-white ring-1 ring-slate-200/70 p-6 sm:p-8 flex flex-col md:flex-row md:items-center gap-5">
          <span className="w-14 h-14 shrink-0 rounded-2xl bg-[#FFF4EC] text-[#D96B27] grid place-items-center">
            <Megaphone className="w-7 h-7" aria-hidden="true" />
          </span>
          <div className="flex-1">
            <h2 className="text-xl font-black text-[#0F172A]">
              {isAr ? "عندك معرض أو مهرجان أو حفل؟" : "Running an exhibition, festival or concert?"}
            </h2>
            <p className="mt-1 text-sm text-slate-600 leading-relaxed">
              {isAr
                ? "اعرض فعاليتك لزوار ليبيا على دلّني. بعد موافقة الإدارة تظهر هنا وفي الصفحة الرئيسية، مقابل خصم تقدّمه لرواد دلّني."
                : "Show your event to visitors on Delni. Once approved it appears here and on the home page, for a discount to Delni users."}
            </p>
          </div>
          <AdRequestButton className="press h-12 px-6 rounded-full bg-[#D96B27] hover:bg-[#C45C1C] text-white text-sm font-black inline-flex items-center justify-center gap-2 transition-colors shrink-0">
            {isAr ? "اطلب عرض فعاليتك" : "Request a listing"}
          </AdRequestButton>
        </section>
      </main>

      <EventDetailsModal event={selected} onClose={() => setSelected(null)} />
      <Footer />
    </div>
  );
}

const KINDS = [
  {
    type: "مهرجان",
    ar: "مهرجانات تراثية",
    en: "Heritage festivals",
    img: "/assets/libya/ghadames-palms.jpg",
  },
  {
    type: "حفل",
    ar: "حفلات وأمسيات المالوف",
    en: "Malouf concerts",
    img: "/assets/libya/sabratha-theatre.jpg",
  },
  {
    type: "معرض",
    ar: "معارض",
    en: "Exhibitions",
    img: "/assets/libya/event-martyrs-square-tripoli.jpg",
  },
  { type: "متحف", ar: "متاحف", en: "Museums", img: "/assets/dest-tripoli-castle.jpg" },
  {
    type: "حديقة",
    ar: "حدائق ونزهات",
    en: "Parks",
    img: "/assets/libya/event-tripoli-zoo-gazelles.jpg",
  },
  {
    type: "عرض أزياء",
    ar: "عروض أزياء",
    en: "Fashion shows",
    img: "/assets/libya/mall-tripoli-medina-souq.jpg",
  },
];

const MONTHS_AR = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];
const MONTHS_EN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const reduced = () =>
  typeof window !== "undefined" &&
  !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function SectionHead({
  kicker,
  title,
  live,
  isAr,
}: {
  kicker: string;
  title: string;
  live?: boolean;
  isAr: boolean;
}) {
  return (
    <div dir={isAr ? "rtl" : "ltr"}>
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-black ${live ? "text-emerald-700" : "text-[#D96B27]"}`}
      >
        {live && <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />}
        {kicker}
      </span>
      <h2 className="text-2xl sm:text-3xl font-black text-[#0F172A] mt-1 tracking-tight">
        {title}
      </h2>
    </div>
  );
}

/** Photos that cross-fade on their own rhythm. */
function usePhotos(e: DelniEvent, ms = 4200) {
  const photos = eventPhotos(e);
  const [i, setI] = useState(0);
  useEffect(() => {
    setI(0);
    if (photos.length < 2 || reduced()) return;
    const t = setInterval(() => !document.hidden && setI((n) => (n + 1) % photos.length), ms);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [e.event_id, photos.length]);
  return { photos, i };
}

/** Time left until the event opens (Libya is UTC+2), updated every minute. */
function useCountdown(e: DelniEvent) {
  const target = Date.parse(`${e.start_date}T${(e.opening_time || "00:00").slice(0, 5)}:00+02:00`);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, target - now);
  return {
    days: Math.floor(left / 86_400_000),
    hours: Math.floor((left % 86_400_000) / 3_600_000),
    minutes: Math.floor((left % 3_600_000) / 60_000),
    done: left === 0,
  };
}

function priceLabel(e: DelniEvent, isAr: boolean) {
  if (!e.sells_tickets || e.min_price === null) return isAr ? "دخول مجاني" : "Free entry";
  if (e.min_price === 0) return isAr ? "مجاني بحجز" : "Free, booking needed";
  return `${isAr ? "من " : "From "}${money(e.min_price)}`;
}

/** The big card for the event happening now, or the next one to open. */
function EventSpotlight({
  event,
  onOpen,
  isAr,
}: {
  event: DelniEvent;
  onOpen: () => void;
  isAr: boolean;
}) {
  const { photos, i } = usePhotos(event);
  const on = eventIsOn(event);
  const cd = useCountdown(event);
  const info = eventTypeInfo(event.event_type);
  const time = eventTime(event, isAr);
  return (
    <article className="group relative overflow-hidden rounded-[32px] bg-[#0B1424] text-white grid lg:grid-cols-[1.15fr_1fr] min-h-[420px] shadow-[0_40px_80px_-40px_rgba(11,20,36,0.8)] animate-fade-up">
      <div className="relative min-h-[260px] lg:min-h-full overflow-hidden">
        {photos.map((src, n) => (
          <img loading="lazy" decoding="async"
            key={src + n}
            src={src}
            alt={n === 0 ? event.title : ""}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${n === i ? "opacity-100 ev-kenburns" : "opacity-0"}`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-l from-[#0B1424] via-[#0B1424]/30 to-transparent" />
        {photos.length > 1 && (
          <div className="absolute bottom-4 start-4 flex gap-1.5" aria-hidden="true">
            {photos.map((_, n) => (
              <span
                key={n}
                className={`h-1.5 rounded-full transition-all duration-500 ${n === i ? "w-6 bg-white" : "w-1.5 bg-white/45"}`}
              />
            ))}
          </div>
        )}
        {(event.discount_percentage ?? 0) > 0 && (
          <span className="ev-badge absolute top-4 start-4 inline-flex items-center gap-1 text-xs font-black px-3 py-1.5 rounded-full bg-[#D96B27] text-white shadow-lg">
            <BadgePercent className="w-4 h-4" aria-hidden="true" />
            {isAr
              ? `خصم ${event.discount_percentage}% لرواد دلّني`
              : `${event.discount_percentage}% off with Delni`}
          </span>
        )}
      </div>
      <div className="relative p-6 sm:p-9 flex flex-col">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-white/10 ring-1 ring-white/15 text-[12px] font-black">
            <info.icon className="w-3.5 h-3.5 text-[#F2C46D]" aria-hidden="true" />
            {isAr ? info.ar : info.en}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[12px] font-black ${on ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30" : "bg-[#F2C46D]/15 text-[#F2C46D] ring-1 ring-[#F2C46D]/30"}`}
          >
            {on && <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />}
            {on ? (isAr ? "يحدث الآن" : "On now") : isAr ? "الفعالية القادمة" : "Up next"}
          </span>
        </div>
        <h2 className="mt-4 text-[26px] sm:text-4xl font-black leading-[1.2] tracking-tight">
          {event.title}
        </h2>
        <p className="mt-3 text-sm text-white/70 leading-relaxed line-clamp-3">
          {event.description}
        </p>

        {on ? (
          <div className="mt-6 rounded-2xl bg-white/[0.06] ring-1 ring-white/10 p-4 text-sm font-bold text-white/85">
            {isAr ? "مفتوحة الآن حتى " : "Open until "}
            <span className="text-white font-black">
              {eventDates({ start_date: event.end_date, end_date: event.end_date }, isAr)}
            </span>
          </div>
        ) : (
          <div
            className="mt-6 grid grid-cols-3 gap-2 max-w-sm"
            role="timer"
            aria-label={isAr ? "الوقت المتبقي على البداية" : "Time until it opens"}
          >
            {[
              [cd.days, isAr ? "يوم" : "days"],
              [cd.hours, isAr ? "ساعة" : "hours"],
              [cd.minutes, isAr ? "دقيقة" : "min"],
            ].map(([v, l]) => (
              <div
                key={String(l)}
                className="rounded-2xl bg-white/[0.07] ring-1 ring-white/10 py-3 text-center"
              >
                <div className="text-3xl font-black tabular-nums leading-none">
                  {String(v).padStart(2, "0")}
                </div>
                <div className="mt-1.5 text-[11px] font-bold text-white/60">{l}</div>
              </div>
            ))}
          </div>
        )}

        <ul className="mt-6 space-y-2 text-sm text-white/80">
          <li className="flex items-center gap-2.5">
            <MapPin className="w-4 h-4 text-[#F2C46D] shrink-0" aria-hidden="true" />
            <span className="truncate">
              {event.venue_name} · {event.city}
            </span>
          </li>
          <li className="flex items-center gap-2.5">
            <CalendarDays className="w-4 h-4 text-[#F2C46D] shrink-0" aria-hidden="true" />
            {eventDates(event, isAr)}
          </li>
          {time && (
            <li className="flex items-center gap-2.5">
              <Clock3 className="w-4 h-4 text-[#F2C46D] shrink-0" aria-hidden="true" />
              {time}
            </li>
          )}
        </ul>

        <div className="mt-auto pt-7 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onOpen}
            className="press h-12 px-6 rounded-full bg-[#D96B27] hover:bg-[#C45C1C] text-white text-sm font-black inline-flex items-center gap-2 cursor-pointer transition-colors shadow-[0_14px_30px_-14px_rgba(217,107,39,.9)]"
          >
            <Ticket className="w-4 h-4" aria-hidden="true" />
            {event.sells_tickets
              ? isAr
                ? "احجز تذكرتك"
                : "Book a ticket"
              : isAr
                ? "تفاصيل الفعالية"
                : "Event details"}
          </button>
          <span className="text-sm font-black text-white/85">{priceLabel(event, isAr)}</span>
        </div>
      </div>
    </article>
  );
}

/** An event card shaped like a ticket: the photo, a torn line, then the stub with the date. */
function EventTicket({
  event,
  onOpen,
  isAr,
}: {
  event: DelniEvent;
  onOpen: () => void;
  isAr: boolean;
}) {
  const { photos, i } = usePhotos(
    event,
    3800 + ([...event.event_id].reduce((n, c) => n + c.charCodeAt(0), 0) % 5) * 350,
  );
  const on = eventIsOn(event);
  const info = eventTypeInfo(event.event_type);
  const [, m, d] = (on ? libyaToday() : event.start_date).split("-").map(Number);
  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen())}
      className="group h-full flex flex-col cursor-pointer outline-none rounded-[28px] focus-visible:ring-4 focus-visible:ring-[#00736F]/30 transition duration-300 hover:-translate-y-1.5 drop-shadow-[0_1px_0_rgba(15,23,42,0.05)] hover:drop-shadow-[0_26px_30px_rgba(11,20,36,0.18)]"
    >
      <div className="relative h-52 rounded-t-[28px] overflow-hidden bg-slate-900">
        {photos.map((src, n) => (
          <img
            key={src + n}
            src={src}
            alt={n === 0 ? event.title : ""}
            loading="lazy"
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${n === i ? "opacity-100 ev-kenburns" : "opacity-0"}`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
        <span className="absolute top-3 start-3 inline-flex items-center gap-1.5 text-[11px] font-black px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-md text-white ring-1 ring-white/20">
          <info.icon className="w-3.5 h-3.5" aria-hidden="true" />
          {isAr ? info.ar : info.en}
        </span>
        {(event.discount_percentage ?? 0) > 0 && (
          <span className="ev-badge absolute top-3 end-3 inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-1 rounded-full bg-[#D96B27] text-white shadow">
            <BadgePercent className="w-3.5 h-3.5" aria-hidden="true" />
            {isAr ? `خصم ${event.discount_percentage}%` : `${event.discount_percentage}% off`}
          </span>
        )}
        {on && (
          <span className="absolute bottom-3 start-3 inline-flex items-center gap-1.5 text-[11px] font-black px-2.5 py-1 rounded-full bg-emerald-500 text-white">
            <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
            {isAr ? "يحدث الآن" : "On now"}
          </span>
        )}
      </div>
      {/* torn line with two notches */}
      <div className="relative h-5 bg-white">
        <span
          className="absolute top-1/2 -translate-y-1/2 -start-2.5 w-5 h-5 rounded-full bg-[#F6F4EF]"
          aria-hidden="true"
        />
        <span
          className="absolute top-1/2 -translate-y-1/2 -end-2.5 w-5 h-5 rounded-full bg-[#F6F4EF]"
          aria-hidden="true"
        />
        <span
          className="absolute top-1/2 inset-x-5 border-t-2 border-dashed border-slate-200"
          aria-hidden="true"
        />
      </div>
      <div className="flex-1 bg-white rounded-b-[28px] px-4 pb-4 pt-1 flex gap-4">
        <div className="shrink-0 w-14 text-center">
          <div className="text-[11px] font-black text-[#D96B27]">
            {isAr ? MONTHS_AR[(m || 1) - 1] : MONTHS_EN[(m || 1) - 1]}
          </div>
          <div className="text-3xl font-black text-[#0F172A] leading-none tabular-nums mt-0.5">
            {d}
          </div>
          <div className="mt-2 mx-auto w-8 border-t border-slate-200" />
          <Ticket
            className="w-4 h-4 mx-auto mt-2 text-slate-300 group-hover:text-[#D96B27] transition-colors"
            aria-hidden="true"
          />
        </div>
        <div className="flex-1 min-w-0 flex flex-col border-s border-dashed border-slate-200 ps-4">
          <h3 className="text-[16px] font-black text-[#0F172A] leading-snug line-clamp-2 group-hover:text-[#00736F] transition-colors">
            {event.title}
          </h3>
          <p className="mt-1.5 text-[12.5px] text-slate-600 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#00736F] shrink-0" aria-hidden="true" />
            <span className="truncate">
              {event.venue_name} · {event.city}
            </span>
          </p>
          <p className="mt-1 text-[12px] text-slate-500 flex items-center gap-1.5">
            <CalendarDays className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{eventDates(event, isAr)}</span>
          </p>
          <div className="mt-auto pt-3 flex items-center justify-between gap-2">
            <span className="text-[13px] font-black text-[#00736F]">{priceLabel(event, isAr)}</span>
            <span className="w-9 h-9 rounded-full bg-[#0B1424] group-hover:bg-[#D96B27] text-white grid place-items-center transition-colors">
              <ArrowLeft
                className={`w-4 h-4 transition-transform group-hover:-translate-x-0.5 ${isAr ? "" : "rotate-180"}`}
                aria-hidden="true"
              />
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
