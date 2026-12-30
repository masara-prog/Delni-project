import { useEffect, useRef, useState } from "react";
import heroImg from "@/assets/hero-leptis.jpg";
import { useLanguage } from "@/lib/i18n";
import { FavoriteButton } from "@/components/FavoriteButton";
import { BackClose } from "@/components/BackClose";
import { mapsHref } from "@/components/PlaceDetailsShell";
import type { CityDestinationItem } from "@/lib/attractionsData";
import { Check, ChevronLeft, ChevronRight, Navigation, X } from "lucide-react";

/** Stand-in for a landmark whose highlights were never entered; the details window leaves it out. */
const GENERIC_HIGHLIGHTS = ["أبرز المعالم الأثرية والمحطات التاريخية", "المعالم الطبيعية والواحات", "الأسواق التراثية والمقاهي الأصيلة"];

/**
 * A landmark (places_tourist row from GET /api/places) in the shape the landmark details window reads.
 * Shared by the landmarks page and the trip pages, so a landmark opens the same window everywhere.
 */
export function placeToLandmark(p: any, idx = 0): CityDestinationItem {
  let hl: string[] = [];
  if (Array.isArray(p.highlights)) {
    hl = p.highlights;
  } else if (typeof p.highlights === "string") {
    hl = p.highlights.split(/[،,\n]+/).map((s: string) => s.trim()).filter(Boolean);
  }
  if (hl.length === 0) {
    hl = GENERIC_HIGHLIGHTS;
  }

  const cityName = p.place_name || p.city || `مدينة سياحية ${idx + 1}`;
  const region = p.region || "ليبيا";
  const image = p.place_image || heroImg;

  return {
    id: String(p.place_id || p.id || idx),
    name: cityName,
    nameEn: p.nameEn || cityName,
    shortName: cityName,
    shortNameEn: p.nameEn || cityName,
    subtitle: p.city && p.city !== cityName ? `${p.city} — ${region}` : `${region}`,
    subtitleEn: p.region || "Libya",
    region: region,
    img: image,
    description: p.description || `استكشف مدينة ${cityName} وأبرز معالمها ومحطاتها السياحية في ليبيا.`,
    descriptionEn: p.description || `Explore the historical highlights and landmarks of ${cityName}.`,
    landmarksCount: hl.length,
    categoryTag: p.category || "مدينة سياحية",
    categoryTagEn: p.category || "Touristic City",
    mapQuery: `${cityName} ليبيا`,
    highlights: hl,
    highlightsEn: hl,
    photos: [image],
    hasDailyTrip: true,
    hasWeeklyTrip: true,
    hasPrivateTrip: true,
    startPriceLYD: 120,
    dailyTripsInfo: "رحلات يومية منتظمة ورحلات خاصة مخصصة",
    dailyTripsInfoEn: "Regular daily trips & custom private tours",
    availableTripTypes: ["private", "daily"],
  } as CityDestinationItem;
}

export function LandmarkDetailsModal(props: { city: CityDestinationItem | null; onClose: () => void; onBookPrivate: () => void }) {
  return props.city ? <LandmarkWindow key={props.city.id} {...props} city={props.city} /> : null;
}

const UNESCO_IDS = ["city-khoms", "city-sabratha", "city-ghadames", "city-cyrene", "city-tadrart"];
// Landmarks carry the city's name as the admin entered it: Leptis Magna is «الخمس», Sabratha is also written «صبراته»
const UNESCO_NAMES = ["لبدة", "الخمس", "صبراتة", "صبراته", "غدامس", "شحات", "أكاكوس"];

/** One calm page about the landmark: its photo on one side; the text and highlights scroll on the other. */
function LandmarkWindow({ city, onClose, onBookPrivate }: { city: CityDestinationItem; onClose: () => void; onBookPrivate: () => void }) {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";
  const t = (ar: string, en: string) => (isAr ? ar : en);

  const [photoIdx, setPhotoIdx] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);

  const isUnesco = Boolean((city as any).isUnesco) || UNESCO_IDS.includes(city.id) || UNESCO_NAMES.some((n) => city.name.includes(n));

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCloseRef.current();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus?.({ preventScroll: true });
    };
  }, []);

  const name = isAr ? city.name : city.nameEn || city.name;
  const about = isAr ? city.description : city.descriptionEn || city.description;
  const kind = [isAr ? city.categoryTag : city.categoryTagEn || city.categoryTag, isAr ? city.subtitle : city.subtitleEn].filter(Boolean).join(t("، ", ", "));
  const photos = [city.img, ...(city.photos ?? [])].filter((src, i, all) => src && all.indexOf(src) === i);
  if (!photos.length) photos.push(heroImg);
  const highlights = city.highlights === GENERIC_HIGHLIGHTS ? [] : city.highlights;
  const mapsUrl = mapsHref(city.mapQuery || city.name);
  const step = (by: number) => setPhotoIdx((n) => (n + by + photos.length) % photos.length);

  const round = "w-11 h-11 rounded-full bg-white text-[#0F172A] hover:bg-[#E6F2F1] grid place-items-center cursor-pointer transition-colors";
  const button = "press h-13 min-h-[52px] px-6 rounded-xl text-base font-bold inline-flex items-center justify-center gap-2.5 cursor-pointer transition-colors";

  // On a wide window the name stays put while the text scrolls; on a phone it follows the photo
  const heading = (className: string) => (
    <header className={className}>
      <h2 className="text-[34px] sm:text-[42px] font-bold leading-[1.2] tracking-tight [text-wrap:balance]">{name}</h2>
      <p className="mt-2 text-base leading-relaxed text-slate-600">{kind}</p>
    </header>
  );
  const photo = (className: string) => (
    <div className={`relative overflow-hidden bg-[#DCEBE9] ${className}`}>
      {photos.map((src, n) => (
        <img key={src} src={src} alt={n === photoIdx ? name : ""} decoding="async" className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${n === photoIdx ? "opacity-100" : "opacity-0"}`} />
      ))}
      {photos.length > 1 && (
        <div className="absolute bottom-4 start-4 flex gap-2">
          <button type="button" onClick={() => step(-1)} aria-label={t("الصورة السابقة", "Previous photo")} className={round}><ChevronRight className="w-5 h-5 ltr:rotate-180" aria-hidden="true" /></button>
          <button type="button" onClick={() => step(1)} aria-label={t("الصورة التالية", "Next photo")} className={round}><ChevronLeft className="w-5 h-5 ltr:rotate-180" aria-hidden="true" /></button>
        </div>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-[160] bg-[#04201E]/85 flex items-end sm:items-center justify-center sm:p-6 animate-in fade-in duration-200" dir={dir} onClick={onClose}>
      <BackClose onClose={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={name}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[1080px] h-[92dvh] sm:h-[min(700px,90dvh)] bg-white text-[#0F172A] rounded-t-3xl sm:rounded-3xl overflow-hidden grid md:grid-cols-[5fr_6fr] motion-safe:animate-in motion-safe:slide-in-from-bottom-4 duration-300"
      >
        {photo("hidden md:block")}

        <div className="flex flex-col min-h-0">
          {heading("hidden md:block shrink-0 ps-9 pe-32 pt-8 pb-5")}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain [scrollbar-width:thin] [scrollbar-color:#B9D6D3_transparent]">
            {photo("md:hidden h-60")}
            <div className="px-5 sm:px-9 pt-6 md:pt-1 pb-10 space-y-9">
              {heading("md:hidden")}

              {about && <p className="text-[17px] leading-[1.95] whitespace-pre-line [text-wrap:pretty]">{about}</p>}

              {highlights.length > 0 && (
                <section>
                  <h3 className="text-2xl font-bold">{t("لا تفوّت", "Don't miss")}</h3>
                  <ul className="mt-4 grid sm:grid-cols-2 gap-x-6 gap-y-3">
                    {highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2.5 text-[17px] leading-relaxed"><Check className="w-5 h-5 mt-1 shrink-0 text-[#00736F]" aria-hidden="true" />{h}</li>
                    ))}
                  </ul>
                </section>
              )}

              <section className="rounded-2xl bg-[#E6F2F1] p-5">
                <h3 className="text-lg font-bold text-[#005F5B]">{isUnesco ? t("موقع تراث عالمي (اليونسكو)", "UNESCO World Heritage site") : t("زره برحلة خاصة", "Visit on a private trip")}</h3>
                <p className="mt-1 text-base leading-relaxed">
                  {isUnesco
                    ? t("يُزار ضمن الرحلات المجدولة فقط، حمايةً للآثار.", "Visited on scheduled tours only, to protect the site.")
                    : t("تختار المركبة والمرشد، وتحدد وقت الانطلاق ومكانه.", "Choose the vehicle and guide, and set when and where you leave.")}
                </p>
              </section>
            </div>
          </div>

          <footer className="shrink-0 bg-white px-5 sm:px-9 py-4 flex flex-col-reverse sm:flex-row gap-2.5 shadow-[0_-10px_24px_-18px_rgba(4,32,30,.45)]">
            {!isUnesco && <button type="button" onClick={onBookPrivate} className={`${button} flex-[1.5] bg-[#C4571A] hover:bg-[#A94813] text-white`}>{t("صمّم رحلة خاصة", "Plan a private trip")}</button>}
            <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className={`${button} flex-1 ${isUnesco ? "bg-[#00736F] hover:bg-[#005F5B] text-white" : "bg-[#E6F2F1] hover:bg-[#D5E8E6] text-[#005F5B]"}`}>
              <Navigation className="w-5 h-5" aria-hidden="true" />{isUnesco ? t("الاتجاهات على الخريطة", "Directions on the map") : t("الاتجاهات", "Directions")}
            </a>
          </footer>
        </div>

        <div className="absolute top-4 end-4 flex items-center gap-2">
          <FavoriteButton itemType="landmark" itemId={city.id} itemTitle={city.name} size="md" className="!w-11 !h-11 !shadow-none" />
          <button ref={closeRef} type="button" onClick={onClose} aria-label={t("إغلاق", "Close")} className={`${round} !bg-[#E6F2F1] hover:!bg-[#D5E8E6]`}><X className="w-5 h-5" aria-hidden="true" /></button>
        </div>
      </div>
    </div>
  );
}
