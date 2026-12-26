import { BudgetTeaser } from "@/components/BudgetTeaser";
import { platformConfirm } from "@/components/PlatformAlert";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Banknote, BusFront, Gem, Megaphone, ShoppingBag, Ticket, Waves } from "lucide-react";
import heroImg from "@/assets/hero-leptis.jpg";
import destTripoli from "@/assets/dest-tripoli.jpg";
import destTripoliOldCity from "@/assets/dest-tripoli-old-city.jpg";
import destUbari from "@/assets/dest-ubari.jpg";
import destGhadames from "@/assets/dest-ghadames.jpg";
import destCyrene from "@/assets/dest-cyrene.jpg";
import destAcacus from "@/assets/dest-acacus.jpg";
import destSabratah from "@/assets/dest-sabratha.jpg";
import destGharyanCave from "@/assets/dest-gharyan-cave.jpg";
import destKsarDesert from "@/assets/dest-ksar-desert.jpg";
import destHarborCoast from "@/assets/dest-harbor-coast.jpg";
import destJabalAkhdarPanorama from "@/assets/dest-jabal-akhdar-panorama.jpg";
import destJabalAkhdarBridge from "@/assets/dest-jabal-akhdar-bridge.jpg";
import destJabalAkhdarForest from "@/assets/dest-jabal-akhdar-forest.jpg";
import destUbariGaberoun from "@/assets/dest-ubari-gaberoun.jpg";
import destUbariUmmAlMaa from "@/assets/dest-ubari-ummalmaa.jpg";
import destAcacusArch from "@/assets/dest-acacus-arch.jpg";
import destSaharaDunes from "@/assets/dest-sahara-dunes.jpg";
import offerDesert from "@/assets/offer-desert.jpg";
import restaurantImg from "@/assets/restaurant-libya.jpg";
import cafeImg from "@/assets/cafe-libya.jpg";
import privateTripImg from "@/assets/private-trip.jpg";
import officeBusImg from "@/assets/office-bus.jpg";
import transportHero from "@/assets/transport-hero.jpg";
import { Logo } from "@/components/Logo";
import { Footer } from "@/components/Footer";
import { EventsStrip } from "@/components/EventsStrip";
import { getStoredSession, clearStoredSession, laravelRequest } from "@/lib/api";



export const Route = createFileRoute("/")({
  component: HomePage,
});

import { Icon } from "@/components/Icons";

/* ---------- Reveal on scroll ---------- */
function useReveal() {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => e.isIntersecting && (setShown(true), io.disconnect()),
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return { ref, shown };
}

function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const { ref, shown } = useReveal();
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition duration-300 ${shown ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
    >
      {children}
    </div>
  );
}

/* ---------- Data ---------- */
import { getOffers, getTrips, getTripTypesData, getOffices, getPlaces, getPopularTrips } from "@/lib/homeData";

import { BookingModal, DetailsModal, useModalPair, type DetailsItem, type BookableItem, TripScheduleModal, PrivateTripModal } from "@/components/Modals";

/* ---------- Modals context ---------- */
type ModalsCtx = {
  openDetails: (i: DetailsItem) => void;
  openBooking: (i: BookableItem) => void;
  openSchedule: (kind: "daily" | "weekly", customSchedules?: any[], customTitle?: string, customImage?: string, customPrice?: number, customTripId?: string) => void;
  openPrivate: () => void;
};
const ModalsContext = createContext<ModalsCtx | null>(null);
const useModals = () => useContext(ModalsContext)!;


/* ---------- Component ---------- */
function HomePage() {
  const modals = useModalPair();
  const [scheduleKind, setScheduleKind] = useState<"daily" | "weekly" | null>(null);
  const [customSchedules, setCustomSchedules] = useState<any[] | undefined>(undefined);
  const [customTitle, setCustomTitle] = useState<string | undefined>(undefined);
  const [customImage, setCustomImage] = useState<string | undefined>(undefined);
  const [customPrice, setCustomPrice] = useState<number | undefined>(undefined);
  const [customTripId, setCustomTripId] = useState<string | undefined>(undefined);
  const [privateOpen, setPrivateOpen] = useState(false);

  return (
    <ModalsContext.Provider value={{
      openDetails: modals.openDetails,
      openBooking: modals.openBooking,
      openSchedule: (kind: "daily" | "weekly", schedules?: any[], title?: string, image?: string, price?: number, tripId?: string) => {
        setCustomSchedules(schedules);
        setCustomTitle(title);
        setCustomImage(image);
        setCustomPrice(price);
        setCustomTripId(tripId);
        setScheduleKind(kind);
      },
      openPrivate: () => setPrivateOpen(true)
    }}>
      <div className="min-h-screen bg-background text-foreground font-sans">
        <Hero />
        <TrustStrip />
        <EventsStrip />
        <BudgetTeaser />
        <HowItWorks />
        <WhyUs />
        <CTABanner />
        <Footer />
      </div>
      <DetailsModal open={!!modals.detailsItem} onClose={modals.closeDetails} item={modals.detailsItem} onBook={() => {
        const item = modals.detailsItem;
        modals.bookFromDetails((title, subtitle) => {
          if (subtitle && (subtitle.includes("خاصة") || subtitle.includes("Private"))) {
            setPrivateOpen(true);
          } else {
            const isWeekly = subtitle && subtitle.includes("متعددة الأيام");
            setCustomSchedules(item?.schedules && item.schedules.length > 0 ? item.schedules : undefined);
            setCustomTitle(item?.title || title);
            setCustomImage(item?.image);
            setCustomPrice(typeof item?.price === "number" ? item.price : undefined);
            setCustomTripId((item as any)?.refId);
            setScheduleKind(isWeekly ? "weekly" : "daily");
          }
        });
      }} />
      <BookingModal open={!!modals.bookingItem} onClose={modals.closeBooking} item={modals.bookingItem} />
      <TripScheduleModal
        open={!!scheduleKind}
        onClose={() => {
          setScheduleKind(null);
          setCustomSchedules(undefined);
          setCustomTitle(undefined);
          setCustomImage(undefined);
          setCustomPrice(undefined);
          setCustomTripId(undefined);
        }}
        kind={scheduleKind}
        tripId={customTripId}
        customPrice={customPrice}
        customSchedules={customSchedules}
        customTitle={customTitle}
        customImage={customImage}
      />
      <PrivateTripModal open={privateOpen} onClose={() => setPrivateOpen(false)} />
    </ModalsContext.Provider>
  );
}





import { useLanguage } from "@/lib/i18n";
import { Smartphone } from "lucide-react";
import { LanguageToggle } from "@/components/LanguageToggle";
import { ROLE_DASHBOARDS } from "@/components/Header";

/* ---------- Navbar ---------- */
function Navbar() {
  const { language } = useLanguage();
  const [session, setSession] = useState<{ token: string | null; role: string | null; user: any } | null>(null);

  useEffect(() => {
    const checkAuth = () => {
      const s = getStoredSession();
      if (s?.user) {
        setSession(s);
      } else {
        setSession(null);
      }
    };
    checkAuth();
    window.addEventListener("storage", checkAuth);
    return () => window.removeEventListener("storage", checkAuth);
  }, []);

  const handleLogout = async () => {
    if (await platformConfirm("هل أنت متأكد من رغبتك في تسجيل الخروج من حسابك؟")) {
      clearStoredSession();
      setSession(null);
      window.location.href = "/";
    }
  };

  const currentUser = session?.user;
  // Account name ONLY (strictly without role or badge)
  const accountName = currentUser
    ? (currentUser.company_name || currentUser.name || currentUser.full_name || currentUser.email || (language === 'ar' ? 'حسابي' : 'My Account'))
    : null;

  const currentRole = session?.role && ROLE_DASHBOARDS[session.role] ? ROLE_DASHBOARDS[session.role] : null;
  const dashboardPath = currentRole?.path || (currentUser
    ? currentUser.role === "admin"
      ? "/dashboard/admin"
      : currentUser.role === "transport" || currentUser.contract_number
      ? "/dashboard/transport"
      : currentUser.role === "guide" || currentUser.license_number
      ? "/dashboard/guide"
      : currentUser.role === "driver"
      ? "/dashboard/driver"
      : "/trips"
    : "/auth/login");

  return (
    <div className="absolute top-4 md:top-6 inset-x-0 z-50 mx-auto max-w-7xl flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
      <Link to="/" className="flex items-center shrink-0" aria-label={language === 'ar' ? "دلّني — الصفحة الرئيسية" : "Delni — home"}>
        <Logo size="hero" showText={false} />
      </Link>
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <LanguageToggle className="w-10 h-10 bg-black/25" />
        {accountName ? (
          <div className="flex items-center gap-2 p-1.5 pl-2 bg-black/30 hover:bg-black/40 backdrop-blur-xl rounded-full border border-white/25 shadow-md transition">
            <Link
              to={dashboardPath}
              className="flex items-center gap-2.5 px-5 py-2 rounded-full bg-[#D96B27] hover:brightness-110 text-white text-sm md:text-[15px] font-bold font-['Cairo',sans-serif] tracking-wide shadow-md hover:scale-105 transition border border-white/25 antialiased"
              title={language === 'ar' ? "الانتقال إلى لوحة التحكم" : "Go to dashboard"}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse shadow-lg" />
              <span className="leading-tight drop-shadow-sm">{accountName}</span>
            </Link>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-red-500/80 text-white/90 hover:text-white text-xs md:text-sm font-semibold font-['Cairo',sans-serif] transition border border-white/15 hover:border-red-400/50 cursor-pointer antialiased"
              title={language === 'ar' ? 'تسجيل الخروج من الحساب' : 'Logout'}
            >
              <svg className="w-3.5 h-3.5 opacity-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span>{language === 'ar' ? 'خروج' : 'Logout'}</span>
            </button>
          </div>
        ) : (
          <>
            <Link
              to="/auth/login"
              className="press px-3.5 sm:px-5 h-10 inline-flex items-center rounded-full whitespace-nowrap bg-black/25 border border-white/30 text-white text-[13px] sm:text-sm font-black hover:bg-black/40 transition-colors"
            >
              {language === 'ar' ? 'تسجيل الدخول' : 'Sign In'}
            </Link>
            <Link
              to="/auth/signup"
              className="press px-4 sm:px-6 h-10 inline-flex items-center rounded-full whitespace-nowrap bg-[#D96B27] hover:bg-[#C45C1C] text-white text-[13px] sm:text-sm font-black transition-colors"
            >
              {language === 'ar' ? 'إنشاء حساب' : 'Sign Up'}
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- Hero ---------- */
function Hero() {
  const { language, t } = useLanguage();

  const heroLandmarks = [
    { img: "/assets/libya/acacus-pillar.jpg", titleAr: "جبال أكاكوس وتكويناتها الصخرية", titleEn: "Tadrart Acacus Rock Formations" },
    { img: "/assets/libya/sabratha-turquoise-sea.jpg", titleAr: "مياه الساحل الليبي الفيروزية", titleEn: "Libya's Turquoise Coast" },
    { img: "/assets/libya/ghadames-mosque.jpg", titleAr: "غدامس — لؤلؤة الصحراء والتراث العالمي", titleEn: "Ghadames, Pearl of the Desert" },
    { img: "/assets/libya/leptis-aerial-green.jpg", titleAr: "لبدة الكبرى من الأعلى", titleEn: "Leptis Magna from above" },
    { img: "/assets/libya/ubari-lake-dunes.jpg", titleAr: "بحيرات أوباري — واحة وسط الرمال", titleEn: "Ubari Lakes Oasis" },
    { img: "/assets/libya/sabratha-temple-sea.jpg", titleAr: "معبد صبراتة على ساحل المتوسط", titleEn: "Sabratha temple by the sea" },
  ];

  const [currentIdx, setCurrentIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIdx((prev) => (prev + 1) % heroLandmarks.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [heroLandmarks.length]);

  const activeLandmark = heroLandmarks[currentIdx];

  return (
    <section className="relative min-h-[85vh] w-full overflow-hidden pb-12">
      {/* Changing Background Image Slideshow with Silky Smooth Crossfade */}
      {heroLandmarks.map((item, index) => (
        <img loading="lazy" decoding="async"
          key={item.img}
          src={item.img}
          alt={language === 'ar' ? item.titleAr : item.titleEn}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ease-in-out ${
            index === currentIdx ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
          }`}
        />
      ))}
      {/* Completely clear with no white fog or haze */}
      <div className="absolute inset-0 bg-black/15 pointer-events-none" />
      <div className={`absolute inset-0 z-10 pointer-events-none bg-black/40 md:bg-transparent ${language === 'ar' ? 'md:bg-gradient-to-l' : 'md:bg-gradient-to-r'} md:from-black/65 md:via-black/30 md:to-transparent`} />
      <div className="absolute top-0 inset-x-0 h-32 bg-gradient-to-b from-black/50 via-black/20 to-transparent pointer-events-none" />
      <Navbar />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-36 pb-10 md:pt-44 md:pb-16">
        <div className="max-w-3xl text-white animate-fade-up">
          <h1 className="text-4xl md:text-6xl font-black leading-[1.12] tracking-tight mb-5 drop-shadow-lg">
            {language === 'ar' ? (
              <>
                رحلتك تبدأ من
                <span className="block text-[#D96B27] drop-shadow-md">دَلِّــنِي</span>
              </>
            ) : (
              <>
                Your Journey Begins With
                <span className="block text-[#D96B27] drop-shadow-md">Delni</span>
              </>
            )}
          </h1>
          <p className="text-base md:text-lg text-white/90 max-w-2xl leading-relaxed">
            {language === 'ar'
              ? 'احجز فنادقك، رحلاتك، ووسائل نقلك في أجمل معالم ليبيا — من صخور أكاكوس إلى مدرج صبراتة، تجربة سياحية عصرية وموثوقة بين يديك.'
              : 'Book your hotels, desert tours, and transportation across Libya’s finest heritage & natural wonders — a modern & secure travel experience.'}
          </p>

        </div>

        {/* Search Card */}
        <div className="relative mt-8 md:mt-10 animate-fade-up" style={{ animationDelay: "200ms" }}>
          <SearchCard />
        </div>
      </div>
    </section>
  );
}

function FloatingStat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="animate-float-slow bg-white/95 backdrop-blur-md rounded-2xl px-5 py-3 shadow-card flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl bg-gradient-sea grid place-items-center text-primary-foreground">{icon}</div>
      <div>
        <div className="text-lg font-black text-foreground leading-none">{value}</div>
        <div className="text-xs text-muted-foreground mt-1">{label}</div>
      </div>
    </div>
  );
}

function SearchCard() {
  const { language, t } = useLanguage();
  const isAr = language === "ar";
  const navigate = useNavigate();
  const tab = "trips"; // the tabs open their pages; the search box searches the trips
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [dateError, setDateError] = useState("");
  const today = new Date().toLocaleDateString("en-CA");
  const tabs = [
    { id: "attractions", label: isAr ? "المعالم" : "Landmarks", icon: <Icon.Sparkle className="w-4 h-4" />, to: "/attractions", hint: isAr ? "اسم المعلم أو المدينة..." : "Landmark or city..." },
    { id: "trips", label: isAr ? "الرحلات" : "Trips", icon: <Icon.Compass className="w-4 h-4" />, to: "/trips", hint: isAr ? "اسم الرحلة، مدينة، أو معلم..." : "Trip, city or landmark..." },
    { id: "stays", label: isAr ? "الفنادق" : "Hotels", icon: <Icon.Bed className="w-4 h-4" />, to: "/hotels", hint: isAr ? "اسم الفندق أو المدينة..." : "Hotel or city..." },
    { id: "restaurants", label: isAr ? "المطاعم" : "Dining", icon: <Icon.Utensils className="w-4 h-4" />, to: "/restaurants", hint: isAr ? "اسم المطعم أو المدينة..." : "Restaurant or city..." },
    { id: "events", label: isAr ? "الفعاليات" : "Events", icon: <Megaphone className="w-4 h-4" />, to: "/events", hint: isAr ? "معرض، مهرجان، حفل أو مدينة..." : "Exhibition, festival, concert or city..." },
    { id: "malls", label: isAr ? "المولات" : "Malls", icon: <ShoppingBag className="w-4 h-4" />, to: "/malls", hint: isAr ? "اسم المول أو خدمة..." : "Mall or service..." },
    { id: "beaches", label: isAr ? "شواطئ وبحيرات" : "Beaches & lakes", icon: <Waves className="w-4 h-4" />, to: "/beaches", hint: isAr ? "اسم الشاطئ أو المدينة..." : "Beach or city..." },
    { id: "crafts", label: isAr ? "الحرف" : "Crafts", icon: <Gem className="w-4 h-4" />, to: "/handicrafts", hint: isAr ? "اسم الحرفة أو المعلم..." : "Craft or landmark..." },
    { id: "guides", label: isAr ? "المرشدون" : "Guides", icon: <Icon.Users className="w-4 h-4" />, to: "/guides", hint: isAr ? "اسم المرشد، مدينة، أو لغة..." : "Guide, city or language..." },
    { id: "cars", label: isAr ? "النقل" : "Transport", icon: <Icon.Car className="w-4 h-4" />, to: "/transport", hint: isAr ? "نوع المركبة أو الشركة..." : "Vehicle or company..." },
  ] as const;
  const active = tabs.find((x) => x.id === tab)!;
  // dates only mean something for trips (when a trip runs); the other sections are searched by name / city
  const withDates = tab === "trips";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (withDates && from && to && to < from) {
      setDateError(isAr ? "تاريخ النهاية قبل تاريخ البداية" : "End date is before start date");
      return;
    }
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (withDates && from) params.set("from", from);
    if (withDates && to) params.set("to", to);
    const qs = params.toString();
    navigate({ href: active.to + (qs ? `?${qs}` : "") });
  };

  return (
    <form onSubmit={submit} className="bg-white rounded-3xl shadow-card p-2 md:p-3">
      <div className="flex gap-1 p-1 mb-2 overflow-x-auto no-scrollbar">
        {tabs.map((tItem) => (
          <Link
            key={tItem.id}
            to={tItem.to}
            className={`shrink-0 lg:shrink lg:flex-1 lg:min-w-0 justify-center flex items-center gap-1.5 px-3.5 lg:px-2 py-2.5 lg:py-3 rounded-full text-xs sm:text-sm lg:text-[14px] font-black whitespace-nowrap transition duration-300 cursor-pointer ${
              tab === tItem.id
                ? "bg-[#00736F] text-white border border-[#00736F]"
                : "text-slate-700 hover:text-[#00736F] hover:bg-slate-100/80 border border-transparent"
            }`}
            style={{ fontFamily: "'Cairo', sans-serif" }}
          >
            {tItem.icon}
            <span>{tItem.label}</span>
          </Link>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
        <SearchField
          className={withDates ? "md:col-span-4" : "md:col-span-10"}
          icon={<Icon.Pin className="w-5 h-5" />}
          label={isAr ? `ابحث في ${active.label}` : `Search ${active.label}`}
          placeholder={active.hint || t("search_placeholder")}
          value={query}
          onChange={setQuery}
          iconColor="bg-teal-600/10 text-teal-600 border-teal-500/25"
        />
        {withDates && (
          <>
            <SearchField
              className="md:col-span-3"
              icon={<Icon.Cal className="w-5 h-5" />}
              label={isAr ? "من تاريخ" : "From"}
              placeholder=""
              type="date"
              min={today}
              value={from}
              onChange={(v) => { setFrom(v); setDateError(""); }}
              iconColor="bg-emerald-500/10 text-emerald-600 border-emerald-500/25"
            />
            <SearchField
              className="md:col-span-3"
              icon={<Icon.Cal className="w-5 h-5" />}
              label={isAr ? "إلى تاريخ" : "To"}
              placeholder=""
              type="date"
              min={from || today}
              value={to}
              onChange={(v) => { setTo(v); setDateError(""); }}
              iconColor="bg-teal-600/10 text-teal-600 border-teal-500/25"
            />
          </>
        )}
        <div className="md:col-span-2 flex">
          <button
            type="submit"
            className="press w-full h-full min-h-[56px] rounded-2xl bg-[#00736F] hover:bg-[#005B57] text-white font-black text-base transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Icon.Search className="w-5 h-5" />
            {t("search_button")}
          </button>
        </div>
      </div>
      {/* Only an error is shown under the bar (the hint sentence was removed) */}
      {withDates && dateError && <p className="px-3 pt-2 text-[11px] font-bold text-red-600">{dateError}</p>}
    </form>
  );
}

function SearchField({
  icon,
  label,
  placeholder,
  type = "text",
  className = "",
  iconColor = "bg-[#D96B27]/10 text-[#D96B27] border-[#D96B27]/25",
  value,
  onChange,
  min,
}: {
  icon: React.ReactNode;
  label: string;
  placeholder: string;
  type?: string;
  className?: string;
  iconColor?: string;
  value: string;
  onChange: (v: string) => void;
  min?: string;
}) {
  return (
    <label className={`group flex items-center gap-3 p-3 rounded-2xl border border-border hover:border-primary/50 hover:bg-muted/40 transition cursor-pointer ${className}`}>
      <div className={`w-11 h-11 shrink-0 rounded-xl border grid place-items-center ${iconColor}`}>{icon}</div>
      <div className="flex-1 min-w-0">
        <div className="text-xs font-bold text-foreground/70">{label}</div>
        <input
          type={type}
          placeholder={placeholder}
          value={value}
          min={min}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-transparent outline-none text-sm font-bold text-foreground placeholder:text-muted-foreground/60 py-0.5"
        />
      </div>
    </label>
  );
}

/* ---------- Trust strip ---------- */
function TrustStrip() {
  const { language } = useLanguage();
  const items = [
    {
      icon: <Icon.Shield className="w-6 h-6" />,
      title: language === 'ar' ? "احجز الآن وادفع بالمكتب" : "Book now, pay at the office",
      sub: language === 'ar' ? "سداد نقدي برقم تذكرتك" : "Cash, with your ticket number",
      color: "bg-emerald-500/10 text-emerald-600"
    },
    {
      icon: <Icon.Star className="w-6 h-6" />,
      title: language === 'ar' ? "تقييمات بعد الرحلة" : "Reviews after the trip",
      sub: language === 'ar' ? "من سياح شاركوا فعلاً" : "Only from travellers who went",
      color: "bg-amber-500/10 text-amber-600"
    },
    {
      icon: <Icon.Car className="w-6 h-6" />,
      title: language === 'ar' ? "مرشدون وسائقون معتمدون" : "Certified Guides & Drivers",
      sub: language === 'ar' ? "تغطية في كافة المدن" : "Full Coverage Across Libya",
      color: "bg-teal-600/10 text-teal-600"
    },
    {
      icon: <Icon.Users className="w-6 h-6" />,
      title: language === 'ar' ? "دعم مباشر يومياً" : "Live support every day",
      sub: language === 'ar' ? "من 8 صباحاً حتى منتصف الليل" : "From 8 am to midnight",
      color: "bg-[#D96B27]/10 text-[#D96B27]"
    },
  ];

  return (
    <div className="bg-white py-7">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-6">
        {items.map((it, idx) => (
          <div key={idx} className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-2xl grid place-items-center shrink-0 ${it.color}`}>
              {it.icon}
            </div>
            <div>
              <div className="font-black text-foreground text-sm md:text-base">{it.title}</div>
              <div className="text-[13px] text-slate-600 mt-0.5">{it.sub}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}


/* ---------- Destinations ---------- */
function Destinations() {
  const modals = useModals();
  const { language } = useLanguage();
  const popularTrips = getPopularTrips(language);
  return (
    <section id="destinations" className="py-10 md:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={language === 'ar' ? "اكتشف ليبيا" : "Explore Libya"}
          title={language === 'ar' ? "وجهات لا تفوتها" : "Unmissable Destinations"}
          desc={language === 'ar' ? "من ساحل المتوسط إلى قلب الصحراء الكبرى — كنوز ليبيا تنتظرك." : "From the Mediterranean coast to the heart of the Sahara — Libya's treasures await."}
        />
        <div className="mt-8 relative">
          <div className="flex gap-6 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-6 -mx-4 px-4 scroll-smooth">
            {popularTrips.map((d, i) => (
              <Reveal key={d.name} delay={i * 80}>
                <button
                  onClick={() => modals.openDetails({
                    title: d.name,
                    subtitle: d.tripType,
                    image: d.img,
                    description: d.description,
                    bookable: true,
                    schedules: d.schedules,
                    info: [
                      { label: "النوع", value: d.tripType },
                      { label: "التصنيف", value: d.tag },
                      { label: "المدة", value: d.duration },
                      { label: "التكلفة", value: d.price },
                    ],
                    features: d.features,
                  })}
                  className="group relative overflow-hidden rounded-3xl shadow-card cursor-pointer h-80 w-[300px] md:w-[340px] shrink-0 snap-start text-right"
                >
                  <img src={d.img} alt={d.name} loading="lazy" className="absolute inset-0 w-full h-full object-cover transition-transform duration-[1.2s] group-hover:scale-110" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                  <div className="absolute top-4 right-4 px-3 py-1 rounded-full bg-white/95 backdrop-blur text-xs font-bold text-primary">{d.tripType}</div>
                  <div className="absolute bottom-0 inset-x-0 p-6 text-white">
                    <div className="text-xs opacity-80">{d.tag}</div>
                    <h3 className="text-xl font-black mt-1 mb-2">{d.name}</h3>
                    <div className="flex items-center justify-between">
                      <span className="text-gold font-bold text-sm">{d.price}</span>
                      <span className="inline-flex items-center gap-1 text-sm font-black bg-white/20 backdrop-blur px-3 py-1 rounded-full group-hover:bg-gold group-hover:text-gold-foreground transition">
                        احجز
                        <Icon.Chevron className="w-4 h-4 rotate-180" />
                      </span>
                    </div>
                  </div>
                </button>
              </Reveal>
            ))}
          </div>
          <div className="text-center text-xs text-muted-foreground mt-2">← اسحب لعرض المزيد →</div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Why Us ---------- */
function WhyUs() {
  const { language } = useLanguage();
  const feats = language === 'ar' ? [
    { icon: <Icon.Shield className="w-7 h-7" />, title: "حجز واضح بلا مفاجآت", desc: "رقم تذكرة فوري، وتلغي حجزك بنفسك قبل موعد الرحلة ما لم تسدّده." },
    { icon: <Icon.Car className="w-7 h-7" />, title: "شركات نقل موثوقة", desc: "أسطول متكامل من السيارات مع سائقين معتمدين ومقيمين." },
    { icon: <Icon.Star className="w-7 h-7" />, title: "تقييمات حقيقية", desc: "لا يقيّم الرحلة إلا من شارك فيها، فترى رأي من سبقك فعلاً." },
    { icon: <Icon.Sparkle className="w-7 h-7" />, title: "مساعد دلّني الذكي", desc: "يجيب عن أسئلتك ويقترح عليك رحلات وأماكن تناسب اهتماماتك وميزانيتك." },
  ] : [
    { icon: <Icon.Shield className="w-7 h-7" />, title: "Clear bookings", desc: "A ticket number at once, and you can cancel an unpaid booking yourself before the trip." },
    { icon: <Icon.Car className="w-7 h-7" />, title: "Reliable Transport", desc: "A full fleet of vehicles with certified resident drivers." },
    { icon: <Icon.Star className="w-7 h-7" />, title: "Real reviews", desc: "Only travellers who took part can rate a trip." },
    { icon: <Icon.Sparkle className="w-7 h-7" />, title: "Delni AI assistant", desc: "Answers your questions and suggests trips and places that suit your interests and budget." },
  ];
  return (
    <section id="why" className="py-16 md:py-24 overflow-x-clip">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
        <Reveal>
          <div className="relative">
            <div className="relative rounded-[2.5rem] overflow-hidden shadow-card aspect-[4/5]">
              <img loading="lazy" decoding="async" src="/assets/libya/sabratha-temple-sea.jpg" alt={language === 'ar' ? "معبد صبراتة على البحر" : "Sabratha temple by the sea"} className="w-full h-full object-cover" />
            </div>
            <div className="absolute -bottom-6 -left-6 hidden md:block w-56 rounded-3xl overflow-hidden shadow-card rotate-[-4deg] hover:rotate-0 transition-transform">
              <img loading="lazy" decoding="async" src="/assets/libya/ubari-oasis-dunes.jpg" alt={language === 'ar' ? "واحات أوباري" : "Ubari oases"} className="w-full h-40 object-cover" />
              <div className="px-4 py-3 bg-white font-black text-sm">{language === 'ar' ? "واحات أوباري" : "Ubari Oases"}</div>
            </div>
          </div>
        </Reveal>

        <div>
          <Reveal>
            <h2 className="text-3xl md:text-4xl font-black tracking-tight leading-tight text-foreground">
              {language === 'ar' ? "خبرة ليبية،" : "Libyan Expertise,"}
              <br />
              <span className="text-gradient-sea">{language === 'ar' ? "تقنية عصرية." : "Modern Technology."}</span>
            </h2>
            <p className="mt-4 text-muted-foreground text-base leading-relaxed">
              {language === 'ar'
                ? "دلّني منصة متكاملة تجمع لك أفضل مقدمي الخدمات السياحية في ليبيا — من الفنادق وشركات النقل إلى المرشدين المحليين، بواجهة سهلة وتجربة موثوقة. ونؤمن بأن ليبيا تستحق أن تُكتشف، فكل رحلة تحجزها معنا تدعم السياحة الليبية وأهلها من مرشدين وسائقين وأصحاب فنادق ومطاعم."
                : "Delni is an integrated platform bringing you the best tourism service providers in Libya — from hotels and transport to local guides, with an easy interface and reliable experience. We believe Libya deserves to be discovered, and every trip you book with us supports Libyan tourism and the guides, drivers, hotels and restaurants behind it."}
            </p>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {feats.map((f, i) => {
              const bgColors = [
                "bg-emerald-600 text-white",
                "bg-teal-600 text-white",
                "bg-amber-500 text-white",
                "bg-[#D96B27] text-white"
              ];
              return (
                <Reveal key={f.title} delay={i * 90}>
                  <div className="group h-full p-5 rounded-2xl bg-white hover:bg-[#F3FAF9] transition-colors duration-200">
                    <div className={`w-12 h-12 rounded-xl grid place-items-center mb-3 ${bgColors[i % 4]}`}>
                      {f.icon}
                    </div>
                    <div className="font-black text-foreground">{f.title}</div>
                    <p className="text-[15px] text-slate-600 mt-1 leading-relaxed">{f.desc}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- CTA banner ---------- */
// Bright Libya photos (public/assets/libya, see CREDITS.md) that cross-fade with a slow zoom
const CTA_SLIDES = [
  "/assets/libya/sabratha-turquoise-sea.jpg",
  "/assets/libya/ubari-palm-lake.jpg",
  "/assets/libya/nalut-red-sky.jpg",
  "/assets/libya/ghadames-palms.jpg",
  "/assets/libya/leptis-aerial-green.jpg",
  "/assets/libya/acacus-rocks.jpg",
];

function CTABanner() {
  const { language } = useLanguage();
  const modals = useModals();
  const [slide, setSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setSlide((s) => (s + 1) % CTA_SLIDES.length), 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="pb-16 md:pb-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2.5rem]">
          {CTA_SLIDES.map((src, i) => (
            <img
              key={src}
              src={src}
              alt=""
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover"
              style={{
                opacity: i === slide ? 1 : 0,
                transform: i === slide ? "scale(1.12)" : "scale(1)",
                transition: "opacity 1.2s ease-in-out, transform 6s ease-out",
              }}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/30 to-black/15" />
          <div className="absolute bottom-4 inset-x-0 z-10 flex justify-center gap-2">
            {CTA_SLIDES.map((src, i) => (
              <button
                key={src}
                type="button"
                aria-label={`${i + 1}`}
                onClick={() => setSlide(i)}
                className={`h-2 rounded-full transition-all duration-300 ${i === slide ? "w-8 bg-[#D96B27]" : "w-2 bg-white/50 hover:bg-white/80"}`}
              />
            ))}
          </div>
          <div className="relative p-10 md:p-16 text-white text-center">
            <Reveal>
              <h2 className="text-2xl md:text-4xl font-black tracking-tight leading-tight max-w-3xl mx-auto drop-shadow-md">
                {language === 'ar' ? "جاهز لاكتشاف ليبيا؟" : "Ready to discover Libya?"}
              </h2>
              <p className="mt-4 text-white/95 max-w-xl mx-auto text-base font-bold drop-shadow-sm">
                {language === 'ar' ? "رحلات يومية ومتعددة الأيام وخاصة، مرشدون معتمدون، ونقل موثوق — كلها في مكان واحد." : "Daily, multi-day and private trips, certified guides and reliable transport — all in one place."}
              </p>
              <div className="mt-8 flex flex-wrap gap-4 justify-center">
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    alert(language === 'ar' ? "تطبيق دلّني متوفر حالياً كنسخة ويب متجاوبة بالكامل. سيتم إطلاق تطبيقات الأندرويد والآيفون على المتاجر قريباً!" : "The Delni app is currently available as a fully responsive web version. Android and iPhone apps will be launched in stores soon!");
                  }}
                  className="press px-8 h-14 rounded-full bg-[#D96B27] hover:bg-[#C45C1C] text-white font-black text-sm sm:text-base transition-colors cursor-pointer flex items-center gap-2"
                >
                  <Smartphone className="w-5 h-5" aria-hidden="true" />
                  {language === 'ar' ? "حمّل التطبيق" : "Download App"}
                </button>
                <Link
                  to="/trips"
                  className="press px-8 h-14 inline-flex items-center rounded-full bg-black/25 border border-white/50 text-white font-black text-sm sm:text-base hover:bg-black/40 transition-colors"
                >
                  {language === 'ar' ? "ابدأ رحلتك الآن" : "Start your journey now"}
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}



/* ---------- Section heading ---------- */
function SectionHeading({ eyebrow, title, desc }: { eyebrow: string; title: string; desc: string }) {
  return (
    <div className="text-center max-w-2xl mx-auto">
      {/* eyebrow kept in the signature for callers; the heading carries the section on its own */}
      <h2 data-eyebrow={eyebrow} className="text-3xl md:text-4xl font-black tracking-tight text-[#0B132B] leading-tight">{title}</h2>
      <p className="mt-3 text-muted-foreground text-base">{desc}</p>
    </div>
  );
}

/* ---------- Trip Types (Daily / Weekly / Private) ---------- */
const tripTypesData = [
  {
    id: "daily",
    tag: "رحلات يومية",
    title: "استكشف طرابلس ومعالمها في يوم واحد",
    desc: "جولة يومية ممتعة داخل طرابلس لزيارة أبرز المعالم السياحية والترفيهية: حديقة الحيوان، المتحف الوطني، السرايا الحمراء، كورنيش طرابلس، وأزقة المدينة القديمة العريقة.",
    price: "من 180 د.ل / للشخص",
    duration: "من 8 إلى 10 ساعات",
    features: ["حديقة الحيوان", "المتحف الوطني والسرايا الحمراء", "كورنيش طرابلس والمدينة القديمة", "نقل مكيف بمرشد سياحي"],
    img: destTripoli,
    accent: "from-teal-500/40 to-primary/40",
  },
  {
    id: "weekly",
    tag: "رحلات متعددة الأيام",
    title: "أسبوع كامل بين معالم ليبيا",
    desc: "برنامج متكامل لمدة ٥ إلى ٧ أيام يشمل الإقامة والتنقل بين طرابلس، غدامس، أوباري، وأكاكوس.",
    price: "من 2,400 د.ل / للشخص",
    duration: "من 5 إلى 7 أيام",
    features: ["إقامة فندقية", "٣ وجبات يومياً", "دليل مقيم", "برنامج مرن"],
    img: destGhadames,
    accent: "from-[#F59E0B]/30 to-[#D96B27]/30",
  },
  {
    id: "private",
    tag: "رحلات خاصة",
    title: "رحلتك على مقاسك",
    desc: "خطط رحلة خاصة بك مع سائق ومرشد مخصص — اختر الوجهات، المدة، وأسلوب السفر الذي يناسبك.",
    price: "حسب الطلب",
    duration: "مرونة كاملة",
    features: ["مسار مخصص", "سيارة خاصة", "مرشد مخصص", "دعم 24/7"],
    img: privateTripImg,
    accent: "from-[#F59E0B]/40 via-[#D96B27]/20 to-transparent",
  },
];

function TripTypes() {
  const [active, setActive] = useState("daily");
  const { language } = useLanguage();
  const tripTypesData = getTripTypesData(language);
  const current = tripTypesData.find((t) => t.id === active)!;

  return (
    <section id="trip-types" className="py-20 md:py-28 bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={language === 'ar' ? "أنواع الرحلات" : "Trip Types"}
          title={language === 'ar' ? "اختر رحلتك المثالية" : "Choose Your Ideal Trip"}
          desc={language === 'ar' ? "رحلات يومية سريعة، برامج متعددة الأيام شاملة، أو رحلات خاصة مصممة لك." : "Quick daily trips, comprehensive weekly programs, or private trips tailored for you."}
        />

        <div className="mt-10 flex flex-wrap justify-center gap-2">
          {tripTypesData.map((t) => (
            <button
              key={t.id}
              onClick={() => setActive(t.id)}
              className={`px-6 py-3 rounded-full text-sm font-black transition duration-200 ${
                active === t.id
                  ? "bg-[#00736F] text-white shadow-lg scale-105"
                  : "bg-white text-foreground border border-border hover:border-teal-500 hover:text-teal-700"
              }`}
            >
              {t.tag}
            </button>
          ))}
        </div>

        <Reveal>
          <div className="mt-10 grid lg:grid-cols-2 gap-8 items-center bg-gradient-sand rounded-[2.5rem] overflow-hidden shadow-card">
            <div className="relative h-72 lg:h-[480px] overflow-hidden">
              <img loading="lazy" decoding="async" src={current.img} alt={current.title} className="absolute inset-0 w-full h-full object-cover animate-zoom-slow" />
              <div className="absolute inset-0 bg-black/10" />
              <div className="absolute bottom-6 right-6 px-4 py-2 rounded-full bg-white/95 backdrop-blur text-primary font-black text-sm">
                {current.tag}
              </div>
            </div>
            <div className="p-8 lg:p-12">
              <h3 className="text-2xl md:text-3xl font-black tracking-tight text-foreground leading-tight">{current.title}</h3>
              <p className="mt-4 text-muted-foreground text-base leading-relaxed">{current.desc}</p>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl bg-orange-50 border border-orange-200">
                  <div className="text-xs text-orange-600 font-bold">{language === 'ar' ? "السعر" : "Price"}</div>
                  <div className="font-black text-orange-600 mt-1">{current.price}</div>
                </div>
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200">
                  <div className="text-xs text-amber-700 font-bold">{language === 'ar' ? "المدة" : "Duration"}</div>
                  <div className="font-black text-foreground mt-1">{current.duration}</div>
                </div>
              </div>
              <ul className="mt-5 grid grid-cols-2 gap-2">
                {current.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-foreground font-semibold">
                    <span className="w-5 h-5 rounded-full bg-gold text-gold-foreground grid place-items-center text-[11px] font-black">✓</span>
                    {f}
                  </li>
                ))}
              </ul>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/trips"
                  className="px-6 py-3 rounded-xl border border-border bg-white text-foreground font-bold hover:border-primary transition"
                >
                  {language === 'ar' ? "عرض التفاصيل" : "View Details"}
                </Link>
              </div>

            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// How a trip works on Delni, in the three steps the system really follows
function HowItWorks() {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const ease = { transitionTimingFunction: "var(--ease-out)" };
  const steps = [
    { icon: Ticket, title: isAr ? "احجز رحلتك" : "Book your trip", text: isAr ? "اختر الرحلة وعدد المقاعد، ويصلك رقم تذكرتك فوراً." : "Choose a trip and seats; your ticket number arrives at once." },
    { icon: Banknote, title: isAr ? "ادفع في المكتب" : "Pay at the office", text: isAr ? "سدّد المبلغ نقداً، ويؤكد الموظف الدفع برقم تذكرتك." : "Pay in cash; the staff confirm it with your ticket number." },
    { icon: BusFront, title: isAr ? "انطلق مع المرشد" : "Set off with your guide", text: isAr ? "في موعد الرحلة تنطلق من مكتب الشركة." : "On the trip day you set off from the office." },
  ];

  return (
    <section className="relative py-20 md:py-28 bg-gradient-sand overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute -top-32 start-1/4 w-96 h-96 rounded-full bg-[#00736F]/[0.06] blur-3xl" />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-black tracking-tight text-foreground leading-tight">
              {isAr ? "رحلتك في " : "Your trip in "}
              <span className="text-gradient-sea">{isAr ? "ثلاث خطوات" : "three steps"}</span>
            </h2>
          </div>
        </Reveal>

        <ol className="relative mt-14 grid md:grid-cols-3 gap-6 md:gap-8">
          <div aria-hidden className="hidden md:block absolute top-11 start-[17%] end-[17%] border-t-2 border-dashed border-[#00736F]/20" />
          {steps.map((st, k) => (
            <Reveal key={st.title} delay={k * 60}>
              <li
                className="group relative h-full text-center p-7 pt-0 rounded-3xl transition-[transform] duration-200 hover:-translate-y-1"
                style={ease}
              >
                <div className="relative mx-auto w-[88px] h-[88px]">
                  <div className="absolute inset-0 rounded-full bg-white shadow-card ring-8 ring-[#F8F5EF] transition-transform duration-200 group-hover:scale-105" style={ease} />
                  <div className="relative w-full h-full grid place-items-center text-[#00736F]"><st.icon className="w-9 h-9" strokeWidth={1.75} aria-hidden /></div>
                  <span className="absolute -top-1 -end-1 w-8 h-8 rounded-full bg-[#00736F] text-white text-sm font-black grid place-items-center shadow-md ring-4 ring-[#F8F5EF]">{k + 1}</span>
                </div>
                <h3 className="mt-6 text-lg font-black text-foreground">{st.title}</h3>
                <p className="mt-2 text-muted-foreground leading-relaxed">{st.text}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Places() {
  const { language } = useLanguage();
  const places = getPlaces(language);
  const modals = useModals();

  return (
    <section id="places" className="py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={language === 'ar' ? "الأماكن السياحية" : "Tourist Attractions"}
          title={language === 'ar' ? "معالم ليبيا الخالدة" : "Timeless Landmarks of Libya"}
          desc={language === 'ar' ? "جولة بصرية بين أهم المعالم الأثرية والطبيعية — تعرّف قبل أن تزور." : "A visual tour among the most key historical and natural landmarks — discover before you visit."}
        />

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {places.map((p, i) => (
            <Reveal key={p.name} delay={i * 70}>
              <article className="group relative bg-white rounded-3xl overflow-hidden shadow-soft hover:shadow-card transition h-full flex flex-col">
                <div className="relative h-56 overflow-hidden">
                  <img src={p.img} alt={p.name} loading="lazy" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-gold text-gold-foreground text-[11px] font-black">
                    {p.tag}
                  </div>
                  <div className="absolute bottom-3 right-4 text-white">
                    <div className="text-xs opacity-80 flex items-center gap-1">
                      <Icon.Pin className="w-3 h-3" /> {p.city}
                    </div>
                    <h3 className="text-lg font-black">{p.name}</h3>
                  </div>
                </div>
                <div className="p-5 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] text-muted-foreground">{language === 'ar' ? "النوع" : "Type"}</div>
                    <div className="font-black text-sm text-foreground">{p.type}</div>
                  </div>
                  {(p as any).hasTrips ? (
                    <button
                      onClick={() => modals.openSchedule("daily", (p as any).schedules, p.name)}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-lg text-white bg-primary hover:bg-primary/90 text-xs font-black transition"
                    >
                      {language === 'ar' ? "عرض الرحلات" : "View Trips"}
                      <Icon.Chevron className="w-3.5 h-3.5 rotate-180" />
                    </button>
                  ) : (
                    <button
                      onClick={() => modals.openPrivate()}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-lg text-primary bg-accent hover:bg-primary hover:text-white text-xs font-black transition border border-primary/20"
                    >
                      {language === 'ar' ? "طلب رحلة خاصة" : "Request Private Trip"}
                      <Icon.Chevron className="w-3.5 h-3.5 rotate-180" />
                    </button>
                  )}

                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Restaurants & Cafes (view-only) ---------- */
function RestaurantsCafes() {
  const { language } = useLanguage();
  const modals = useModals();
  const restaurants: any[] = [];

  return (

    <section id="restaurants" className="py-20 md:py-28 bg-accent/40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={language === 'ar' ? "ذوق ليبيا" : "Taste of Libya"}
          title={language === 'ar' ? "مطاعم ومقاهي مختارة" : "Selected Restaurants & Cafes"}
          desc={language === 'ar' ? "أفضل الوجهات لتذوق نكهات ليبيا الأصيلة — العرض هنا للتعريف فقط، والحجز يتم مباشرة مع المكان." : "Top destinations to taste authentic Libyan flavors — shown here for informational purposes only, booking is done directly with the place."}
        />
        <div className="mt-6 flex justify-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-primary/20 text-primary text-xs font-black">
            <Icon.Shield className="w-4 h-4" />
            {language === 'ar' ? "المطاعم والمقاهي غير قابلة للحجز عبر المنصة — للعرض فقط" : "Restaurants and cafes are not bookable via the platform — for display only"}
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {restaurants.map((r, i) => (
            <Reveal key={r.name} delay={i * 80}>
              <article className="group bg-white rounded-3xl overflow-hidden shadow-soft hover:shadow-card transition h-full flex flex-col">
                <div className="relative h-44 overflow-hidden">
                  <img src={r.img} alt={r.name} loading="lazy" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110" />
                  <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-white/95 backdrop-blur text-[11px] font-black text-primary">
                    {r.price}
                  </div>
                  <div className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-gold text-gold-foreground text-[11px] font-black">
                    <Icon.Star className="w-3 h-3" />
                    {r.rating}
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <Icon.Pin className="w-3 h-3" /> {r.city}
                  </div>
                  <h3 className="font-black text-foreground mt-1">{r.name}</h3>
                  <div className="text-xs text-muted-foreground mt-1">{r.cuisine}</div>
                  <button
                    onClick={() => modals.openDetails({
                      title: r.name,
                      subtitle: `${r.city} · ${r.cuisine}`,
                      image: r.img,
                      description: language === 'ar' ? `${r.name} — أحد أفضل الأماكن لتجربة نكهات ${r.cuisine}. للعرض فقط والحجز يتم مباشرة مع المكان.` : `${r.name} — One of the best places to experience ${r.cuisine} flavors. For display only, booking is direct.`,
                      bookable: false,
                      info: [
                        { label: language === 'ar' ? "المدينة" : "City", value: r.city },
                        { label: language === 'ar' ? "المطبخ" : "Cuisine", value: r.cuisine },
                        { label: language === 'ar' ? "الأسعار" : "Prices", value: r.price },
                        { label: language === 'ar' ? "التقييم" : "Rating", value: `${r.rating} / 5` },
                      ],
                    })}
                    className="mt-auto pt-3 text-primary text-xs font-black inline-flex items-center gap-1 group-hover:gap-2 transition"
                  >
                    {language === 'ar' ? "عرض التفاصيل" : "View Details"}
                    <Icon.Chevron className="w-3.5 h-3.5 rotate-180" />
                  </button>

                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}