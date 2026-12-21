import { DiscountWelcome } from "@/components/DiscountWelcome";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState, useRef, useEffect } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { useLanguage } from "@/lib/i18n";
import { HeroSlideshow } from "@/components/HeroSlideshow";
import { RestaurantDetailsModal } from "@/components/RestaurantDetailsModal";
import { restaurantBranches, branchesByDistance, type Branch } from "@/lib/branches";
import { NearbyPromoAds } from "@/components/NearbyPromoAds";
import { apiGetRestaurants } from "@/lib/api";
import { Search, MapPin, X, UtensilsCrossed, Clock, Heart, Phone, ChevronLeft, SearchX, ArrowUpDown, LocateFixed, BadgePercent, Star, Loader2, Store, Navigation } from "lucide-react";
import { FavoriteButton } from "@/components/FavoriteButton";
import { formatDistance, orderByDistance, useNearby, LIBYA_CITIES } from "@/lib/nearby";

import { AppIcon } from "@/components/AppIcon";
export const Route = createFileRoute("/restaurants")({
  head: () => ({
    meta: [
      { title: "المطاعم والمقاهي في ليبيا | منصة دلّني" },
      { name: "description", content: "اكتشف أفضل المطاعم والمقاهي في ليبيا مع دليل المأكولات والتقييمات المعتمدة." },
    ],
  }),
  component: RestaurantsPage,
});

type Restaurant = {
  id: string;
  name: string;
  category: "seafood" | "traditional" | "fastfood" | "cafe";
  type: string;
  city: string;
  address: string;
  phone: string;
  mapsQuery: string;
  rating: number;
  ratingWord: string;
  reviewsCount: number;
  priceRange: string;
  hours: string;
  specialty: string;
  photos: string[];
  signatureDishes: string[];
  features: string[];
  description?: string;
  discountPct?: number;
  partnership_status?: string;
  whatsapp?: string;
  contract_start_date?: string;
  contract_end_date?: string;
  branches: Branch[];
};

function getRestaurants(): Restaurant[] { return []; }

/* ============================================================ */
/* DEDICATED FULL DETAILS VIEW FOR RESTAURANTS & CAFES          */
/* ============================================================ */
/* ============================================================ */
/* DEDICATED FULL DETAILS VIEW FOR RESTAURANTS & CAFES          */
/* ============================================================ */
const CATEGORY_DEFAULT_PHOTOS: Record<string, string[]> = {
  seafood: [
    "/assets/ai_food.jpg",
    "/assets/dest-harbor-coast.jpg",
    "/assets/dest-tripoli-harbor.jpg",
    "/assets/dest-leptis-coast.jpg",
    "/assets/dest-sabratha-coast.jpg",
  ],
  traditional: [
    "/assets/restaurant-libya.jpg",
    "/assets/dest-tripoli-medina.jpg",
    "/assets/dest-tripoli-old-city.jpg",
    "/assets/cafe-libya.jpg",
    "/assets/dest-ghadames-oasis.jpg",
  ],
  fastfood: [
    "/assets/ai_food.jpg",
    "/assets/restaurant-libya.jpg",
    "/assets/cafe-libya.jpg",
    "/assets/dest-tripoli-medina.jpg",
    "/assets/dest-harbor-coast.jpg",
  ],
  cafe: [
    "/assets/cafe-libya.jpg",
    "/assets/dest-tripoli-medina.jpg",
    "/assets/dest-tripoli-old-city.jpg",
    "/assets/restaurant-libya.jpg",
    "/assets/ai_food.jpg",
  ],
};

const RESTAURANT_DESCRIPTIONS: Record<string, string> = {
  "REST-001":
    "يقع مطعم السراي القديم في قلب المدينة القديمة بطرابلس بجوار السرايا الحمراء وأزقة الحرف التقليدية. يقدم تجربة طعام ليبية عريقة تمتد لأجيال، حيث تُطهى أطباق الكسكسي بالبصلة والمبطن والشربة الطرابلسية في أوانٍ فخارية تقليدية باستخدام زيت الزيتون واللحم الوطني، وسط ديكورات أندلسية وأجواء عائلية راقية.",
  "REST-002":
    "يُعد مقهى ومطعم الأندلس البحري من أبرز معالم الضيافة الساحلية في بنغازي على طريق الكورنيش. يطل مباشرة على البحر المتوسط ويتميز بتقديم أرقى أطباق الأسماك الطازجة من صيد الفجر (الوقار، الدندوش، القاروص، والجمبري المشوي) مع تشكيلة مقبلات بحرية ومشروبات منعشة وسط نسائم البحر.",
  "REST-003":
    "يتربع مطعم ومشاوي الجبل الأخضر في أحضان الطبيعة الجبلية الساحرة بشحات بالقرب من آثار قورينا الإغريقية. يشتهر بمشاوي الحولي البرقاوي على الفحم المتبل بأعشاب الجبل العطرية، مصحوباً بالخبز الساخن من التنور وشربة الأعشاب البرية، في جلسات خارجية مطلة على الغابات والوديان.",
  "REST-004":
    "واحة كرم وضيافة صحراوية في أزقة مدينة غدامس العتيقة (لؤلؤة الصحراء). يستقبل المطعم زواره بجلسات أرضية مريحة مفروشة بالسجاد الحريري والوسائد التراثية، ويقدم أطباق البازين باللحم الوطني والفتات الغدامسي والتمر الفاخر، مع طقوس شاي بدوية أصيلة بالرغوة الغنية.",
  "REST-005":
    "موقع بحري استثنائي على شاطئ الخمس بالقرب من لبدة الكبرى، يقدم أشهى أطباق السمك المشوي والمقلي صيد اليوم مع أرز الخلطة بالمكسرات وحساء ثمار البحر، ويعتبر المحطة المثالية للراحة وتناول وجبة فاخرة لزوار آثار لبدة الكبرى.",
  "REST-006":
    "في ميناء طرابلس البحري، يقدم مطعم مرسى الصيادين تجربة فريدة لاختيار الأسماك الطازجة صيد الفجر بالوزن وطهيها فوراً على الفحم أو القلي الذهبي المقرمش، مصحوبة بشوربة ثمار البحر الفاخرة وسلطة الكلماري وجلسات تشرف على حركة زوارق الصيد.",
  "REST-007":
    "وجهة عصرية لعشاق السماش برجر والدجاج الكرانشي في طرابلس بالنوفليين. لحوم وطنية طازجة 100% يومياً مع بطاطا لوديد بالجبن وصلصات الترافل والبافلو الخاصة، في بيئة شبابية وعائلية مريحة وخدمة سريعة وسفري.",
  "REST-008":
    "أحد أشهر مطاعم الوجبات السريعة والشاورما في شارع فينيسيا الحيوي ببنغازي. يتميز بالشاورما العربي بخبز الصاج الطازج مع البطاطا المقرمشة والثومية الأصلية، إلى جانب ساندوتشات الزنجر والبرجر والوجبات السريعة.",
  "REST-009":
    "أحد أعرق وأجمل المقاهي التاريخية في أزقة طرابلس القديمة. أجواء أندلسية أصيلة تفوح بعبق الشاي الأخضر الرغوي باللوز المحمص والقهوة التركية، مع تشكيلة من الحلويات الشرقية والمقروض بالعسل والتمر في زنقة الفندق التاريخية.",
  "REST-010":
    "مقهى راقٍ ومتخصص في القهوة المختصة والحلويات الفاخرة بشارع فينيسيا في بنغازي. يقدم مشروبات قهوة V60 المقطرة وفلات وايت من حبوب بن أثيوبية وكولومبية منتقاة، مع كيكة سان سيباستيان وجلسات هادئة ملائمة للعمل والقراءة.",
};

function RestaurantDetailsView({
  restaurant,
  onBack,
}: {
  restaurant: Restaurant;
  onBack: () => void;
}) {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";
  const [activePhoto, setActivePhoto] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "features" | "location">("overview");

  // Scroll to top on mount
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  // Guarantee distinct curated photos matching the restaurant's cuisine
  const fallbackPhotos = CATEGORY_DEFAULT_PHOTOS[restaurant.category] || CATEGORY_DEFAULT_PHOTOS.traditional;
  const rawPhotos = restaurant.photos && restaurant.photos.length > 0 ? restaurant.photos : [];
  const uniquePhotos = Array.from(new Set([...rawPhotos, ...fallbackPhotos, "/assets/cafe-libya.jpg"]));
  const photos = uniquePhotos.slice(0, 4);

  const photoCaptions = [
    { title: isAr ? "الأطباق الرئيسية والأجواء" : "Main Dishes & Ambiance", icon: <AppIcon name="food" /> },
    { title: isAr ? "الجلسات والديكور الداخلي" : "Seating & Interior Décor", icon: <AppIcon name="sofa" /> },
    { title: isAr ? "الضيافة والحلويات والمشروبات" : "Beverages & Traditional Tea", icon: <AppIcon name="coffee" /> },
    { title: isAr ? "الواجهة والموقع الخارجي" : "Exterior & Surroundings", icon: <AppIcon name="sparkles" /> },
  ];

  const description =
    RESTAURANT_DESCRIPTIONS[restaurant.id] ||
    (isAr
      ? `يقدم ${restaurant.name} تجربة طعام استثنائية في قلب ${restaurant.city}، حيث تجتمع معايير الجودة والضيافة الأصيلة مع باقة من أشهى المأكولات والمشروبات المحضرة من مكونات طازجة يومياً لرواد منصة دلّني.`
      : `${restaurant.name} provides an exceptional dining experience in ${restaurant.city} with fresh local culinary traditions.`);

  const nextPhoto = () => setActivePhoto((prev) => (prev + 1) % photos.length);
  const prevPhoto = () => setActivePhoto((prev) => (prev - 1 + photos.length) % photos.length);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans selection:bg-[#D96B27] selection:text-white" dir={dir}>
      {/* ── 1. LUXURY TOP FLOATING NAVIGATION ── */}
      <div className="bg-slate-950/80 backdrop-blur-xl border-b border-white/10 sticky top-0 z-40 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="group inline-flex items-center gap-2.5 text-slate-300 hover:text-white text-xs sm:text-sm font-black transition cursor-pointer bg-white/5 hover:bg-white/10 px-4 py-2 rounded-2xl border border-white/10"
          >
            <span className="w-6 h-6 rounded-full bg-white/10 group-hover:bg-[#D96B27] flex items-center justify-center text-xs text-white transition-colors">
              {dir === "rtl" ? "→" : "←"}
            </span>
            <span>{isAr ? "العودة إلى قائمة المطاعم والمقاهي" : "Back to Restaurants"}</span>
          </button>

          {/* Breadcrumb pills */}
          <div className="hidden lg:flex items-center gap-2 text-xs text-slate-400 font-bold">
            <span className="text-slate-500">{isAr ? "الرئيسية" : "Home"}</span>
            <span className="text-slate-700">/</span>
            <span className="text-slate-500">{isAr ? "المطاعم والمقاهي" : "Restaurants"}</span>
            <span className="text-slate-700">/</span>
            <span className="text-amber-400 font-black truncate max-w-[220px]">{restaurant.name}</span>
          </div>

          {/* VIP Perk Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-300 text-xs font-black shadow-lg">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>{isAr ? "خصم 20% لرواد منصة دلّني" : "20% Delni Guest Perk"}</span>
          </div>
        </div>
      </div>

      {/* ── 2. HERO IDENTITY & CINEMA STAGE CONTAINER ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-24">

        {/* Luxury Hero Header Bar */}
        <div className="relative overflow-hidden rounded-3xl bg-slate-800/90 border border-white/15 p-6 sm:p-8 shadow-md backdrop-blur-xl">
          <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 -mb-8 -ml-8 w-64 h-64 bg-orange-600/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-black">
                {/* Type Pill */}
                <span className="px-3 py-1 rounded-xl bg-orange-500/20 border border-orange-400/30 text-orange-300 font-black flex items-center gap-1.5 shadow-xs">
                  <span><AppIcon name="food" /></span>
                  <span>{restaurant.type}</span>
                </span>

                {/* Verified Partner */}
                <span className="px-3 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 font-black flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>✓ {isAr ? "مطعم معتمد في دلّني" : "Verified Delni Partner"}</span>
                </span>

                {/* City Tag */}
                <span className="px-3 py-1 rounded-xl bg-white/10 border border-white/15 text-slate-200 font-black">
                  <AppIcon name="pin" /> {restaurant.city}
                </span>

                {/* Hours Tag */}
                <span className="px-3 py-1 rounded-xl bg-white/5 border border-white/10 text-slate-400 font-bold">
                  <AppIcon name="clock" /> {restaurant.hours}
                </span>
              </div>

              <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight drop-shadow-md">
                {restaurant.name}
              </h1>

              <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-300 font-semibold">
                <span className="flex items-center gap-1 text-slate-400">
                  <span><AppIcon name="pin" /></span>
                  <span>{restaurant.address}</span>
                </span>
                <span className="text-slate-600">•</span>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    restaurant.mapsQuery || `${restaurant.name} ${restaurant.city}`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-amber-400 hover:text-amber-300 underline font-black inline-flex items-center gap-1 transition-colors"
                >
                  <span>{isAr ? "عرض الموقع في خرائط Google ↗" : "View Map on Google ↗"}</span>
                </a>
              </div>
            </div>

            {/* Rating Box & Gourmet Score */}
            <div className="flex items-center gap-3 shrink-0 self-start lg:self-auto bg-white/5 border border-white/15 p-4 rounded-3xl backdrop-blur-xl shadow-md">
              <div className="text-right">
                <div className="text-sm font-black text-white">{restaurant.rating > 0 ? (restaurant.ratingWord || (isAr ? "تقييم معتمد" : "Verified")) : (isAr ? "مكان معتمد جديد" : "Newly Verified")}</div>
                <div className="text-xs text-slate-400 font-bold">{restaurant.reviewsCount > 0 ? `${restaurant.reviewsCount} ${isAr ? "تقييم زائر معتمد" : "verified reviews"}` : (isAr ? "لا توجد تقييمات بعد" : "No reviews yet")}</div>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-[#D96B27] text-white flex flex-col items-center justify-center font-black shrink-0 shadow-lg ring-2 ring-white/20">
                <span className="text-lg leading-tight font-black">{restaurant.rating > 0 ? restaurant.rating : "—"}</span>
                <span className="text-[11px] text-amber-200 font-bold">{restaurant.rating > 0 ? (isAr ? "من 5" : "/5") : (isAr ? "جديد" : "New")}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── 3. BENTO PHOTO SHOWCASE & LIGHTBOX PREVIEW ── */}
        <div className="space-y-4">

          {/* Main Photo Gallery Bento Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">

            {/* Featured Hero Photo (8 cols) */}
            <div className="lg:col-span-8 relative h-[360px] sm:h-[460px] md:h-[500px] rounded-3xl overflow-hidden bg-slate-950 border border-white/15 shadow-md group cursor-pointer"
              onClick={() => setLightboxOpen(true)}
            >
              <img
                src={photos[activePhoto]}
                alt={restaurant.name}
                key={activePhoto}
                className="w-full h-full object-cover transition duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/30 pointer-events-none" />

              {/* Top Bar Badges */}
              <div className="absolute top-4 right-4 left-4 z-20 flex items-center justify-between pointer-events-none">
                <div className="flex items-center gap-2 pointer-events-auto">
                  <span className="bg-black/70 backdrop-blur-md text-white text-xs font-black px-3.5 py-1.5 rounded-full border border-white/20 shadow-lg flex items-center gap-1.5">
                    <span>{photoCaptions[activePhoto]?.icon || <AppIcon name="food" />}</span>
                    <span>{photoCaptions[activePhoto]?.title || (isAr ? `صورة ${activePhoto + 1}` : `Photo ${activePhoto + 1}`)}</span>
                  </span>
                  <span className="hidden sm:inline-flex bg-white/20 backdrop-blur-md text-white text-[11px] font-bold px-2.5 py-1 rounded-full border border-white/20">
                    4K Gourmet HD
                  </span>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxOpen(true);
                  }}
                  className="pointer-events-auto bg-white/90 hover:bg-white text-slate-900 text-xs font-black px-3.5 py-1.5 rounded-full shadow-md transition hover:scale-105 active:scale-95 flex items-center gap-1.5 cursor-pointer"
                >
                  <span><AppIcon name="search" /></span>
                  <span>{isAr ? "تكبير واستعراض الشاشة الكاملة" : "Expand Fullscreen"}</span>
                </button>
              </div>

              {/* Nav Chevrons */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  prevPhoto();
                }}
                className="absolute top-1/2 -translate-y-1/2 right-4 z-20 w-12 h-12 rounded-full bg-black/60 hover:bg-black/90 text-white border border-white/20 shadow-md flex items-center justify-center font-black text-xl transition hover:scale-110 active:scale-95 cursor-pointer backdrop-blur-md"
                title={isAr ? "الصورة السابقة" : "Previous photo"}
              >
                {dir === "rtl" ? "→" : "←"}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  nextPhoto();
                }}
                className="absolute top-1/2 -translate-y-1/2 left-4 z-20 w-12 h-12 rounded-full bg-black/60 hover:bg-black/90 text-white border border-white/20 shadow-md flex items-center justify-center font-black text-xl transition hover:scale-110 active:scale-95 cursor-pointer backdrop-blur-md"
                title={isAr ? "الصورة التالية" : "Next photo"}
              >
                {dir === "rtl" ? "←" : "→"}
              </button>

              {/* Bottom Info Bar */}
              <div className="absolute bottom-4 right-4 left-4 z-20 flex flex-wrap items-center justify-between gap-3 text-white">
                <div className="text-xs sm:text-sm font-black drop-shadow-lg flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{restaurant.name} — {restaurant.specialty}</span>
                </div>

                {/* Dots indicator */}
                <div className="flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/20">
                  {photos.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActivePhoto(idx);
                      }}
                      className={`h-2 rounded-full transition cursor-pointer ${
                        activePhoto === idx ? "w-6 bg-amber-400" : "w-2 bg-white/40 hover:bg-white/70"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* 3 Secondary Stacked Bento Tiles (4 cols on desktop) */}
            <div className="lg:col-span-4 grid grid-cols-3 lg:grid-cols-1 gap-3">
              {photos.map((p, idx) => {
                const isSelected = activePhoto === idx;
                return (
                  <div
                    key={idx}
                    onClick={() => setActivePhoto(idx)}
                    className={`relative h-28 sm:h-36 lg:h-[155px] rounded-3xl overflow-hidden cursor-pointer group transition duration-300 bg-slate-950 border ${
                      isSelected
                        ? "border-amber-400 ring-2 ring-amber-400/50 scale-[1.02] shadow-md"
                        : "border-white/10 hover:border-white/40 opacity-80 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={p}
                      alt=""
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />

                    {/* Badge & Label */}
                    <div className="absolute bottom-2.5 right-3 left-3 z-10 flex items-center justify-between text-white">
                      <div className="text-[11px] sm:text-xs font-black truncate drop-shadow-md flex items-center gap-1">
                        <span>{photoCaptions[idx]?.icon || <AppIcon name="food" />}</span>
                        <span>{photoCaptions[idx]?.title || `صورة ${idx + 1}`}</span>
                      </div>
                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center text-xs font-black shadow-lg">
                          ✓
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

          </div>

          {/* Quick Category Selector Pills */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {photoCaptions.map((cap, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActivePhoto(idx)}
                className={`px-4 py-2 rounded-2xl text-xs font-black transition flex items-center gap-2 cursor-pointer border ${
                  activePhoto === idx
                    ? "bg-[#D96B27] text-white border-amber-400/40 shadow-lg scale-102"
                    : "bg-white/5 hover:bg-white/10 text-slate-300 border-white/10"
                }`}
              >
                <span>{cap.icon}</span>
                <span>{cap.title}</span>
              </button>
            ))}
          </div>
        </div>

        {/* ── 4. TWO-COLUMN BENTO CONTENT & VIP CONCIERGE ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* Main Column (8 cols) */}
          <div className="lg:col-span-8 space-y-6">

            {/* Interactive Tab Navigator */}
            <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl">
              {[
                { id: "overview", label: isAr ? "نبذة وتجربة التذوق" : "Culinary Story", icon: <AppIcon name="food" /> },
                { id: "features", label: isAr ? "الأجواء والجلسات" : "Atmosphere", icon: <AppIcon name="star" /> },
                { id: "location", label: isAr ? "الموقع والمواعيد" : "Hours & Map", icon: <AppIcon name="pin" /> },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    activeTab === tab.id
                      ? "bg-[#D96B27] text-white shadow-md border border-amber-400/30"
                      : "text-slate-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <span>{tab.icon}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              ))}
            </div>

            {/* A. Overview & Heritage */}
            {activeTab === "overview" && (
              <div className="rounded-3xl bg-slate-800/60 border border-white/10 p-6 sm:p-8 space-y-4 backdrop-blur-xl animate-in fade-in duration-300 shadow-md">
                <div className="flex items-center gap-2.5 text-amber-400 font-black text-lg sm:text-xl">
                  <span><AppIcon name="food" /></span>
                  <h2>{isAr ? "نبذة عن المطعم وفلسفة الطهي" : "About the Dining Experience"}</h2>
                </div>
                <p className="text-slate-300 text-sm sm:text-base leading-relaxed font-normal">
                  {description}
                </p>

                {/* Real Database Attributes: Order Type & Specialty */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-white/10">
                  <div className="flex items-center gap-3 p-4 rounded-2xl bg-white/5 border border-white/10">
                    <span className="text-2xl"><AppIcon name="beef" /></span>
                    <div>
                      <div className="text-[11px] font-bold text-slate-400">{isAr ? "نوع وتصنيف المأكولات:" : "Cuisine / Order Type:"}</div>
                      <div className="text-sm font-black text-amber-300">{restaurant.type}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-4 rounded-2xl bg-white/5 border border-white/10">
                    <span className="text-2xl"><AppIcon name="flame" /></span>
                    <div>
                      <div className="text-[11px] font-bold text-slate-400">{isAr ? "التخصص والطلب الأكثر طلباً:" : "Primary Specialty:"}</div>
                      <div className="text-sm font-black text-[#D96B27]">{restaurant.specialty}</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* C. Atmosphere & Seating */}
            {activeTab === "features" && (
              <div className="rounded-3xl bg-slate-800/60 border border-white/10 p-6 sm:p-8 space-y-5 backdrop-blur-xl animate-in fade-in duration-300 shadow-md">
                <div className="flex items-center gap-2.5 text-amber-400 font-black text-lg sm:text-xl">
                  <span><AppIcon name="star" /></span>
                  <h2>{isAr ? "المميزات وتجهيزات الجلسات" : "Dining Atmosphere & Amenities"}</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {restaurant.features.map((f, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-2xl bg-white/5 hover:bg-white/10 transition-colors border border-white/10 flex items-center gap-3.5"
                    >
                      <span className="w-6 h-6 rounded-full bg-emerald-400/20 text-emerald-300 flex items-center justify-center font-black text-xs shrink-0">
                        ✓
                      </span>
                      <span className="font-bold text-sm text-slate-200">{f}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* D. Location & Timings */}
            {activeTab === "location" && (
              <div className="rounded-3xl bg-slate-800/60 border border-white/10 p-6 sm:p-8 space-y-5 backdrop-blur-xl animate-in fade-in duration-300 shadow-md">
                <div className="flex items-center gap-2.5 text-amber-400 font-black text-lg sm:text-xl">
                  <span><AppIcon name="pin" /></span>
                  <h2>{isAr ? "الموقع الجغرافي وساعات العمل" : "Location & Operating Hours"}</h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs sm:text-sm">
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
                    <div className="text-slate-400 font-bold flex items-center gap-1.5">
                      <span><AppIcon name="clock" /></span>
                      <span>{isAr ? "ساعات العمل اليومية:" : "Daily Hours:"}</span>
                    </div>
                    <div className="font-black text-white text-base">{restaurant.hours}</div>
                  </div>
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
                    <div className="text-slate-400 font-bold flex items-center gap-1.5">
                      <span><AppIcon name="idea" /></span>
                      <span>{isAr ? "أفضل أوقات الزيارة:" : "Best Visiting Time:"}</span>
                    </div>
                    <div className="font-black text-amber-300">
                      {restaurant.category === "cafe"
                        ? (isAr ? "بعد العصر وفترات المساء الهادئة" : "Late afternoon & evening")
                        : (isAr ? "الغداء 01:00م - 04:00م / العشاء بعد 08:30م" : "Lunch 1-4 PM / Dinner after 8:30 PM")}
                    </div>
                  </div>
                </div>

                {/* Map Action Box */}
                <div className="p-5 rounded-2xl bg-amber-950/40 border border-amber-400/30 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="space-y-1 text-right w-full sm:w-auto">
                    <div className="text-sm font-black text-white flex items-center gap-2">
                      <span><AppIcon name="map" /></span>
                      <span>{isAr ? "الوصول عبر خرائط Google" : "Google Maps Navigation"}</span>
                    </div>
                    <div className="text-xs text-slate-400 font-medium">
                      {restaurant.address}
                    </div>
                  </div>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      restaurant.mapsQuery || `${restaurant.name} ${restaurant.city}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition shadow-lg text-center"
                  >
                    {isAr ? "فتح الموقع في خرائط Google ↗" : "Open Google Maps ↗"}
                  </a>
                </div>
              </div>
            )}

          </div>

          {/* Sticky Sidebar Column (4 cols) (ZERO PRICES - GOURMET CONCIERGE) */}
          <div className="lg:col-span-4 sticky top-20 space-y-4">

            {/* VIP Dallani Pass Card */}
            <div className="relative overflow-hidden rounded-3xl bg-amber-500/20 border border-amber-400/30 p-6 shadow-md backdrop-blur-xl space-y-5">
              <div className="absolute top-0 right-0 -mt-6 -mr-6 w-32 h-32 bg-amber-400/20 rounded-full blur-2xl pointer-events-none" />

              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-xs font-black border border-amber-400/30">
                  <span><AppIcon name="tag" /></span>
                  <span>{isAr ? "ضيافة خاصة لرواد دلّني" : "Exclusive Delni Perk"}</span>
                </div>
                <div className="text-xl sm:text-2xl font-black text-white">
                  {(restaurant.discountPct ?? 0) > 0
                    ? (isAr ? `خصم ${restaurant.discountPct}% لرواد دلّني` : `${restaurant.discountPct}% off for Delni visitors`)
                    : (isAr ? "تواصل مباشرة مع المطعم" : "Contact the restaurant directly")}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed font-medium">
                  {isAr
                    ? "أبلغ المضيف أو أرسل استفسارك لحجز طاولتك موضحاً أنك من رواد (منصة دلّني) للاستفادة من الخصم."
                    : "Mention Delni upon arrival or booking to claim the discount."}
                </p>
              </div>

              {/* Direct Actions */}
              <div className="space-y-3">
                <a
                  href={`tel:${restaurant.phone}`}
                  className="w-full py-3.5 px-4 rounded-2xl bg-teal-600 hover:bg-teal-500 text-white font-black text-xs sm:text-sm transition flex items-center justify-center gap-2.5 shadow-md active:scale-98 cursor-pointer"
                >
                  <span className="text-base"><AppIcon name="phone" /></span>
                  <span>{isAr ? `اتصال مباشر وحجز طاولة (${restaurant.phone})` : `Call Restaurant (${restaurant.phone})`}</span>
                </a>

                <a
                  href={`https://wa.me/218${restaurant.phone.replace(/^0+/, "")}?text=${encodeURIComponent(
                    `مرحباً، أود الاستفسار عن تفاصيل وقائمة الطعام وحجز طاولة لدى ${restaurant.name} عبر منصة دلّني السياحية للاستفادة من خصم الـ 20%.`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs sm:text-sm transition flex items-center justify-center gap-2.5 shadow-md active:scale-98 cursor-pointer"
                >
                  <span className="text-base"><AppIcon name="chat" /></span>
                  <span>{isAr ? "مراسلة واستعلام عبر واتساب" : "WhatsApp Table Reservation"}</span>
                </a>

                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    restaurant.mapsQuery || `${restaurant.name} ${restaurant.city}`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-3 px-4 rounded-2xl bg-white/10 hover:bg-white/20 text-slate-200 font-black text-xs transition flex items-center justify-center gap-2 border border-white/15"
                >
                  <span><AppIcon name="pin" /></span>
                  <span>{isAr ? "عرض الموقع في خرائط Google" : "Open in Google Maps"}</span>
                </a>
              </div>

              {/* Verified Quick Stats */}
              <div className="pt-4 border-t border-white/10 text-xs text-slate-400 space-y-2.5 font-bold">
                <div className="flex items-center justify-between">
                  <span><AppIcon name="food" /> {isAr ? "نوع الجلسات:" : "Seating:"}</span>
                  <span className="text-amber-300 font-black">{isAr ? "عائلية + خاصة + شبابية" : "Family & Private"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span><AppIcon name="card" /> {isAr ? "طرق الدفع:" : "Payment:"}</span>
                  <span className="text-white font-black">{isAr ? "نقداً، بطاقات، سداد، تداول" : "Cash, Cards, Sadad"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span><AppIcon name="car" /> {isAr ? "مواقف السيارات:" : "Parking:"}</span>
                  <span className="text-emerald-400 font-black">{isAr ? "متوفرة ومجانية" : "Free Onsite"}</span>
                </div>
              </div>

            </div>

          </div>

        </div>

      </div>

      {/* ── 5. FULL-SCREEN LIGHTBOX MODAL ── */}
      {lightboxOpen && (
        <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-2xl flex flex-col justify-between p-4 sm:p-6 animate-in fade-in duration-300"
          onClick={() => setLightboxOpen(false)}
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between text-white max-w-7xl mx-auto w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-0.5">
              <h3 className="font-black text-base sm:text-lg">{restaurant.name}</h3>
              <p className="text-xs text-slate-400 font-medium">
                {photoCaptions[activePhoto]?.title} ({activePhoto + 1} / {photos.length})
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center text-xl font-black transition-colors cursor-pointer"
            >
              ✕
            </button>
          </div>

          {/* Main Stage Image */}
          <div className="relative max-w-5xl mx-auto w-full my-auto flex items-center justify-center max-h-[70vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={photos[activePhoto]}
              alt={restaurant.name}
              className="max-h-[70vh] max-w-full rounded-3xl object-contain shadow-md border border-white/20"
            />

            {/* Chevrons */}
            <button
              type="button"
              onClick={prevPhoto}
              className="absolute right-4 w-12 h-12 rounded-full bg-black/70 hover:bg-black text-white border border-white/20 shadow-md flex items-center justify-center font-black text-xl transition cursor-pointer"
            >
              {dir === "rtl" ? "→" : "←"}
            </button>
            <button
              type="button"
              onClick={nextPhoto}
              className="absolute left-4 w-12 h-12 rounded-full bg-black/70 hover:bg-black text-white border border-white/20 shadow-md flex items-center justify-center font-black text-xl transition cursor-pointer"
            >
              {dir === "rtl" ? "←" : "→"}
            </button>
          </div>

          {/* Bottom Thumbnail Strip */}
          <div className="max-w-xl mx-auto w-full flex items-center justify-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            {photos.map((p, idx) => (
              <div
                key={idx}
                onClick={() => setActivePhoto(idx)}
                className={`w-20 h-14 rounded-xl overflow-hidden cursor-pointer border-2 transition ${
                  activePhoto === idx ? "border-amber-400 scale-110 shadow-lg" : "border-white/20 opacity-60 hover:opacity-100"
                }`}
              >
                <img src={p} alt="" className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

function mapAdminRestaurantToPublic(r: any, isAr: boolean): Restaurant {
  // The API sends the table's column names (facility_name, facility_type, phone_number, ...); the older short names are kept as a fallback
  const name = r.facility_name || r.name || "";
  const type = r.facility_type || r.type || "";
  const phone = r.phone_number || r.phone || "";
  let category: "seafood" | "traditional" | "fastfood" | "cafe" = "traditional";
  const typeStr = type.toLowerCase();
  const nameStr = name.toLowerCase();

  if (typeStr.includes("بحر") || nameStr.includes("بحر") || typeStr.includes("سمك") || nameStr.includes("سمك") || typeStr.includes("seafood")) {
    category = "seafood";
  } else if (
    typeStr.includes("مقهى") ||
    typeStr.includes("قهوة") ||
    typeStr.includes("كافيه") ||
    nameStr.includes("مقهى") ||
    nameStr.includes("كافيه") ||
    typeStr.includes("cafe")
  ) {
    category = "cafe";
  } else if (
    typeStr.includes("سريع") ||
    typeStr.includes("برجر") ||
    typeStr.includes("فاست") ||
    typeStr.includes("شاورما") ||
    typeStr.includes("fast")
  ) {
    category = "fastfood";
  } else {
    category = "traditional";
  }

  const photos = [
    r.facility_image_1,
    r.facility_image_2,
    r.facility_image_3,
    r.facility_image_4,
    r.facility_image_5,
  ].filter((p): p is string => Boolean(p && typeof p === "string" && p.trim().length > 0));

  if (photos.length === 0) {
    photos.push(
      category === "cafe"
        ? "/assets/cafe-libya.jpg"
        : category === "seafood"
        ? "/assets/ai_food.jpg"
        : "/assets/restaurant-libya.jpg"
    );
  }

  const result = {
    id: r.facility_id || r.id || `REST-CUSTOM-${Math.random()}`,
    name,
    category: category,
    type,
    city: r.city || "",
    address: r.address || "",
    phone,
    mapsQuery: r.google_maps_url || `${name} ${r.city || ""}`,
    rating: Number(r.rating_avg) || 0,
    ratingWord: isAr ? (Number(r.rating_avg) > 0 ? "تقييم معتمد" : "جديد") : (Number(r.rating_avg) > 0 ? "Rated" : "New"),
    reviewsCount: Number(r.reviews_count) || 0,
    priceRange: isAr ? "حسب الطلب" : "On Demand",
    hours: r.working_hours || "",
    specialty: r.description || "",
    description: r.description || "",
    discountPct: Number(r.discount_percentage) || 0,
    whatsapp: r.whatsapp || phone,
    partnership_status: r.partnership_status || "شريك معتمد",
    contract_start_date: r.contract_start_date || "",
    contract_end_date: r.contract_end_date || "",
    photos: photos,
    signatureDishes: [],
    features: Array.isArray(r.features) ? r.features : [],
    branches: [] as Branch[],
  };
  result.branches = restaurantBranches(result, r.branches);
  return result;
}

function RestaurantsPage() {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";
  const [city, setCity] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  // Extra ways to narrow and order the list (all combine with the category, city and search)
  const [sortBy, setSortBy] = useState<"near" | "discount" | "name">("near");
  const [onlyDiscount, setOnlyDiscount] = useState(false);
  const [onlyNearMe, setOnlyNearMe] = useState(false);
  const [selectedRest, setSelectedRest] = useState<Restaurant | null>(null);
  const [likedMap, setLikedMap] = useState<Record<string, boolean>>({});
  const [customRestaurants, setCustomRestaurants] = useState<Restaurant[]>([]);
  const [restaurantsLoaded, setRestaurantsLoaded] = useState(false);

  // a search sent from the home page search box (?q=...)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) {
      setSearchQuery(q);
      setSelectedCategory("all");
    }
  }, []);

  useEffect(() => {
    const loadCustom = async () => {
      try {
        const live = await apiGetRestaurants();
        if (Array.isArray(live)) {
          const mapped = live.map((r: any) => mapAdminRestaurantToPublic(r, isAr));
          setCustomRestaurants(mapped);
          return;
        }
      } catch {}

      try {
        const storedRests = JSON.parse(localStorage.getItem("dalni_restaurants") || "[]");
        if (Array.isArray(storedRests) && storedRests.length > 0) {
          const mapped = storedRests.map((r: any) => mapAdminRestaurantToPublic(r, isAr));
          setCustomRestaurants(mapped);
        }
      } catch {}
    };

    loadCustom().finally(() => setRestaurantsLoaded(true));

    window.addEventListener("storage", loadCustom);
    return () => window.removeEventListener("storage", loadCustom);
  }, [isAr]);

  const resultsSectionRef = useRef<HTMLElement>(null);
  const scrollToResults = () => {
    setTimeout(() => {
      resultsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const restScrollRef = useRef<HTMLDivElement>(null);
  const scrollRest = (direction: "left" | "right") => {
    if (!restScrollRef.current) return;
    const scrollAmount = direction === "left" ? -350 : 350;
    restScrollRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
  };

  const restaurants = useMemo(() => {
    return customRestaurants;
  }, [customRestaurants]);

  // A link from the tourist's wishlist (?open=<id>) opens that restaurant directly, once the list has loaded
  useEffect(() => {
    if (typeof window === "undefined") return;
    const id = (new URLSearchParams(window.location.search).get("open") || "").replace(/^"+|"+$/g, "");
    if (!id || restaurants.length === 0) return;
    const found = restaurants.find((x: any) => String(x.id) === id);
    if (found) {
      setSelectedRest(found as any);
      const url = new URL(window.location.href);
      url.searchParams.delete("open");
      window.history.replaceState(null, "", url.toString());
    }
  }, [restaurants]);

  // The cities that really have restaurants, with how many each has
  const cities = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of restaurants) {
      if (r.partnership_status === "موقوف") continue;
      // A restaurant counts once in every city where it has a branch
      for (const c of new Set(r.branches.map((b) => b.city.trim()).filter(Boolean))) counts.set(c, (counts.get(c) || 0) + 1);
    }
    return [...counts.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0], "ar")).map(([name, count]) => ({ name, count }));
  }, [restaurants]);

  const anyFilter = !!selectedCategory || !!searchQuery.trim() || city !== "all" || onlyDiscount || onlyNearMe;
  // Using any filter shows the list (the page stays a category picker until then)
  useEffect(() => {
    if (anyFilter && !selectedCategory) setSelectedCategory("all");
  }, [anyFilter, selectedCategory]);

  const matching = useMemo(() => {
    if (!selectedCategory) return [];
    const q = searchQuery.trim().toLowerCase();
    return restaurants.filter((r) => {
      // Suspended restaurants are not shown on the platform
      if (r.partnership_status === "موقوف") return false;
      if (selectedCategory !== "all" && r.category !== selectedCategory) return false;
      if (city !== "all" && !r.branches.some((b) => b.city.trim() === city)) return false;
      if (onlyDiscount && !((r.discountPct ?? 0) > 0)) return false;
      if (
        q &&
        ![r.name, r.city, r.address, r.specialty, r.type, ...r.branches.flatMap((b) => [b.name, b.city, b.address])].some((v) => String(v || "").toLowerCase().includes(q))
      )
        return false;
      return true;
    });
  }, [restaurants, city, selectedCategory, searchQuery, onlyDiscount]);

  // The tourist's position is asked for once a category is open (for the nearby ads); the list uses it only when the
  // order or a filter needs it
  const wantsLocation = !!selectedCategory && (sortBy === "near" || onlyNearMe);
  const nearby = useNearby(!!selectedCategory);
  const NEAR_ME_KM = 50;
  const origin = wantsLocation && nearby.status === "ready" ? nearby.origin : null;
  // A restaurant with several branches is as near as its nearest branch (inside the chosen city, when one is chosen)
  const nearestBranch = useMemo(() => {
    const m = new Map<string, { branch: Branch; km: number; approx: boolean }>();
    const from = nearby.status === "ready" ? nearby.origin : null;
    if (!from) return m;
    for (const r of matching) {
      const pool = city === "all" ? r.branches : r.branches.filter((b) => b.city.trim() === city);
      const best = branchesByDistance(pool.length ? pool : r.branches, from)[0];
      if (best && best.km !== null) m.set(String(r.id), { branch: best.branch, km: best.km, approx: best.approx });
    }
    return m;
  }, [matching, nearby.status, nearby.origin, city]);
  const near = useMemo(() => {
    if (!origin) return orderByDistance(matching, (r) => String(r.id), (r) => ({ mapsUrl: r.mapsQuery, city: r.city }), null, false);
    const distances = new Map([...nearestBranch].map(([id, d]) => [id, { km: d.km, approx: d.approx }]));
    const km = (r: Restaurant) => distances.get(String(r.id))?.km ?? Number.POSITIVE_INFINITY;
    return { items: [...matching].sort((a, b) => km(a) - km(b)), distances, widened: false, radiusKm: NEAR_ME_KM };
  }, [matching, origin, nearestBranch]);
  const filtered = useMemo(() => {
    let list = near.items;
    if (onlyNearMe && origin) list = list.filter((r) => (near.distances.get(String(r.id))?.km ?? Infinity) <= NEAR_ME_KM);
    if (sortBy === "near" && origin) return list; // already nearest first
    // Restaurants are not rated on the platform: the order is by discount, by name, or the order they were added
    const byName = (x: Restaurant, y: Restaurant) => x.name.localeCompare(y.name, isAr ? "ar" : "en");
    const sorted = [...list];
    if (sortBy === "discount") sorted.sort((x, y) => (y.discountPct ?? 0) - (x.discountPct ?? 0));
    else if (sortBy === "name") sorted.sort(byName);
    // "nearest" before the position is known: the order they were added (the server sends the newest last)
    return sorted;
  }, [near, onlyNearMe, origin, sortBy, isAr]);

  const clearFilters = () => {
    setSearchQuery("");
    setCity("all");
    setOnlyDiscount(false);
    setOnlyNearMe(false);
    setSortBy("near");
    setSelectedCategory("all");
  };
  // Back to the category picker: every filter is cleared, or the list would open again at once
  const backToCategories = () => {
    setSearchQuery("");
    setCity("all");
    setOnlyDiscount(false);
    setOnlyNearMe(false);
    setSelectedCategory(null);
  };
  const activeCount = [selectedCategory && selectedCategory !== "all", !!searchQuery.trim(), city !== "all", onlyDiscount, onlyNearMe].filter(Boolean).length;
  const visible = restaurants.filter((r) => r.partnership_status !== "موقوف");
  const categoryChips = [
    { id: "all", ar: "الكل", en: "All", count: visible.length },
    { id: "traditional", ar: "شعبية وتراثية", en: "Traditional", count: visible.filter((r) => r.category === "traditional").length },
    { id: "seafood", ar: "مأكولات بحرية", en: "Seafood", count: visible.filter((r) => r.category === "seafood").length },
    { id: "fastfood", ar: "وجبات سريعة", en: "Fast food", count: visible.filter((r) => r.category === "fastfood").length },
    { id: "cafe", ar: "مقاهٍ", en: "Cafés", count: visible.filter((r) => r.category === "cafe").length },
  ];

  const toggleLike = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setLikedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };


  return (
    <div className="min-h-screen bg-[#F7F8FA]" dir={dir}>
      <Header active="restaurants" />

      {/* ── 1. HERO SECTION (Professional Animated Slideshow) ── */}
      <div className="relative h-[420px] sm:h-[480px] overflow-hidden bg-[#0B1424]">
        <HeroSlideshow
          images={[
            "/assets/libya/food-bazin.jpg",
            "/assets/cafe-libya.jpg",
            "/assets/libya/food-grilled-chicken.jpg",
            "/assets/libya/food-asida.jpg",
            "/assets/libya/food-osban.jpg",
          ]}
          alt="المطاعم والمقاهي في ليبيا"
          brightness="brightness-90"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/10 z-10" />
        <div className="relative z-20 h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-end pb-16 sm:pb-20 text-white">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight leading-[1.05] drop-shadow-[0_2px_12px_rgba(0,0,0,0.35)]">
            {isAr ? "مطاعم ومقاهي ليبيا" : "Restaurants & cafés of Libya"}
          </h1>
          <p className="mt-4 text-white/95 max-w-2xl text-base sm:text-lg leading-relaxed">
            {isAr
              ? "دليل المطاعم الشعبية والبحرية والمقاهي في المدن الليبية: الأطباق، ساعات العمل، الموقع على الخريطة ورقم التواصل — وخصومات خاصة لرواد دلّني."
              : "A guide to traditional and seafood restaurants and cafés across Libya: dishes, opening hours, the map and the phone number — with special discounts for Delni visitors."}
          </p>
        </div>
      </div>

      {/* ── 2. FILTER PANEL: search, city and order on top; category chips and quick filters below ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 sm:-mt-8 relative z-20 mb-8">
        <div className="bg-white rounded-3xl p-3 sm:p-4 shadow-[0_18px_40px_-24px_rgba(11,20,36,0.45)] text-[#0F172A] space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
            {/* Search */}
            <label className="sm:col-span-2 lg:col-span-6 bg-[#F4F6F8] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#00736F]/30 transition p-3 rounded-2xl flex items-center gap-2.5 cursor-text">
              <span className="w-10 h-10 shrink-0 rounded-xl bg-[#00736F]/10 text-[#00736F] grid place-items-center"><Search className="w-5 h-5" aria-hidden="true" /></span>
              <span className="flex-1 min-w-0">
                <span className="text-xs font-bold text-slate-600 block mb-0.5">{isAr ? "ابحث عن مطعم أو طبق" : "Restaurant or dish"}</span>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (e.target.value.trim()) scrollToResults();
                  }}
                  placeholder={isAr ? "اسم المطعم، نوع الأكل، أو العنوان..." : "Name, cuisine or address..."}
                  className="w-full h-7 text-sm font-bold text-[#0F172A] outline-none bg-transparent"
                />
              </span>
              {searchQuery && (
                <button type="button" onClick={() => setSearchQuery("")} aria-label={isAr ? "مسح البحث" : "Clear search"} className="w-8 h-8 shrink-0 grid place-items-center rounded-full text-slate-500 hover:bg-slate-200 cursor-pointer">
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </label>

            {/* City: only the cities that have restaurants, with their counts */}
            <label className="lg:col-span-3 bg-[#F4F6F8] p-3 rounded-2xl flex items-center gap-2.5 cursor-pointer">
              <span className="w-10 h-10 shrink-0 rounded-xl bg-[#00736F]/10 text-[#00736F] grid place-items-center"><MapPin className="w-5 h-5" aria-hidden="true" /></span>
              <span className="flex-1 min-w-0">
                <span className="text-xs font-bold text-slate-600 block mb-0.5">{isAr ? "المدينة" : "City"}</span>
                <select
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    scrollToResults();
                  }}
                  className="w-full h-7 text-sm font-bold text-[#0F172A] outline-none bg-transparent cursor-pointer"
                >
                  <option value="all">{isAr ? "كل المدن" : "All cities"}</option>
                  {cities.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} ({c.count})
                    </option>
                  ))}
                </select>
              </span>
            </label>

            {/* Order */}
            <label className="lg:col-span-3 bg-[#F4F6F8] p-3 rounded-2xl flex items-center gap-2.5 cursor-pointer">
              <span className="w-10 h-10 shrink-0 rounded-xl bg-[#D96B27]/10 text-[#D96B27] grid place-items-center"><ArrowUpDown className="w-5 h-5" aria-hidden="true" /></span>
              <span className="flex-1 min-w-0">
                <span className="text-xs font-bold text-slate-600 block mb-0.5">{isAr ? "الترتيب" : "Sort by"}</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="w-full h-7 text-sm font-bold text-[#0F172A] outline-none bg-transparent cursor-pointer"
                >
                  <option value="near">{isAr ? "الأقرب إليّ" : "Nearest to me"}</option>
                  <option value="discount">{isAr ? "الأكبر خصماً" : "Biggest discount"}</option>
                  <option value="name">{isAr ? "الاسم (أ - ي)" : "Name (A - Z)"}</option>
                </select>
              </span>
            </label>
          </div>

          {/* Category chips + quick filters */}
          <div className="flex flex-wrap items-center gap-2">
            {categoryChips.map((c) => {
              const on = (selectedCategory || "") === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setSelectedCategory(c.id);
                    scrollToResults();
                  }}
                  className={`h-9 px-3.5 rounded-full text-[13px] font-black inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${on ? "bg-[#00736F] border-[#00736F] text-white" : "bg-white border-slate-200 text-slate-700 hover:border-[#00736F]/50"}`}
                >
                  {isAr ? c.ar : c.en}
                  <span className={`text-[11px] tabular-nums px-1.5 rounded-full ${on ? "bg-white/20" : "bg-slate-100 text-slate-500"}`}>{c.count}</span>
                </button>
              );
            })}
            <span className="hidden sm:block w-px h-6 bg-slate-200 mx-1" aria-hidden="true" />
            {[
              { on: onlyNearMe, set: setOnlyNearMe, icon: <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />, ar: `ضمن ${NEAR_ME_KM} كم مني`, en: `Within ${NEAR_ME_KM} km` },
            ].map((f) => (
              <button
                key={f.en}
                type="button"
                aria-pressed={f.on}
                onClick={() => {
                  f.set(!f.on);
                  scrollToResults();
                }}
                className={`h-9 px-3.5 rounded-full text-[13px] font-black inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${f.on ? "bg-[#FFF4EC] border-[#D96B27] text-[#B4541A]" : "bg-white border-dashed border-slate-300 text-slate-600 hover:border-[#D96B27]/60"}`}
              >
                {f.icon}
                {isAr ? f.ar : f.en}
              </button>
            ))}
            {selectedCategory && (
              <span className="ms-auto inline-flex items-center gap-2">
                <span className="text-xs font-black text-[#00736F] bg-[#00736F]/10 px-2.5 py-1.5 rounded-lg tabular-nums">
                  {filtered.length} {isAr ? "نتيجة" : "results"}
                </span>
                {activeCount > 0 && (
                  <button type="button" onClick={clearFilters} className="text-xs font-black text-slate-600 hover:text-[#B91C1C] underline underline-offset-2 cursor-pointer">
                    {isAr ? "مسح الفلاتر" : "Clear filters"}
                  </button>
                )}
              </span>
            )}
          </div>

          {/* Where the distances are measured from (shown only when the order or a filter uses the location) */}
          {wantsLocation && (
            <div role="status" className={`px-3.5 py-2 rounded-xl text-xs font-bold flex flex-wrap items-center gap-2 ${nearby.status === "denied" || nearby.status === "unsupported" ? "bg-amber-50 text-amber-900" : "bg-teal-50 text-teal-900"}`}>
              {nearby.status === "idle" || nearby.status === "locating" ? (
                <span className="inline-flex items-center gap-1.5"><Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />{isAr ? "نحدد موقعك لحساب المسافات…" : "Finding your location to measure distances…"}</span>
              ) : nearby.status === "ready" ? (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
                    {nearby.source?.kind === "city"
                      ? isAr ? `المسافات محسوبة من مدينة ${nearby.source.name}.` : `Distances are measured from ${nearby.source.name}.`
                      : isAr ? "المسافات محسوبة من موقعك الحالي." : "Distances are measured from your current location."}
                  </span>
                  <button type="button" onClick={nearby.locate} className="underline underline-offset-2 cursor-pointer">{isAr ? "تحديث موقعي" : "Update my location"}</button>
                </>
              ) : (
                <>
                  <span>{isAr ? "لم نتمكن من معرفة موقعك. أنت الآن في:" : "We could not get your location. You are in:"}</span>
                  <select
                    value=""
                    onChange={(e) => e.target.value && nearby.chooseCity(e.target.value)}
                    className="h-8 px-2 rounded-lg border border-amber-200 bg-white text-xs font-bold cursor-pointer"
                  >
                    <option value="">{isAr ? "اختر مدينتك" : "Choose your city"}</option>
                    {LIBYA_CITIES.map((c) => (
                      <option key={c.ar} value={c.ar}>{isAr ? c.ar : c.en}</option>
                    ))}
                  </select>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 pb-20 sm:pb-28">

        {/* ── 4. BROWSE BY 4 STRICT CUISINE CATEGORIES (USER DEMAND) ── */}
        <section className="space-y-6 pt-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl sm:text-4xl font-black text-[#0F172A] tracking-tight">
                {isAr ? "ماذا تشتهي اليوم؟" : "What are you craving?"}
              </h2>
              <p className="text-[15px] text-slate-600 mt-2">
                {isAr ? "اختر تصنيفاً لتظهر لك أماكنه مع الأطباق والمواعيد وطريقة الوصول." : "Pick a category to see its places with dishes, hours and directions."}
              </p>
            </div>
            {selectedCategory && (
              <button
                type="button"
                onClick={backToCategories}
                className="press inline-flex items-center gap-1.5 text-[13px] font-black text-slate-700 bg-white hover:bg-slate-100 px-4 h-10 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" /> {isAr ? "إلغاء التحديد" : "Clear"}
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                id: "seafood",
                title: isAr ? "مأكولات بحرية" : "Fresh Seafood",
                sub: isAr ? "أسماك طازجة، جمبري، وقار صيد اليوم" : "Fresh Daily Catch, Grilled Prawns",
                count: restaurants.filter((x) => x.category === "seafood").length,
                img: "/assets/category-seafood-real.jpg",
                badge: isAr ? "صيد بحري طازج" : "Fresh Catch",
                badgeBg: "bg-teal-700",
                border: "border-teal-500 ring-4 ring-teal-500/25",
              },
              {
                id: "traditional",
                title: isAr ? "مأكولات شعبية" : "Traditional Libyan",
                sub: isAr ? "كسكسي، بازين، مبطن، حساء تراثي" : "Couscous, Bazin, Mbatten",
                count: restaurants.filter((x) => x.category === "traditional").length,
                img: "/assets/category-libyan-real.jpg",
                badge: isAr ? "أصالة وتراث ليبي" : "Heritage Libyan",
                badgeBg: "bg-amber-700",
                border: "border-amber-600 ring-4 ring-amber-600/25",
              },
              {
                id: "fastfood",
                title: isAr ? "الفاست فود (وجبات سريعة)" : "Fast Food & Burgers",
                sub: isAr ? "سماش برجر، كرانشي تاون، شاورما" : "Smash Burgers, Crispy Rolls",
                count: restaurants.filter((x) => x.category === "fastfood").length,
                img: "/assets/category-fastfood-real.jpg",
                badge: isAr ? "سريع وعصري" : "Fast & Casual",
                badgeBg: "bg-[#D96B27]",
                border: "border-[#D96B27] ring-4 ring-[#D96B27]/25",
              },
              {
                id: "cafe",
                title: isAr ? "مقاهي ومشاريب راقية" : "Cafes & Specialty Coffee",
                sub: isAr ? "شاي باللوز رغوي، قهوة مختصة، حلويات" : "Almond Tea, V60 Coffee",
                count: restaurants.filter((x) => x.category === "cafe").length,
                img: "/assets/category-cafe-real.jpg",
                badge: isAr ? "شاي باللوز وقهوة" : "Specialty Coffee",
                badgeBg: "bg-emerald-700",
                border: "border-emerald-600 ring-4 ring-emerald-600/25",
              },
            ].map((cat, catIndex) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <div
                  key={cat.id}
                  onClick={() => {
                    setSelectedCategory(cat.id === selectedCategory ? null : cat.id);
                  }}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedCategory(cat.id === selectedCategory ? null : cat.id);
                    }
                  }}
                  style={{ animationDelay: `${catIndex * 70}ms` }}
                  className={`animate-fade-up group relative h-64 sm:h-80 rounded-3xl overflow-hidden cursor-pointer select-none flex flex-col justify-between p-4 sm:p-5 outline-none focus-visible:ring-4 focus-visible:ring-[#00736F]/40 ${
                    isSelected ? `${cat.border}` : ""
                  }`}
                >
                  <img
                    src={cat.img}
                    alt={cat.title}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.06] transition-transform duration-700"
                    style={{ transitionTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)" }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent pointer-events-none" />

                  {/* Top Badge */}
                  <div className="relative z-10 flex items-center justify-between">
                    <span className={`px-3 py-1 rounded-full text-white text-[11px] font-black shadow-xs ${cat.badgeBg}`}>
                      {cat.badge}
                    </span>
                    {isSelected && (
                      <span className="w-6 h-6 rounded-full bg-white text-[#00736F] flex items-center justify-center text-xs font-black shadow-md">
                        ✓
                      </span>
                    )}
                  </div>

                  {/* Bottom Text */}
                  <div className="relative z-10 text-white space-y-1">
                    <h3 className="font-black text-xl sm:text-2xl leading-snug">
                      {cat.title}
                    </h3>
                    <p className="text-[13px] text-white/85 line-clamp-1">
                      {cat.sub}
                    </p>
                    <div className="text-[13px] text-[#F2C46D] font-bold pt-1">
                      {cat.count > 0
                        ? (isAr ? `${cat.count} ${cat.count <= 10 ? "أماكن" : "مكاناً"}` : `${cat.count} places`)
                        : (isAr ? "تُضاف أماكنه قريباً" : "Places coming soon")}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── 5. RESTAURANTS RESULTS LISTING (SHOWN ONLY WHEN A CATEGORY IS CLICKED) ── */}
        <section ref={resultsSectionRef} id="restaurants-results-section" className="space-y-4 scroll-mt-24">

          {/* A. If NO Category Selected -> Friendly Prompt */}
          {!selectedCategory ? (
            <div className="flex flex-col sm:flex-row items-center gap-5 p-6 sm:p-8 bg-[#EAF4F3] rounded-3xl text-center sm:text-start">
              <span className="w-16 h-16 shrink-0 rounded-2xl bg-white text-[#00736F] grid place-items-center">
                <UtensilsCrossed className="w-8 h-8" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="flex-1">
                <h3 className="text-xl sm:text-2xl font-black text-[#0F172A]">
                  {restaurants.length === 0
                    ? (isAr ? "تُضاف المطاعم والمقاهي قريباً" : "Restaurants and cafés are coming soon")
                    : (isAr ? "اختر تصنيفاً لتظهر الأماكن هنا" : "Pick a category to see its places here")}
                </h3>
                <p className="mt-1.5 text-[15px] text-slate-600 leading-relaxed">
                  {restaurants.length === 0
                    ? (isAr ? "تعمل إدارة دلّني على اعتماد شركاء جدد في المدن الليبية؛ عُد لاحقاً أو ابدأ بحجز رحلتك." : "Delni is onboarding partners across Libyan cities; come back soon or start by booking a trip.")
                    : (isAr ? "أو اكتب اسم مطعم أو طبق في خانة البحث، أو اختر مدينة." : "Or type a restaurant or dish in the search box, or choose a city.")}
                </p>
              </div>
              {restaurants.length > 0 && <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className="press shrink-0 h-12 px-6 rounded-full bg-[#00736F] hover:bg-[#005B57] text-white font-black text-sm transition-colors cursor-pointer"
              >
                {isAr ? "عرض كل الأماكن" : "Show all places"}
              </button>}
            </div>
          ) : (
            /* B. When Category IS Selected -> Show Filtered Results */
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 sm:p-5 bg-[#EAF4F3] rounded-2xl">
                <div className="flex items-center gap-2">
                  <div>
                    <h3 className="text-lg sm:text-xl font-black text-[#0F172A]">
                      {isAr ? "قائمة الخيارات المتاحة لـ: " : "Available Places for: "}
                      <span className="text-[#D96B27]">
                        {selectedCategory === "seafood"
                          ? (isAr ? "مأكولات بحرية" : "Fresh Seafood")
                          : selectedCategory === "traditional"
                          ? (isAr ? "مأكولات شعبية وتراثية" : "Traditional Libyan")
                          : selectedCategory === "fastfood"
                          ? (isAr ? "الفاست فود والوجبات السريعة" : "Fast Food & Burgers")
                          : selectedCategory === "cafe"
                          ? (isAr ? "مقاهي ومشاريب راقية" : "Cafes & Specialty Coffee")
                          : (isAr ? "كل الأماكن" : "All places")}
                      </span>
                    </h3>
                    <div className="text-[13px] text-slate-600 font-semibold mt-0.5">
                      {filtered.length} {isAr ? "مكان يطابق اختيارك" : "places match"}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={backToCategories}
                  className="press self-start sm:self-auto inline-flex items-center gap-1.5 px-4 h-10 rounded-full bg-white hover:bg-slate-100 text-[#00736F] text-[13px] font-black transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" /> {isAr ? "تصنيف آخر" : "Change"}
                </button>
              </div>

              {/* Cards List */}
              <div className="space-y-4">
                {filtered.map((r) => {
                  const isFav = !!likedMap[r.id];
                  return (
                    <article
                      key={r.id}
                      onClick={() => setSelectedRest(r)}
                      className="group bg-white rounded-3xl hover:bg-[#FBFCFC] transition-colors p-4 sm:p-5 cursor-pointer flex flex-col md:flex-row gap-5"
                    >
                      {/* Photo */}
                      <div className="relative w-full md:w-72 h-52 sm:h-56 rounded-2xl overflow-hidden shrink-0 bg-slate-900">
                        <img
                          src={r.photos[0]}
                          alt={r.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute top-2.5 right-2.5 z-10">
                          <FavoriteButton
                            itemType="restaurant"
                            itemId={r.id}
                            itemTitle={r.name}
                            size="sm"
                          />
                        </div>
                        <div className="absolute top-2.5 left-2.5 bg-[#00736F] text-white text-[11px] font-black px-3 py-1 rounded-full shadow-sm">
                          {r.type}
                        </div>
                      </div>

                      {/* Details Column */}
                      <div className="flex-1 flex flex-col justify-between space-y-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <h3 className="text-xl sm:text-2xl font-black text-[#0F172A] group-hover:text-[#00736F] transition-colors">
                              {r.name}
                            </h3>
                            {r.hours && (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full">
                                <Clock className="w-3.5 h-3.5" aria-hidden="true" /> {r.hours}
                              </span>
                            )}
                            <span className="text-xs font-bold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-full flex items-center gap-1">
                              <Heart className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{isFav ? (Number(r.reviewsCount) || 0) + 1 : (Number(r.reviewsCount) || 0)} {isAr ? "إعجاب" : "likes"}</span>
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                            <span className="inline-flex items-center gap-1 text-[#00736F] font-bold"><MapPin className="w-4 h-4" aria-hidden="true" /> {r.city}</span>
                            {near.distances.has(String(r.id)) && (
                              <span className="px-2 py-0.5 rounded-full bg-teal-50 text-[#00736F] text-xs font-black shrink-0">
                                {formatDistance(near.distances.get(String(r.id))!.km, near.distances.get(String(r.id))!.approx, isAr)}
                              </span>
                            )}
                            {r.address && <><span>·</span><span>{r.address}</span></>}
                            {r.branches.length > 1 && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#0B4F57] text-white text-xs font-black shrink-0">
                                <Store className="w-3.5 h-3.5" aria-hidden="true" /> {r.branches.length} {isAr ? "فروع" : "branches"}
                              </span>
                            )}
                          </div>
                          {r.branches.length > 1 && nearestBranch.has(String(r.id)) && (
                            <div className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-bold text-[#0B4F57] bg-amber-50 border border-amber-200 rounded-full px-2.5 py-1">
                              <Navigation className="w-3.5 h-3.5 text-[#D96B27]" aria-hidden="true" />
                              {isAr ? "أقرب فرع لك:" : "Nearest branch:"} {(() => { const n = nearestBranch.get(String(r.id))!; return `${n.branch.main ? (isAr ? "الفرع الرئيسي" : "Main branch") : n.branch.name} · ${n.branch.city} · ${formatDistance(n.km, n.approx, isAr)}`; })()}
                            </div>
                          )}

                          <div className="mt-3 p-3.5 bg-[#F4F6F8] rounded-2xl space-y-1">
                            <div className="text-[13px] font-black text-[#0F172A]">
                              {isAr ? "المطبخ والأطباق المميزة" : "Cuisine & signature dishes"}
                            </div>
                            <div className="text-slate-700 text-sm leading-relaxed">
                              {r.type} · {r.specialty}
                            </div>
                          </div>
                        </div>

                        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                          <div className="text-[13px] text-slate-600 font-bold flex items-center gap-2">
                            <span className="inline-flex items-center gap-1" dir="ltr"><Phone className="w-4 h-4 text-[#00736F]" aria-hidden="true" /> {r.phone}</span>
                            {(r.discountPct ?? 0) > 0 && (
                              <>
                                <span>·</span>
                                <span className="text-emerald-700 font-black bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                                  ✓ {isAr ? `خصم ${r.discountPct}% لرواد دلّني` : `${r.discountPct}% Delni Perk`}
                                </span>
                              </>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedRest(r);
                            }}
                            className="press h-11 px-5 rounded-full bg-[#D96B27] hover:bg-[#C45C1C] text-white font-black text-[13px] transition-colors cursor-pointer flex items-center gap-1.5"
                          >
                            <span>{isAr ? "التفاصيل والقائمة" : "Details & menu"}</span>
                            <ChevronLeft className={`w-4 h-4 ${isAr ? "" : "rotate-180"}`} aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                    </article>
                  );
                })}

                {filtered.length === 0 && (
                  <div className="text-center py-12 px-4 bg-white rounded-3xl">
                    <SearchX className="w-10 h-10 mx-auto mb-3 text-slate-400" strokeWidth={1.75} aria-hidden="true" />
                    <h4 className="font-black text-slate-800 text-lg">
                      {isAr ? "لا توجد مطاعم تطابق هذه الفلاتر" : "No restaurants match these filters"}
                    </h4>
                    <p className="text-sm text-slate-600 mt-1">
                      {isAr ? "جرّب إزالة بعض الفلاتر أو اضغط «مسح الفلاتر»." : "Try removing some filters, or press \u201cClear filters\u201d."}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

      </div>

      {/* Dynamic Animated Restaurant Details Popup Modal */}
      <DiscountWelcome
        kind="restaurant"
        ready={restaurantsLoaded}
        places={restaurants
          .filter((r) => r.partnership_status !== "موقوف")
          .map((r) => ({ photo: r.photos[0], discountPct: r.discountPct ?? 0 }))}
      />

      <RestaurantDetailsModal
        restaurant={selectedRest}
        open={Boolean(selectedRest)}
        onClose={() => setSelectedRest(null)}
      />

      {/* Hotels and malls near the tourist, as a rotating promotion */}
      <NearbyPromoAds page="restaurant" origin={nearby.status === "ready" ? nearby.origin : null} isAr={isAr} />


      <Footer />
    </div>
  );
}
