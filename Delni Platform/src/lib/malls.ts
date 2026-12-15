import {
  Baby,
  Banknote,
  Clapperboard,
  Coffee,
  Dumbbell,
  Gamepad2,
  Gem,
  HeartPulse,
  Moon,
  MoveVertical,
  Accessibility,
  ShoppingCart,
  Shirt,
  Smartphone,
  SquareParking,
  Store,
  Toilet,
  UtensilsCrossed,
  Wifi,
  type LucideIcon,
} from "lucide-react";

/** A mall or shopping centre as the pages use it (mapped from the `malls` table). */
export type Mall = {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  description: string;
  openingTime: string; // HH:MM
  closingTime: string; // HH:MM, may be after midnight
  closedDay: string | null; // weekly closing day in Arabic, or null
  hoursNote: string;
  storesCount: number | null;
  floorsCount: number | null;
  mapsUrl: string;
  discountPct: number;
  status: string;
  services: string[];
  photos: string[];
  contractStart: string;
  contractEnd: string;
};

export const MALL_FALLBACK_PHOTO = "/assets/dest-tripoli.jpg";

export function mapMall(r: any): Mall {
  const photos = [1, 2, 3, 4, 5]
    .map((i) => r[`mall_image_${i}`])
    .filter((p: unknown): p is string => typeof p === "string" && p.trim().length > 0);
  return {
    id: String(r.mall_id ?? ""),
    name: String(r.mall_name || ""),
    city: String(r.city || ""),
    address: String(r.address || ""),
    phone: String(r.phone_number || ""),
    description: String(r.description || ""),
    openingTime: String(r.opening_time || "10:00").slice(0, 5),
    closingTime: String(r.closing_time || "22:00").slice(0, 5),
    closedDay: r.closed_day ? String(r.closed_day) : null,
    hoursNote: String(r.hours_note || ""),
    storesCount: r.stores_count != null && r.stores_count !== "" ? Number(r.stores_count) : null,
    floorsCount: r.floors_count != null && r.floors_count !== "" ? Number(r.floors_count) : null,
    mapsUrl: String(r.google_maps_url || ""),
    discountPct: Number(r.discount_percentage) || 0,
    status: String(r.partnership_status || "نشط"),
    services: Array.isArray(r.services) ? r.services.map(String) : [],
    photos: photos.length ? photos : [MALL_FALLBACK_PHOTO],
    contractStart: String(r.contract_start_date || "").slice(0, 10),
    contractEnd: String(r.contract_end_date || "").slice(0, 10),
  };
}

/* ---------------- Opening hours (always read in Libya's time) ---------------- */

export const WEEK_DAYS_AR = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
const DAY_EN: Record<string, string> = {
  السبت: "Saturday", الأحد: "Sunday", الاثنين: "Monday", الثلاثاء: "Tuesday", الأربعاء: "Wednesday", الخميس: "Thursday", الجمعة: "Friday",
};
// JavaScript's getDay() order (Sunday = 0)
const JS_DAY_AR = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};

function libyaNow(): { day: string; prevDay: string; mins: number } {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Tripoli", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const idx = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { day: JS_DAY_AR[idx], prevDay: JS_DAY_AR[(idx + 6) % 7], mins: Number(get("hour")) * 60 + Number(get("minute")) };
}

/** 10:00 → «10:00 ص» / "10:00 AM" */
export function formatTime(hhmm: string, isAr: boolean): string {
  const total = minutes(hhmm);
  const h = Math.floor(total / 60);
  const m = total % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const suffix = h < 12 ? (isAr ? "ص" : "AM") : isAr ? "م" : "PM";
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function hoursLabel(mall: Mall, isAr: boolean): string {
  if (mall.openingTime === "00:00" && mall.closingTime === "23:59") return isAr ? "مفتوح 24 ساعة" : "Open 24 hours";
  return `${formatTime(mall.openingTime, isAr)} – ${formatTime(mall.closingTime, isAr)}`;
}

export function closedDayLabel(day: string | null, isAr: boolean): string {
  if (!day) return isAr ? "يعمل طوال أيام الأسبوع" : "Open every day";
  return isAr ? `مغلق يوم ${day}` : `Closed on ${DAY_EN[day] || day}`;
}

export type OpenState = { open: boolean; label: string; hint: string };

/** Whether the mall is open right now in Libya, with a short hint ("يغلق 11:00 م" / "يفتح 10:00 ص"). */
export function openState(mall: Mall, isAr: boolean): OpenState {
  const { day, prevDay, mins } = libyaNow();
  const o = minutes(mall.openingTime);
  const c = minutes(mall.closingTime);
  const overnight = c <= o; // e.g. 10:00 → 01:00
  let open: boolean;
  if (mall.openingTime === "00:00" && mall.closingTime === "23:59") open = mall.closedDay !== day;
  else if (!overnight) open = mall.closedDay !== day && mins >= o && mins < c;
  // After midnight the evening belongs to yesterday's opening
  else open = (mall.closedDay !== day && mins >= o) || (mall.closedDay !== prevDay && mins < c);

  if (open) {
    return { open, label: isAr ? "مفتوح الآن" : "Open now", hint: isAr ? `يغلق ${formatTime(mall.closingTime, true)}` : `Closes ${formatTime(mall.closingTime, false)}` };
  }
  const closedToday = mall.closedDay === day;
  const opensLaterToday = !closedToday && mins < o;
  return {
    open,
    label: isAr ? "مغلق الآن" : "Closed now",
    hint: opensLaterToday
      ? isAr ? `يفتح ${formatTime(mall.openingTime, true)}` : `Opens ${formatTime(mall.openingTime, false)}`
      : isAr ? `يفتح غداً ${formatTime(mall.openingTime, true)}` : `Opens tomorrow ${formatTime(mall.openingTime, false)}`,
  };
}

/* ---------------- Services ---------------- */

export const MALL_SERVICES: { ar: string; en: string; icon: LucideIcon }[] = [
  { ar: "مواقف سيارات", en: "Parking", icon: SquareParking },
  { ar: "سوبرماركت", en: "Supermarket", icon: ShoppingCart },
  { ar: "مطاعم ومقاهٍ", en: "Restaurants & cafés", icon: UtensilsCrossed },
  { ar: "محلات أزياء", en: "Fashion stores", icon: Shirt },
  { ar: "إلكترونيات وهواتف", en: "Electronics & phones", icon: Smartphone },
  { ar: "مجوهرات وعطور", en: "Jewellery & perfume", icon: Gem },
  { ar: "ألعاب أطفال", en: "Kids' play area", icon: Gamepad2 },
  { ar: "سينما", en: "Cinema", icon: Clapperboard },
  { ar: "صراف آلي", en: "ATM", icon: Banknote },
  { ar: "مصلى", en: "Prayer room", icon: Moon },
  { ar: "دورات مياه", en: "Restrooms", icon: Toilet },
  { ar: "غرفة رعاية الأطفال", en: "Baby care room", icon: Baby },
  { ar: "مصاعد وسلالم متحركة", en: "Lifts & escalators", icon: MoveVertical },
  { ar: "مداخل لذوي الإعاقة", en: "Wheelchair access", icon: Accessibility },
  { ar: "إنترنت مجاني", en: "Free Wi-Fi", icon: Wifi },
  { ar: "صيدلية", en: "Pharmacy", icon: HeartPulse },
  { ar: "نادٍ رياضي", en: "Gym", icon: Dumbbell },
  { ar: "مقهى", en: "Café", icon: Coffee },
];

export function serviceInfo(name: string): { label: (isAr: boolean) => string; icon: LucideIcon } {
  const known = MALL_SERVICES.find((s) => s.ar === name || s.en.toLowerCase() === name.toLowerCase());
  return { label: (isAr) => (known ? (isAr ? known.ar : known.en) : name), icon: known?.icon ?? Store };
}
