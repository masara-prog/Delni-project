import { DiscountWelcome } from "@/components/DiscountWelcome";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpDown, BadgePercent, Loader2, LocateFixed, BedDouble, Building2, Camera, CarFront, Check, ChevronLeft, ChevronRight, ConciergeBell, CreditCard, Crown, Landmark, Map as MapIcon, MapPin, MessageCircle, Phone, Search, SearchX, ShieldCheck, Sparkles, Star, Sun, Tag, Tent, UtensilsCrossed, Waves, Wifi, Wind, X, ZoomIn } from "lucide-react";
import { useMemo, useState, useEffect, useRef } from "react";
import { Header } from "@/components/Header";
import { useLanguage } from "@/lib/i18n";
import { Footer } from "@/components/Footer";
import { HotelDetailsModal, type HotelData } from "@/components/HotelDetailsModal";
import { HeroSlideshow } from "@/components/HeroSlideshow";
import { apiGetHotels } from "@/lib/api";
import { FavoriteButton } from "@/components/FavoriteButton";
import { formatDistance, orderByDistance, useNearby, LIBYA_CITIES } from "@/lib/nearby";
import { HotelCard, SpotlightHotel } from "@/components/HotelCards";
import { ShelfRow } from "@/components/RestaurantCards";
import { NearbyPromoAds } from "@/components/NearbyPromoAds";

export const Route = createFileRoute("/hotels")({
  head: () => ({
    meta: [
      { title: "أماكن الإقامة والفنادق في ليبيا | منصة دلّني" },
      {
        name: "description",
        content: "استكشف أفضل الفنادق والنُزل في ليبيا مع عروض وخصومات حصرية عبر منصة دلّني.",
      },
    ],
  }),
  component: HotelsPage,
});

/* ───── هيكل بيانات عروض الفنادق ───── */
type HotelOffer = {
  offerId: string;
  hotelId: string;
  title: string;
  details: string;
  image: string;
  gallery: string[];
  city: string;
  price: number;
  oldPrice: number;
  discountPct: number;
  startDate: string;
  endDate: string;
  badge: string;
  emoji: string;
};

const HOTEL_OFFERS: HotelOffer[] = [];

function getHotels(): HotelData[] { return []; }

/** The hotel's own photos in their order; one general photo only when it has none */
function hotelPhotos(item: any): string[] {
  const list = [1, 2, 3, 4, 5].map((i) => item[`hotel_photo_${i}`] || item.photos?.[i - 1]).filter((x: any) => typeof x === "string" && x.trim());
  return list.length ? list : ["/assets/ai_hotel.jpg"];
}

/* ============================================================ */
/* HOTEL OFFERS SPOTLIGHT (INTERACTIVE 3D STACKED DECK)        */
/* ============================================================ */
function HotelOffersSpotlight({
  offers,
  onSelectHotel,
}: {
  offers: HotelOffer[];
  onSelectHotel: (hotelId: string) => void;
}) {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const [activeIdx, setActiveIdx] = useState(0);

  const offer = offers[activeIdx % offers.length];

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % offers.length);
    }, 2000);
    return () => clearInterval(timer);
  }, [offers.length]);

  const cycleNext = () => {
    setActiveIdx((prev) => (prev + 1) % offers.length);
  };

  const photos = offer.gallery && offer.gallery.length > 0 ? offer.gallery : [offer.image];
  const photo0 = photos[0];
  const photo1 = photos[1 % photos.length];
  const photo2 = photos[2 % photos.length];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-6">
      <div
        onClick={cycleNext}
        className="group relative rounded-3xl bg-[#FFF9F5] border-2 border-[#E8E2D6] p-6 sm:p-10 shadow-lg hover:shadow-md transition duration-300 cursor-pointer overflow-hidden select-none"
      >
        {/* Ambient Glow */}
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-radial from-[#D96B27]/15 to-transparent rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-radial from-amber-400/15 to-transparent rounded-full blur-3xl pointer-events-none" />

        {/* Diagonal Corner Triangle / Ribbon for Discount */}
        <div className="absolute top-0 right-0 w-36 h-36 overflow-hidden pointer-events-none z-20">
          <div className="absolute top-6 -right-10 w-44 py-1.5 bg-red-600 text-white text-center text-xs font-black tracking-wider shadow-md rotate-45 border-y border-white/30">
            {isAr ? `خصم ${offer.discountPct}%` : `${offer.discountPct}% OFF`}
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Details on Right (RTL) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3.5 py-1 rounded-full bg-[#D96B27]/10 text-[#D96B27] border border-[#D96B27]/25 text-xs font-black">
                {offer.badge}
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#00736F]/10 text-[#00736F] border border-[#00736F]/20 text-xs font-bold">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" /> {offer.city}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#00736F] tracking-tight leading-tight group-hover:text-[#D96B27] transition-colors">
              {offer.title}
            </h2>

            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-semibold">
              {offer.details}
            </p>

            {/* Verified Dallani Perk */}
            <div className="flex items-center gap-3 pt-2">
              <span className="px-3.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-black flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isAr ? "خصم معتمد 20% لرواد منصة دلّني · حجز واستفسار مباشر" : "20% Verified Perk for Delni Guests · Direct Concierge"}</span>
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-2" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => onSelectHotel(offer.hotelId)}
                className="px-6 py-3.5 rounded-2xl bg-[#D96B27] hover:opacity-95 text-white font-black text-xs sm:text-sm shadow-md transition flex items-center gap-2 cursor-pointer hover:scale-105 active:scale-95"
              >
                <Building2 className="w-4 h-4" aria-hidden="true" />
                <span>{isAr ? "معاينة الفندق والتفاصيل" : "View Hotel Details"}</span>
                <ChevronLeft className={`w-4 h-4 ${isAr ? "" : "rotate-180"}`} aria-hidden="true" />
              </button>

              <div className="text-xs text-slate-500 font-bold">
                {isAr ? "(انقر على البطاقة للتنقل بين العروض)" : "(Click card to cycle deals)"}
              </div>
            </div>
          </div>

          {/* 3D Stacked Deck of Photos */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="relative w-64 sm:w-72 h-80 sm:h-96">
              {/* Back card 2 */}
              <div className="absolute inset-0 rounded-3xl overflow-hidden border-4 border-white shadow-md rotate-12 translate-x-6 translate-y-3 opacity-60 transition duration-300">
                <img src={photo2} alt="Hotel view" className="w-full h-full object-cover" />
              </div>
              {/* Back card 1 */}
              <div className="absolute inset-0 rounded-3xl overflow-hidden border-4 border-white shadow-lg rotate-6 translate-x-3 translate-y-1.5 opacity-80 transition duration-300">
                <img src={photo1} alt="Hotel view" className="w-full h-full object-cover" />
              </div>
              {/* Front active card */}
              <div className="absolute inset-0 rounded-3xl overflow-hidden border-4 border-white shadow-md rotate-0 hover:rotate-1 transition duration-300">
                <img src={photo0} alt={offer.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-4 right-4 left-4 flex items-center justify-between text-white text-xs font-bold">
                  <span className="inline-flex items-center gap-1 bg-black/50 backdrop-blur-md px-3 py-1 rounded-full border border-white/20">
                    <Camera className="w-3.5 h-3.5" aria-hidden="true" /> {photos.length} {isAr ? "صور للعرض" : "photos"}
                  </span>
                  <span className="bg-[#D96B27] px-3 py-1 rounded-full font-black text-white shadow-sm">
                    {activeIdx + 1} / {offers.length}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}

/* ============================================================ */
/* DEDICATED FULL DETAILS VIEW FOR HOTELS (DYNAMIC GALLERY & ZERO PRICES) */
/* ============================================================ */
const DEFAULT_HOTEL_PHOTOS = [
  "/assets/ai_hotel.jpg",
  "/assets/dest-harbor-coast.jpg",
  "/assets/cafe-libya.jpg",
  "/assets/dest-tripoli-medina.jpg",
];

function HotelDetailsView({
  hotel,
  onBack,
}: {
  hotel: HotelData;
  onBack: () => void;
}) {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";
  const [activePhoto, setActivePhoto] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "rooms" | "amenities" | "location">("overview");

  // Scroll to the very beginning of the page when opening details
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  // Curate at least 4 high-res photos for rich dynamic gallery
  const rawPhotos = hotel.photos && hotel.photos.length > 0 ? hotel.photos : [];
  const uniquePhotos = Array.from(new Set([...rawPhotos, ...DEFAULT_HOTEL_PHOTOS]));
  const photos = uniquePhotos.slice(0, 4);

  const amenities = [
    { icon: <Wifi className="w-6 h-6 text-teal-400" aria-hidden="true" />, title: isAr ? "واي فاي فائق السرعة" : "Ultra-Fast WiFi", desc: isAr ? "تغطية ألياف بصرية مجانية في جميع الغرف والمرافق" : "High speed fiber throughout property" },
    { icon: <Waves className="w-6 h-6 text-teal-400" aria-hidden="true" />, title: isAr ? "مسبح وإطلالات بانورامية" : "Scenic Pool & Views", desc: isAr ? "جلسات استرخاء شاطئية/جبلية بإطلالة خلابة" : "Scenic lounge and heated pool" },
    { icon: <UtensilsCrossed className="w-6 h-6 text-teal-400" aria-hidden="true" />, title: isAr ? "مطعم وبوفيه إفطار فاخر" : "Fine Dining & Breakfast", desc: isAr ? "أشهى المأكولات الليبية والعالمية والمشروبات الطازجة" : "Local & international cuisines" },
    { icon: <CarFront className="w-6 h-6 text-teal-400" aria-hidden="true" />, title: isAr ? "مواقف خاصة وآمنة" : "Secure VIP Parking", desc: isAr ? "مواقف مجانية ومحروسة بكاميرات مراقبة 24/7" : "Secure free onsite parking" },
    { icon: <Wind className="w-6 h-6 text-teal-400" aria-hidden="true" />, title: isAr ? "تكييف مركزي ذكي" : "Smart Climate Control", desc: isAr ? "تحكم رقمي فائق الهدوء في درجات الحرارة" : "Quiet personalized room control" },
    { icon: <ShieldCheck className="w-6 h-6 text-teal-400" aria-hidden="true" />, title: isAr ? "كونسيرج واستقبال 24/7" : "24/7 VIP Concierge", desc: isAr ? "فريق ضيافة متكامل لخدمتك على مدار الساعة" : "Round-the-clock guest concierge" },
  ];

  const photoCaptions = [
    { title: isAr ? "الواجهة الرئيسية والإطلالة" : "Main Façade & Panoramic View", icon: <Landmark className="w-3.5 h-3.5" aria-hidden="true" /> },
    { title: isAr ? "الأجنحة والغرف الفاخرة" : "Luxury Suites & Bedrooms", icon: <BedDouble className="w-3.5 h-3.5" aria-hidden="true" /> },
    { title: isAr ? "صالة الاستقبال والمطعم" : "Lobby & Fine Dining", icon: <UtensilsCrossed className="w-3.5 h-3.5" aria-hidden="true" /> },
    { title: isAr ? "المرافق والاستجمام" : "Amenities & Wellness", icon: <Sparkles className="w-3.5 h-3.5" aria-hidden="true" /> },
  ];

  const hotelBio: Record<string, string> = {};

  const bio = hotelBio[hotel.id] || (isAr
    ? `${hotel.name} هو أحد أماكن الإقامة المعتمدة لدى منصة دلّني في مدينة ${hotel.city}. يتميز بمستوى خدمات راقٍ وموقع استراتيجي قريب من المعالم والخدمات، ويوفر لرواد المنصة خصومات حصرية وتجربة إقامة نموذجية ومريحة.`
    : `${hotel.name} is a verified partner stay on Delni in ${hotel.city}.`);

  const nextPhoto = () => setActivePhoto((prev) => (prev + 1) % photos.length);
  const prevPhoto = () => setActivePhoto((prev) => (prev - 1 + photos.length) % photos.length);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans selection:bg-[#00736F] selection:text-white" dir={dir}>
      {/* ── 1. LUXURY TOP FLOATING NAVIGATION ── */}
      <div className="bg-slate-950/80 backdrop-blur-xl border-b border-white/10 sticky top-0 z-40 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="group inline-flex items-center gap-2.5 text-slate-300 hover:text-white text-xs sm:text-sm font-black transition cursor-pointer bg-white/5 hover:bg-white/10 px-4 py-2 rounded-2xl border border-white/10"
          >
            <span className="w-6 h-6 rounded-full bg-white/10 group-hover:bg-[#00736F] flex items-center justify-center text-xs text-white transition-colors">
              {dir === "rtl" ? "→" : "←"}
            </span>
            <span>{isAr ? "العودة إلى قائمة الفنادق" : "Back to Hotels"}</span>
          </button>

          {/* Breadcrumb pills */}
          <div className="hidden lg:flex items-center gap-2 text-xs text-slate-400 font-bold">
            <span className="text-slate-500">{isAr ? "الرئيسية" : "Home"}</span>
            <span className="text-slate-700">/</span>
            <span className="text-slate-500">{isAr ? "الفنادق وأماكن الإقامة" : "Hotels"}</span>
            <span className="text-slate-700">/</span>
            <span className="text-amber-400 font-black truncate max-w-[220px]">{hotel.name}</span>
          </div>

          {/* VIP Dallani Perk Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-300 text-xs font-black shadow-lg">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>{isAr ? "خصم 20% حصري لرواد منصة دلّني" : "20% Exclusive Delni Perk"}</span>
          </div>
        </div>
      </div>

      {/* ── 2. HERO IDENTITY & CINEMA STAGE CONTAINER ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-24">
        
        {/* Luxury Hero Header Bar */}
        <div className="relative overflow-hidden rounded-3xl bg-slate-800/90 border border-white/15 p-6 sm:p-8 shadow-md backdrop-blur-xl">
          <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 bg-[#00736F]/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 -mb-8 -ml-8 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-black">
                {/* Golden Stars */}
                <span className="px-3 py-1 rounded-xl bg-amber-400/15 border border-amber-400/30 text-amber-300 text-sm flex items-center gap-1 shadow-xs">
                  <Star className="w-3.5 h-3.5 fill-amber-300" aria-hidden="true" />
                  <span>{hotel.stars || 5} {isAr ? "نجوم" : "Stars"}</span>
                </span>
                
                {/* Category Pill */}
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-teal-500/20 border border-teal-400/30 text-teal-300 font-black">
                  {hotel.propertyType === "hotel" ? (
                    <><Building2 className="w-3.5 h-3.5" aria-hidden="true" /><span>{isAr ? "فندق مصنف" : "Certified Hotel"}</span></>
                  ) : hotel.propertyType === "camp" ? (
                    <><Tent className="w-3.5 h-3.5" aria-hidden="true" /><span>{isAr ? "مخيم صحراوي فاخر" : "Luxury Desert Camp"}</span></>
                  ) : (
                    <><Landmark className="w-3.5 h-3.5" aria-hidden="true" /><span>{isAr ? "منتجع / نُزل تراثي" : "Resort / Heritage Stay"}</span></>
                  )}
                </span>

                {/* Partnership Status Badge (نشط أو غير نشط) */}
                <span className={`px-3 py-1 rounded-xl text-xs font-black flex items-center gap-1.5 ${
                  hotel.partnership_status === "غير نشط"
                    ? "bg-slate-500/20 border border-slate-400/30 text-slate-300"
                    : "bg-emerald-500/20 border border-emerald-400/30 text-emerald-300"
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${hotel.partnership_status === "غير نشط" ? "bg-slate-400" : "bg-emerald-400 animate-pulse"}`} />
                  <span>{isAr ? `حالة الشراكة: ${hotel.partnership_status || "نشط"}` : `Partnership: ${hotel.partnership_status === "غير نشط" ? "Inactive" : "Active"}`}</span>
                </span>

                {/* City Tag */}
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-white/10 border border-white/15 text-slate-200 font-black">
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" /> {hotel.city}
                </span>
              </div>

              <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight drop-shadow-md">
                {hotel.name}
              </h1>

              <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-300 font-semibold">
                <span className="flex items-center gap-1 text-slate-400">
                  <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{hotel.address || `${hotel.city}، ليبيا`}</span>
                </span>
                <span className="text-slate-600">•</span>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    hotel.mapsQuery || `${hotel.name} ${hotel.city} ليبيا`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-amber-400 hover:text-amber-300 underline font-black inline-flex items-center gap-1 transition-colors"
                >
                  <span>{isAr ? "عرض الموقع في خرائط Google ↗" : "View Map on Google ↗"}</span>
                </a>
              </div>
            </div>

            {/* Rating Box & Quick Action Pod */}
            <div className="flex items-center gap-3 shrink-0 self-start lg:self-auto bg-white/5 border border-white/15 p-4 rounded-3xl backdrop-blur-xl shadow-md">
              <FavoriteButton
                itemType="hotel"
                itemId={hotel.id}
                itemTitle={hotel.name}
                size="md"
              />
              <div className="text-right">
                <div className="text-sm font-black text-amber-300">{isAr ? "معدل التقييم الرقمي" : "Rating Score"}</div>
                <div className="text-xs text-slate-400 font-bold">
                  {(hotel.reviewsCount || 0) > 0 ? `${hotel.reviewsCount} ${isAr ? "تقييم نزيل معتمد" : "verified reviews"}` : (isAr ? "لا توجد تقييمات بعد" : "No reviews yet")}
                </div>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-[#00736F] text-white flex flex-col items-center justify-center font-black shrink-0 shadow-lg ring-2 ring-white/20">
                <span className="text-lg leading-tight font-black">{(hotel.rating || 0) > 0 ? hotel.rating : "—"}</span>
                <span className="text-[11px] text-amber-300 font-bold">{(hotel.rating || 0) > 0 ? (isAr ? "من 10" : "/10") : (isAr ? "جديد" : "New")}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── 3. BENTO PHOTO SHOWCASE & LIGHTBOX PREVIEW ── */}
        <div className="space-y-4">
          
          {/* Main Photo Gallery Bento Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            
            {/* Featured Hero Photo (8 cols) - Fixed stable height & crisp presentation */}
            <div className="lg:col-span-8 relative h-[360px] sm:h-[460px] md:h-[500px] rounded-3xl overflow-hidden bg-slate-950 border border-white/15 shadow-md group cursor-pointer shrink-0"
              onClick={() => setLightboxOpen(true)}
            >
              {/* Ambient Blurred Background for perfect clarity & lighting */}
              <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <img
                  src={photos[activePhoto]}
                  alt=""
                  className="w-full h-full object-cover blur-2xl opacity-40 scale-110"
                  aria-hidden="true"
                />
              </div>

              <img
                src={photos[activePhoto]}
                alt={hotel.name}
                key={activePhoto}
                className="relative z-10 w-full h-full object-cover object-center transition duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/30 pointer-events-none z-10" />

              {/* Top Bar Badges */}
              <div className="absolute top-4 right-4 left-4 z-20 flex items-center justify-between pointer-events-none">
                <div className="flex items-center gap-2 pointer-events-auto">
                  <span className="bg-black/70 backdrop-blur-md text-white text-xs font-black px-3.5 py-1.5 rounded-full border border-white/20 shadow-lg flex items-center gap-1.5">
                    {photoCaptions[activePhoto]?.icon || <Camera className="w-3.5 h-3.5" aria-hidden="true" />}
                    <span>{photoCaptions[activePhoto]?.title || (isAr ? `صورة ${activePhoto + 1}` : `Photo ${activePhoto + 1}`)}</span>
                  </span>
                  <span className="hidden sm:inline-flex bg-white/20 backdrop-blur-md text-white text-[11px] font-bold px-2.5 py-1 rounded-full border border-white/20">
                    4K Ultra HD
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
                  <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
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
                  <span>{hotel.name} — {isAr ? "معاينة حقيقية للمرافق والغرف" : "Authentic Property Preview"}</span>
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
                        {photoCaptions[idx]?.icon || <Camera className="w-3.5 h-3.5" aria-hidden="true" />}
                        <span>{photoCaptions[idx]?.title || `صورة ${idx + 1}`}</span>
                      </div>
                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-lg">
                          <Check className="w-3 h-3" strokeWidth={3} aria-hidden="true" />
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
                    ? "bg-[#00736F] text-white border-teal-400/40 shadow-lg scale-102"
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
                { id: "overview", label: isAr ? "نبذة وتجربة الإقامة" : "Overview & Stay", icon: <Building2 className="w-4 h-4" aria-hidden="true" /> },
                { id: "rooms", label: isAr ? "خيارات وتجهيزات الغرف" : "Room Comfort", icon: <BedDouble className="w-4 h-4" aria-hidden="true" /> },
                { id: "amenities", label: isAr ? "المرافق والخدمات" : "Amenities", icon: <Sparkles className="w-4 h-4" aria-hidden="true" /> },
                { id: "location", label: isAr ? "الموقع والمعالم" : "Location", icon: <MapPin className="w-4 h-4" aria-hidden="true" /> },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    activeTab === tab.id
                      ? "bg-[#00736F] text-white shadow-md border border-teal-400/30"
                      : "text-slate-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  {tab.icon}
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              ))}
            </div>

            {/* A. Property Overview */}
            {activeTab === "overview" && (
              <div className="rounded-3xl bg-slate-800/60 border border-white/10 p-6 sm:p-8 space-y-4 backdrop-blur-xl animate-in fade-in duration-300 shadow-md">
                <div className="flex items-center gap-2.5 text-amber-400 font-black text-lg sm:text-xl">
                  <Building2 className="w-5 h-5" aria-hidden="true" />
                  <h2>{isAr ? "نبذة عن الفندق والضيافة" : "About the Hotel & Stay"}</h2>
                </div>
                <p className="text-slate-300 text-sm sm:text-base leading-relaxed font-normal">
                  {bio}
                </p>

                {/* Highlights tags */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-white/10">
                  {[
                    { title: isAr ? "إطلالة بانورامية ساحرة" : "Scenic Panoramic Views", icon: <Sun className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" /> },
                    { title: isAr ? "مستوى نظافة وتعقيم فندقي عالمي" : "Hospitality Grade Cleanliness", icon: <Sparkles className="w-4 h-4 text-teal-300 shrink-0" aria-hidden="true" /> },
                    { title: isAr ? "خدمة غرف وسرعة استجابة فورية" : "Rapid Concierge & Room Service", icon: <ConciergeBell className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" /> },
                    { title: isAr ? "قريب من المعالم والمراكز الحيوية" : "Prime Access to Highlights", icon: <MapPin className="w-4 h-4 text-teal-300 shrink-0" aria-hidden="true" /> },
                  ].map((hl, i) => (
                    <div key={i} className="flex items-center gap-2.5 p-3 rounded-2xl bg-white/5 border border-white/5 text-xs sm:text-sm font-bold text-slate-200">
                      {hl.icon}
                      <span>{hl.title}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* B. Room Standards & Showcase */}
            {activeTab === "rooms" && (
              <div className="rounded-3xl bg-slate-800/60 border border-white/10 p-6 sm:p-8 space-y-5 backdrop-blur-xl animate-in fade-in duration-300 shadow-md">
                <div className="flex items-center gap-2.5 text-amber-400 font-black text-lg sm:text-xl">
                  <BedDouble className="w-5 h-5" aria-hidden="true" />
                  <h2>{isAr ? "خيارات وتجهيزات الغرف والأجنحة الفاخرة" : "Room Categories & Comfort"}</h2>
                </div>
                
                {/* 3 Room Tier Cards (ZERO PRICES) */}
                <div className="space-y-3.5">
                  {[
                    {
                      name: isAr ? "غرفة ديلوكس بسرير مزدوج وإطلالة" : "Deluxe Double Room with Scenic View",
                      bed: isAr ? "سرير مزدوج كبير جداً (King Size)" : "1 Extra-Large King Bed",
                      specs: isAr ? "تكييف هواء ذكي · حمام رخامي خاص · واي فاي فائق السرعة · شاشة ذكية 55 بوصة" : "Smart AC · Marble bath · WiFi · 55' TV",
                      perk: isAr ? "شامل الإفطار الصباحي الفاخر" : "Complimentary Breakfast Included",
                      tag: isAr ? "الأكثر طلباً" : "Most Popular",
                    },
                    {
                      name: isAr ? "جناح السفير الملكي الفسيح" : "Royal Ambassador Executive Suite",
                      bed: isAr ? "غرفة نوم ماستر منفصلة + صالة جلوس خاصة" : "Master Bedroom + Separate Lounge",
                      specs: isAr ? "جاكوزي استرخاء · بلكونة خاصة مطلة · ماكينة قهوة إسبريسو · ميني بار مجاني" : "Jacuzzi · Private Balcony · Espresso · Minibar",
                      perk: isAr ? "تسجيل وصول مبكر ومغادرة متأخرة مجاناً" : "Early Check-in & Late Checkout",
                      tag: isAr ? "فخامة استثنائية" : "VIP Luxury",
                    },
                    {
                      name: isAr ? "شقة فندقية عائلية متكاملة" : "Family Residential Serviced Suite",
                      bed: isAr ? "غرفتان نوم منفصلتان + منطقة طعام ومطبخ" : "2 Separate Bedrooms + Dining Area",
                      specs: isAr ? "مطبخ تحضيري متكامل · غسالة ملابس · أمان وخصوصية تامة للعائلات" : "Kitchenette · Washing machine · Family Privacy",
                      perk: isAr ? "خصم خاص على الوجبات الإضافية" : "Special Dining Perks",
                      tag: isAr ? "مثالي للعائلات" : "Family Choice",
                    },
                  ].map((room, idx) => (
                    <div key={idx} className="p-5 rounded-2xl bg-white/5 hover:bg-white/10 transition border border-white/10 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-sm sm:text-base font-black text-white">{room.name}</h4>
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[11px] font-black border border-amber-400/30">
                          {room.tag}
                        </span>
                      </div>
                      <div className="text-xs text-amber-200/90 font-bold flex items-center gap-1.5">
                        <BedDouble className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{room.bed}</span>
                      </div>
                      <p className="text-xs text-slate-300 font-medium leading-relaxed">
                        {room.specs}
                      </p>
                      <div className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-black pt-1">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{room.perk}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* C. Amenities */}
            {activeTab === "amenities" && (
              <div className="rounded-3xl bg-slate-800/60 border border-white/10 p-6 sm:p-8 space-y-5 backdrop-blur-xl animate-in fade-in duration-300 shadow-md">
                <div className="flex items-center gap-2.5 text-amber-400 font-black text-lg sm:text-xl">
                  <Sparkles className="w-5 h-5" aria-hidden="true" />
                  <h2>{isAr ? "المرافق والخدمات المتوفرة" : "Key Amenities & Facilities"}</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {amenities.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-white/5 hover:bg-white/10 transition-colors border border-white/10 flex items-start gap-3.5"
                    >
                      <span className="w-10 h-10 rounded-xl bg-white/10 grid place-items-center shrink-0 mt-0.5">{item.icon}</span>
                      <div className="space-y-0.5">
                        <div className="font-black text-sm text-white">{item.title}</div>
                        <div className="text-xs text-slate-400 font-medium leading-relaxed">{item.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* D. Location */}
            {activeTab === "location" && (
              <div className="rounded-3xl bg-slate-800/60 border border-white/10 p-6 sm:p-8 space-y-5 backdrop-blur-xl animate-in fade-in duration-300 shadow-md">
                <div className="flex items-center gap-2.5 text-amber-400 font-black text-lg sm:text-xl">
                  <MapPin className="w-5 h-5" aria-hidden="true" />
                  <h2>{isAr ? "الموقع الجغرافي والمعالم المجاورة" : "Location & Surroundings"}</h2>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-medium">
                  {isAr
                    ? `يتمتع فندق ${hotel.name} بموقع استراتيجي متميز في ${hotel.city}، مع توفر خيارات وصول سهلة لشبكات الطرق ومواقف سيارات آمنة، وقرب تام من الأسواق والمعالم التاريخية.`
                    : `${hotel.name} offers a strategic location in ${hotel.city} with convenient transport access and secure parking.`}
                </p>

                {/* Map Action Box */}
                <div className="p-5 rounded-2xl bg-teal-900/40 border border-teal-400/30 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="space-y-1 text-right w-full sm:w-auto">
                    <div className="text-sm font-black text-white flex items-center gap-2">
                      <MapIcon className="w-4 h-4 text-teal-300" aria-hidden="true" />
                      <span>{isAr ? "توجيه نظام الملاحة (GPS)" : "GPS Direct Navigation"}</span>
                    </div>
                    <div className="text-xs text-slate-400 font-medium">
                      {hotel.address || `${hotel.city}، ليبيا`}
                    </div>
                  </div>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      hotel.mapsQuery || `${hotel.name} ${hotel.city} ليبيا`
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

          {/* Sticky Sidebar Column (4 cols) (ZERO PRICE NUMBERS - LUXURY CONCIERGE) */}
          <div className="lg:col-span-4 sticky top-20 space-y-4">
            
            {/* VIP Dallani Pass Card */}
            <div className="relative overflow-hidden rounded-3xl bg-amber-500/20 border border-amber-400/30 p-6 shadow-md backdrop-blur-xl space-y-5">
              <div className="absolute top-0 right-0 -mt-6 -mr-6 w-32 h-32 bg-amber-400/20 rounded-full blur-2xl pointer-events-none" />

              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-xs font-black border border-amber-400/30">
                  <Crown className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isAr ? "بطاقة الضيافة الحصرية" : "Delni VIP Pass"}</span>
                </div>
                <div className="text-xl sm:text-2xl font-black text-white">
                  {isAr ? "خصم معتمد 20% لرواد دلّني" : "Exclusive 20% Guest Perk"}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed font-medium">
                  {isAr
                    ? "أبلغ موظف الاستقبال أو أرسل استفسارك عبر واتساب موضحاً أنك من رواد (منصة دلّني) للاستفادة الفورية من الخصم المعتمد."
                    : "Mention Delni upon reservation to claim your exclusive 20% hospitality perk directly."}
                </p>
              </div>

              {/* Direct Actions (Ultra-Polished) */}
              <div className="space-y-3">
                <a
                  href={`tel:${hotel.phone}`}
                  className="w-full py-3.5 px-4 rounded-2xl bg-teal-600 hover:bg-teal-500 text-white font-black text-xs sm:text-sm transition flex items-center justify-center gap-2.5 shadow-md active:scale-98 cursor-pointer"
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  <span>{isAr ? `اتصال فوري بالاستقبال (${hotel.phone})` : `Call Front Desk (${hotel.phone})`}</span>
                </a>

                <a
                  href={`https://wa.me/218${hotel.phone.replace(/^0+/, "")}?text=${encodeURIComponent(
                    `مرحباً، أود الاستفسار عن إمكانية الحجز وتوافر الغرف لدى ${hotel.name} بعد الاطلاع عليه عبر منصة دلّني السياحية للاستفادة من خصم الـ 20%.`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs sm:text-sm transition flex items-center justify-center gap-2.5 shadow-md active:scale-98 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>{isAr ? "مراسلة واستعلام عبر واتساب" : "WhatsApp VIP Inquiry"}</span>
                </a>

                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    hotel.mapsQuery || `${hotel.name} ${hotel.city} ليبيا`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-3 px-4 rounded-2xl bg-white/10 hover:bg-white/20 text-slate-200 font-black text-xs transition flex items-center justify-center gap-2 border border-white/15"
                >
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                  <span>{isAr ? "عرض الموقع في خرائط Google" : "Open in Google Maps"}</span>
                </a>
              </div>

              {/* Verified Quick Stats */}
              <div className="pt-4 border-t border-white/10 text-xs text-slate-400 space-y-2.5 font-bold">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5"><ConciergeBell className="w-3.5 h-3.5" aria-hidden="true" /> {isAr ? "خدمة الاستقبال والكونسيرج:" : "Front Desk:"}</span>
                  <span className="text-emerald-400 font-black">{isAr ? "24 ساعة يومياً" : "24/7 Active"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5"><CreditCard className="w-3.5 h-3.5" aria-hidden="true" /> {isAr ? "طرق الدفع المعتمدة:" : "Payment:"}</span>
                  <span className="text-white font-black">{isAr ? "نقداً، بطاقات، سداد، تداول" : "Cash, Cards, Sadad"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" /> {isAr ? "حالة الاعتماد:" : "Status:"}</span>
                  <span className="text-amber-300 font-black">{isAr ? "شريك معتمد وموثق" : "Verified Partner"}</span>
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
              <h3 className="font-black text-base sm:text-lg">{hotel.name}</h3>
              <p className="text-xs text-slate-400 font-medium">
                {photoCaptions[activePhoto]?.title} ({activePhoto + 1} / {photos.length})
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label={isAr ? "إغلاق" : "Close"}
              className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Main Stage Image */}
          <div className="relative max-w-5xl mx-auto w-full my-auto flex items-center justify-center max-h-[70vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={photos[activePhoto]}
              alt={hotel.name}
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

function HotelsPage() {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";
  const [city, setCity] = useState("all");
  const [stars, setStars] = useState(0);
  const [propertyType, setPropertyType] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"near" | "stars" | "discount" | "name">("near");
  const [onlyDiscount, setOnlyDiscount] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedHotel, setSelectedHotel] = useState<HotelData | null>(null);
  const [likedHotels, setLikedHotels] = useState<Record<string, boolean>>({});

  // a search sent from the home page search box (?q=...)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) {
      setSearchQuery(q);
      setPropertyType("all");
    }
  }, []);

  const hotelsListingRef = useRef<HTMLElement>(null);
  const hotelsScrollRef = useRef<HTMLDivElement>(null);

  const scrollHotels = (direction: "left" | "right") => {
    if (hotelsScrollRef.current) {
      const offset = direction === "left" ? -460 : 460;
      hotelsScrollRef.current.scrollBy({ left: dir === "rtl" ? -offset : offset, behavior: "smooth" });
    }
  };

  const scrollToListing = () => {
    setTimeout(() => {
      hotelsListingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  // Check URL query parameters or sessionStorage for location passed from trips page
  useEffect(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const queryCity = urlParams.get("city") || sessionStorage.getItem("dallani_selected_city");
      if (queryCity) {
        setCity(queryCity);
        setPropertyType("all"); // Immediately show all hotels for this location!
        sessionStorage.removeItem("dallani_selected_city");
        scrollToListing();
      }
    } catch {}
  }, []);

  const [dbHotels, setDbHotels] = useState<HotelData[]>([]);
  // The welcome offer waits for the list, so it can name the real partners and their discounts
  const [hotelsLoaded, setHotelsLoaded] = useState(false);

  useEffect(() => {
    const fetchHotels = async () => {
      try {
        const liveHotels = await apiGetHotels();
        if (Array.isArray(liveHotels)) {
          const mapped: HotelData[] = liveHotels.map((item: any) => {
            const rawType = item.property_type || item.propertyType || "hotel";
            const cleanType =
              rawType === "resort" || rawType.includes("منتجع") ? "resort" :
              rawType === "apartment" || rawType.includes("شقق") ? "apartment" :
              rawType === "heritage" || rawType.includes("تراث") ? "heritage" : "hotel";
            return {
              id: item.hotel_id || item.id,
              name: item.hotel_name || item.name,
              city: item.city,
              address: item.address || "",
              mapsQuery: item.google_maps_url || `${item.hotel_name || item.name}+${item.city}`,
              phone: item.phone_number || item.phone,
              stars: Number(item.star_rating) || Number(item.stars) || 4,
              partnership_status: item.partnership_status || "شريك معتمد",
              propertyType: cleanType,
              description: item.description || "",
              working_hours: item.working_hours || "",
              discountPct: Number(item.discount_percentage) || Number(item.discountPct) || 0,
              contract_start_date: item.contract_start_date || "",
              contract_end_date: item.contract_end_date || "",
              amenities: Array.isArray(item.amenities) ? item.amenities : [],
              rating: Number(item.rating_avg) || 0,
              reviewsCount: Number(item.reviews_count) || 0,
              photos: hotelPhotos(item),
            };
          });
          setDbHotels(mapped);
          return;
        }
      } catch {}

      try {
        const stored = localStorage.getItem("dalni_hotels");
        if (stored) {
          const data = JSON.parse(stored);
          if (Array.isArray(data) && data.length > 0) {
            const mapped: HotelData[] = data.map((item: any) => {
              const rawType = item.property_type || item.propertyType || "hotel";
              const cleanType =
                rawType === "resort" || rawType.includes("منتجع") ? "resort" :
                rawType === "apartment" || rawType.includes("شقق") ? "apartment" :
                rawType === "heritage" || rawType.includes("تراث") ? "heritage" : "hotel";
              return {
                id: item.hotel_id || item.id,
                name: item.hotel_name || item.name,
                city: item.city,
                address: item.address || "",
                mapsQuery: item.google_maps_url || `${item.hotel_name || item.name}+${item.city}`,
                phone: item.phone_number || item.phone,
                stars: Number(item.star_rating) || Number(item.stars) || 4,
                partnership_status: item.partnership_status || "شريك معتمد",
                propertyType: cleanType,
                description: item.description || "",
                working_hours: item.working_hours || "",
                discountPct: Number(item.discount_percentage) || Number(item.discountPct) || 0,
                contract_start_date: item.contract_start_date || "",
                contract_end_date: item.contract_end_date || "",
                amenities: Array.isArray(item.amenities) ? item.amenities : [],
                rating: Number(item.rating_avg) || 0,
                reviewsCount: Number(item.reviews_count) || 0,
                photos: hotelPhotos(item),
              };
            });
            setDbHotels(mapped);
          }
        }
      } catch {}
    };

    fetchHotels().finally(() => setHotelsLoaded(true));
  }, []);

  const hotels = useMemo(() => {
    return dbHotels;
  }, [dbHotels]);

  // A link from the tourist's wishlist (?open=<id>) opens that hotel directly, once the list has loaded
  useEffect(() => {
    if (typeof window === "undefined") return;
    const id = (new URLSearchParams(window.location.search).get("open") || "").replace(/^"+|"+$/g, "");
    if (!id || hotels.length === 0) return;
    const found = hotels.find((x: any) => String(x.id) === id);
    if (found) {
      setSelectedHotel(found as any);
      const url = new URL(window.location.href);
      url.searchParams.delete("open");
      window.history.replaceState(null, "", url.toString());
    }
  }, [hotels]);

  const visible = useMemo(() => hotels.filter((h) => h.partnership_status !== "موقوف"), [hotels]);

  // Only the cities that have stays, with their counts
  const cities = useMemo(() => {
    const m = new Map<string, number>();
    for (const h of visible) if (h.city?.trim()) m.set(h.city.trim(), (m.get(h.city.trim()) ?? 0) + 1);
    return [...m.entries()].map(([name, count]) => ({ name, count })).sort((x, y) => y.count - x.count || x.name.localeCompare(y.name, "ar"));
  }, [visible]);

  const typeChips = useMemo(
    () =>
      [
        { id: "all", ar: "الكل", en: "All", img: "/assets/libya/hotel-corinthia-tripoli.jpg" },
        { id: "hotel", ar: "فنادق", en: "Hotels", img: "/assets/ai_hotel.jpg" },
        { id: "resort", ar: "منتجعات", en: "Resorts", img: "/assets/hotel_resort.jpg" },
        { id: "apartment", ar: "شقق فندقية", en: "Apartments", img: "/assets/dest-tripoli.jpg" },
        { id: "heritage", ar: "مخيمات صحراوية", en: "Desert camps", img: "/assets/dest-ghadames-alleys.jpg" },
      ]
        .map((c) => ({ ...c, count: c.id === "all" ? visible.length : visible.filter((h) => h.propertyType === c.id).length }))
        .filter((c) => c.id === "all" || c.count > 0),
    [visible],
  );

  const matching = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visible.filter((h) => {
      const matchCity = city === "all" || h.city.trim() === city;
      const matchStars = stars === 0 || h.stars >= stars;
      const matchType = propertyType === "all" || h.propertyType === propertyType;
      const matchDiscount = !onlyDiscount || (h.discountPct ?? 0) > 0;
      const matchSearch = !q || h.name.toLowerCase().includes(q) || h.city.toLowerCase().includes(q) || (h.address || "").toLowerCase().includes(q) || (h.amenities ?? []).some((a) => a.toLowerCase().includes(q));
      return matchCity && matchStars && matchType && matchDiscount && matchSearch;
    });
  }, [visible, city, stars, propertyType, onlyDiscount, searchQuery]);

  // The distance to every stay is measured from the tourist's position (GPS, or the city they choose)
  const nearby = useNearby(true);
  const origin = nearby.status === "ready" ? nearby.origin : null;
  const near = useMemo(() => orderByDistance(matching, (h) => String(h.id), (h) => ({ mapsUrl: h.mapsQuery, city: h.city }), origin, false), [matching, origin]);
  const filtered = useMemo(() => {
    const list = [...near.items];
    if (sortBy === "stars") list.sort((x, y) => y.stars - x.stars);
    else if (sortBy === "discount") list.sort((x, y) => (y.discountPct ?? 0) - (x.discountPct ?? 0));
    else if (sortBy === "name") list.sort((x, y) => x.name.localeCompare(y.name, "ar"));
    return list;
  }, [near.items, sortBy]);

  const activeCount = [propertyType !== "all", !!searchQuery.trim(), city !== "all", stars !== 0, onlyDiscount].filter(Boolean).length;
  const clearFilters = () => {
    setPropertyType("all");
    setSearchQuery("");
    setCity("all");
    setStars(0);
    setOnlyDiscount(false);
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA]" dir={dir}>
      <Header active="hotels" />

      {/* ── 1. HERO ── */}
      <div className="relative h-[420px] sm:h-[480px] overflow-hidden bg-[#0B1424]">
        <HeroSlideshow
          images={[
            "/assets/libya/hotel-tibesti-benghazi.jpg",
            "/assets/libya/hotel-corinthia-tripoli.jpg",
            "/assets/libya/hotel-radisson-mahary-tripoli.jpg",
            "/assets/libya/hotel-corinthia-convention-tripoli.jpg",
          ]}
          alt="الفنادق والإقامة في ليبيا"
          brightness="brightness-90"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/10 z-10" />
        <div className="relative z-20 h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-end pb-16 sm:pb-20 text-white">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight leading-[1.05] drop-shadow-[0_2px_12px_rgba(0,0,0,0.35)]">
            {isAr ? "فنادق وإقامة في ليبيا" : "Hotels & stays in Libya"}
          </h1>
          <p className="mt-4 text-white/95 max-w-2xl text-base sm:text-lg leading-relaxed">
            {isAr
              ? "فنادق ومنتجعات وشقق فندقية ومخيمات صحراوية في المدن الليبية: المرافق، الموقع على الخريطة ورقم التواصل المباشر — وخصومات خاصة لرواد دلّني."
              : "Hotels, resorts, apartments and desert camps across Libya: amenities, the map and a direct phone number — with special discounts for Delni visitors."}
          </p>
        </div>
      </div>

      {/* ── 2. FILTER PANEL: search, city and order on top; kinds of stay and quick filters below ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 sm:-mt-8 relative z-20 mb-8">
        <div className="bg-white rounded-3xl p-3 sm:p-4 shadow-[0_18px_40px_-24px_rgba(11,20,36,0.45)] text-[#0F172A] space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
            <label className="sm:col-span-2 lg:col-span-6 bg-[#F4F6F8] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#00736F]/30 transition p-3 rounded-2xl flex items-center gap-2.5 cursor-text">
              <span className="w-10 h-10 shrink-0 rounded-xl bg-[#00736F]/10 text-[#00736F] grid place-items-center"><Search className="w-5 h-5" aria-hidden="true" /></span>
              <span className="flex-1 min-w-0">
                <span className="text-xs font-bold text-slate-600 block mb-0.5">{isAr ? "ابحث عن فندق أو مرفق" : "Hotel or amenity"}</span>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (e.target.value.trim()) scrollToListing();
                  }}
                  placeholder={isAr ? "اسم الفندق، المدينة، أو مرفق مثل مسبح..." : "Name, city or an amenity like pool..."}
                  className="w-full h-7 text-sm font-bold text-[#0F172A] outline-none bg-transparent"
                />
              </span>
              {searchQuery && (
                <button type="button" onClick={() => setSearchQuery("")} aria-label={isAr ? "مسح البحث" : "Clear search"} className="w-8 h-8 shrink-0 grid place-items-center rounded-full text-slate-500 hover:bg-slate-200 cursor-pointer">
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </label>

            <label className="lg:col-span-3 bg-[#F4F6F8] p-3 rounded-2xl flex items-center gap-2.5 cursor-pointer">
              <span className="w-10 h-10 shrink-0 rounded-xl bg-[#00736F]/10 text-[#00736F] grid place-items-center"><MapPin className="w-5 h-5" aria-hidden="true" /></span>
              <span className="flex-1 min-w-0">
                <span className="text-xs font-bold text-slate-600 block mb-0.5">{isAr ? "المدينة" : "City"}</span>
                <select
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    scrollToListing();
                  }}
                  className="w-full h-7 text-sm font-bold text-[#0F172A] outline-none bg-transparent cursor-pointer"
                >
                  <option value="all">{isAr ? "كل المدن" : "All cities"}</option>
                  {city !== "all" && !cities.some((c) => c.name === city) && <option value={city}>{city}</option>}
                  {cities.map((c) => (
                    <option key={c.name} value={c.name}>{c.name} ({c.count})</option>
                  ))}
                </select>
              </span>
            </label>

            <label className="lg:col-span-3 bg-[#F4F6F8] p-3 rounded-2xl flex items-center gap-2.5 cursor-pointer">
              <span className="w-10 h-10 shrink-0 rounded-xl bg-[#D96B27]/10 text-[#D96B27] grid place-items-center"><ArrowUpDown className="w-5 h-5" aria-hidden="true" /></span>
              <span className="flex-1 min-w-0">
                <span className="text-xs font-bold text-slate-600 block mb-0.5">{isAr ? "الترتيب" : "Sort by"}</span>
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} className="w-full h-7 text-sm font-bold text-[#0F172A] outline-none bg-transparent cursor-pointer">
                  <option value="near">{isAr ? "الأقرب إليّ" : "Nearest to me"}</option>
                  <option value="stars">{isAr ? "الأعلى تصنيفاً (النجوم)" : "Most stars"}</option>
                  <option value="discount">{isAr ? "الأكبر خصماً" : "Biggest discount"}</option>
                  <option value="name">{isAr ? "الاسم (أ - ي)" : "Name (A - Z)"}</option>
                </select>
              </span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {typeChips.map((c) => {
              const on = propertyType === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPropertyType(c.id)}
                  className={`group h-11 ps-1 pe-3.5 rounded-full text-[13px] font-black inline-flex items-center gap-2 transition-all duration-200 cursor-pointer active:scale-[0.96] ${on ? "bg-[#0B1424] text-white shadow-[0_10px_24px_-14px_rgba(11,20,36,.9)]" : "bg-[#F4F6F8] text-slate-700 hover:bg-[#EAF4F3]"}`}
                >
                  <span className={`w-9 h-9 rounded-full overflow-hidden ring-2 transition ${on ? "ring-[#F2C46D]" : "ring-white"}`}>
                    <img src={c.img} alt="" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                  </span>
                  {isAr ? c.ar : c.en}
                  <span className={`text-[11px] tabular-nums px-1.5 rounded-full ${on ? "bg-white/15" : "bg-white text-slate-500"}`}>{c.count}</span>
                </button>
              );
            })}
            <span className="hidden sm:block w-px h-6 bg-slate-200 mx-1" aria-hidden="true" />
            <div role="group" aria-label={isAr ? "النجوم" : "Stars"} className="inline-flex items-center h-9 p-0.5 rounded-full bg-[#F4F6F8]">
              {[0, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={stars === n}
                  onClick={() => setStars(n)}
                  className={`h-8 px-3 rounded-full text-[12px] font-black inline-flex items-center gap-1 transition cursor-pointer ${stars === n ? "bg-white text-[#0F172A] shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
                >
                  {n === 0 ? (isAr ? "كل النجوم" : "Any") : (<>{n}+<Star className="w-3 h-3 fill-amber-400 text-amber-400" aria-hidden="true" /></>)}
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-pressed={onlyDiscount}
              onClick={() => setOnlyDiscount((v) => !v)}
              className={`h-9 px-3.5 rounded-full text-[13px] font-black inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${onlyDiscount ? "bg-[#FFF4EC] border-[#D96B27] text-[#B4541A]" : "bg-white border-dashed border-slate-300 text-slate-600 hover:border-[#D96B27]/60"}`}
            >
              <BadgePercent className="w-3.5 h-3.5" aria-hidden="true" />
              {isAr ? "بخصم لرواد دلّني" : "With a Delni discount"}
            </button>
            <span className="ms-auto inline-flex items-center gap-2">
              <span className="text-xs font-black text-[#00736F] bg-[#00736F]/10 px-2.5 py-1.5 rounded-lg tabular-nums">
                {filtered.length} {isAr ? (filtered.length >= 3 && filtered.length <= 10 ? "أماكن" : filtered.length === 1 ? "مكان" : "مكاناً") : "stays"}
              </span>
              {activeCount > 0 && (
                <button type="button" onClick={clearFilters} className="text-xs font-black text-slate-600 hover:text-[#B91C1C] underline underline-offset-2 cursor-pointer">
                  {isAr ? "مسح الفلاتر" : "Clear filters"}
                </button>
              )}
            </span>
          </div>

          {/* Where the distances are measured from */}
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
                <select value="" onChange={(e) => e.target.value && nearby.chooseCity(e.target.value)} className="h-8 px-2 rounded-lg border border-amber-200 bg-white text-xs font-bold cursor-pointer">
                  <option value="">{isAr ? "اختر مدينتك" : "Choose your city"}</option>
                  {LIBYA_CITIES.map((c) => (
                    <option key={c.ar} value={c.ar}>{isAr ? c.ar : c.en}</option>
                  ))}
                </select>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 sm:pb-28">
        <section ref={hotelsListingRef} id="hotels-listing-section" className="scroll-mt-24">
          <HotelResults
            list={filtered}
            loaded={hotelsLoaded}
            total={visible.length}
            spotlight={!!origin && sortBy === "near" && !searchQuery.trim() && filtered.length >= 3}
            grouped={activeCount === 0 && sortBy === "near"}
            distances={near.distances}
            isAr={isAr}
            onOpen={setSelectedHotel}
            onClear={clearFilters}
          />
        </section>
      </div>

      <DiscountWelcome
        kind="hotel"
        ready={hotelsLoaded}
        places={hotels
          .filter((h) => h.partnership_status !== "موقوف")
          .map((h) => ({ photo: h.photos[0] || "/assets/ai_hotel.jpg", discountPct: h.discountPct ?? 0 }))}
      />

      {/* Dynamic Animated Hotel Details Popup Modal */}
      <HotelDetailsModal
        hotel={selectedHotel}
        open={Boolean(selectedHotel)}
        onClose={() => setSelectedHotel(null)}
        onOpenNearby={(id) => {
          const found = hotels.find((h) => String(h.id) === id);
          if (found) setSelectedHotel(found);
        }}
      />


      <NearbyPromoAds page="hotel" origin={origin} isAr={isAr} />

      <Footer />
    </div>
  );
}

/** The list: the nearest stay wide on top, then rows side by side, one per city (or one row of results). */
function HotelResults({
  list,
  loaded,
  total,
  spotlight,
  grouped,
  distances,
  isAr,
  onOpen,
  onClear,
}: {
  list: HotelData[];
  loaded: boolean;
  total: number;
  spotlight: boolean;
  grouped: boolean;
  distances: Map<string, { km: number; approx: boolean }>;
  isAr: boolean;
  onOpen: (h: HotelData) => void;
  onClear: () => void;
}) {
  if (!loaded) {
    return (
      <div className="flex gap-4 overflow-hidden" aria-busy="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="shrink-0 w-[290px] rounded-[24px] bg-white ring-1 ring-slate-200/80 overflow-hidden">
            <div className="h-48 bg-slate-200 animate-pulse" />
            <div className="p-4 space-y-2">
              <div className="h-4 w-2/3 rounded bg-slate-200 animate-pulse" />
              <div className="h-3 w-1/2 rounded bg-slate-100 animate-pulse" />
              <div className="h-3 w-full rounded bg-slate-100 animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (!list.length) {
    return (
      <div className="flex flex-col sm:flex-row items-center gap-5 p-6 sm:p-8 bg-[#EAF4F3] rounded-3xl text-center sm:text-start">
        <span className="w-16 h-16 shrink-0 rounded-2xl bg-white text-[#00736F] grid place-items-center">
          {total ? <SearchX className="w-8 h-8" strokeWidth={1.75} aria-hidden="true" /> : <BedDouble className="w-8 h-8" strokeWidth={1.75} aria-hidden="true" />}
        </span>
        <div className="flex-1">
          <h3 className="text-xl font-black text-[#0F172A]">
            {total ? (isAr ? "لا توجد أماكن إقامة تطابق اختيارك" : "No stays match your choice") : isAr ? "تُضاف أماكن الإقامة قريباً" : "Stays are coming soon"}
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
            {total
              ? isAr ? "جرّب مدينة أخرى أو نجوماً أقل، أو امسح الفلاتر لترى كل الأماكن." : "Try another city or fewer stars, or clear the filters."
              : isAr ? "تعمل إدارة دلّني على اعتماد شركاء جدد في المدن الليبية." : "Delni is onboarding partners across Libyan cities."}
          </p>
        </div>
        {total > 0 && (
          <button type="button" onClick={onClear} className="press shrink-0 h-11 px-6 rounded-full bg-[#00736F] hover:bg-[#005B57] text-white font-black text-sm transition-colors cursor-pointer">
            {isAr ? "مسح الفلاتر" : "Clear filters"}
          </button>
        )}
      </div>
    );
  }

  const first = spotlight ? list[0] : null;
  const rest = first ? list.slice(1) : list;
  const id = (h: HotelData) => String(h.id);
  const count = (n: number) => (isAr ? `${n} ${n === 1 ? "مكان" : n === 2 ? "مكانان" : n <= 10 ? "أماكن" : "مكاناً"}` : `${n} stay${n === 1 ? "" : "s"}`);
  const sub = (l: HotelData[]) => {
    const d = l.filter((h) => (h.discountPct ?? 0) > 0).length;
    return d ? `${count(l.length)} · ${isAr ? `${d} بخصم لرواد دلّني` : `${d} with a Delni discount`}` : count(l.length);
  };

  type Row = { key: string; title: string; sub: string; items: HotelData[] };
  const rows: Row[] = [];
  if (!grouped) {
    rows.push({ key: "results", title: first ? (isAr ? "أماكن أخرى" : "More stays") : isAr ? "النتائج" : "Results", sub: sub(rest), items: rest });
  } else {
    const byCity = new Map<string, HotelData[]>();
    for (const h of rest) byCity.set(h.city.trim() || "—", [...(byCity.get(h.city.trim() || "—") ?? []), h]);
    const km = (h: HotelData) => distances.get(id(h))?.km ?? Number.POSITIVE_INFINITY;
    const groups = [...byCity.entries()].map(([city, items]) => ({ city, items, near: Math.min(...items.map(km)) }));
    groups.sort((a, b) => a.near - b.near || b.items.length - a.items.length || a.city.localeCompare(b.city, "ar"));
    const singles = groups.filter((g) => g.items.length === 1);
    for (const g of groups) if (g.items.length > 1 || singles.length < 2) rows.push({ key: g.city, title: isAr ? `الإقامة في ${g.city}` : `Stays in ${g.city}`, sub: sub(g.items), items: g.items });
    if (singles.length >= 2) rows.push({ key: "others", title: isAr ? "مدن أخرى" : "Other cities", sub: singles.map((g) => g.city).join(isAr ? "، " : ", "), items: singles.map((g) => g.items[0]) });
  }

  return (
    <div className="space-y-10">
      {first && <SpotlightHotel h={first} distance={distances.get(id(first))} isAr={isAr} onOpen={() => onOpen(first)} />}
      {rows.filter((r) => r.items.length).map((row, ri) => (
        <ShelfRow key={row.key} title={row.title} sub={row.sub} icon={row.key === "results" ? "results" : "pin"} isAr={isAr} index={ri}>
          {(seen, wasDrag) =>
            row.items.map((h, i) => (
              <HotelCard
                key={id(h)}
                h={h}
                index={i}
                seen={seen}
                distance={distances.get(id(h))}
                isAr={isAr}
                onOpen={() => !wasDrag() && onOpen(h)}
                className="shrink-0 snap-start w-[78vw] max-w-[300px] sm:w-[290px]"
              />
            ))
          }
        </ShelfRow>
      ))}
    </div>
  );
}
