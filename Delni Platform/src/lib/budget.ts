/**
 * «هل يكفي مصروفك؟»: the tourist says how much money they will carry and for how many people, answers a few questions
 * about how they like to spend, and we tell them whether it is enough, how much is missing, or how much is left.
 * Amounts in Libyan dinars.
 * Prices are typical 2026 estimates for Libya (not quotes): they are kept here in one place so they can be updated.
 */

export type RoomType = "economy" | "standard" | "vip" | "camp";
export type MealLevel = "popular" | "mid" | "fine";
export type TicketPlan = "all" | "some" | "none";
export type Spend = "none" | "low" | "mid" | "high";
export type LocalTransport = "none" | "taxi" | "car";
export type HotelNeed = "yes" | "no" | "included";
export type TravelStyle = "saver" | "balanced" | "comfort";
export type Priority = "stay" | "food" | "experiences" | "gifts";
export type Payment = "cash" | "card" | "mixed";
export type Arrival = "here" | "road" | "air";
export type ShopKey = "crafts" | "clothes" | "sweets" | "perfume" | "silver";

export const PRICES = {
  // One room for one night (two adults share a room; children stay with them)
  room: { economy: 150, standard: 280, vip: 650, camp: 220 } as Record<RoomType, number>,
  // One meal for one adult (a child counts as CHILD_SHARE of an adult)
  meal: {
    breakfast: { popular: 12, mid: 25, fine: 55 },
    lunch: { popular: 30, mid: 60, fine: 130 },
    dinner: { popular: 30, mid: 70, fine: 150 },
  } as Record<"breakfast" | "lunch" | "dinner", Record<MealLevel, number>>,
  // A landmark or museum ticket for one adult
  ticket: { local: 10, foreign: 25 },
  // Cafés and drinks, per person per day
  cafe: { none: 0, low: 10, mid: 25, high: 45 } as Record<Spend, number>,
  // Getting around inside the cities, for the whole group per day
  transport: { none: 0, taxi: 45, car: 210 } as Record<LocalTransport, number>,
  // Gifts and souvenirs, per adult for the whole trip (used when no shopping category is picked)
  gifts: { none: 0, low: 60, mid: 180, high: 400 } as Record<Spend, number>,
  // What a tourist buys in Libya, per adult for the whole trip at a «mid» level
  shop: { crafts: 90, clothes: 160, sweets: 60, perfume: 70, silver: 220 } as Record<ShopKey, number>,
  // How much of each picked category: a little, some, a lot
  shopLevel: { none: 0, low: 0.6, mid: 1, high: 1.8 } as Record<Spend, number>,
  // Reaching the trip's starting city and back, per adult (a child pays CHILD_SHARE)
  arrival: { here: 0, road: 70, air: 460 } as Record<Arrival, number>,
  // A licensed Delni guide for the group, per day
  guide: 250,
  // A local SIM with internet, per adult
  sim: 30,
  // Paid activities (boat, quad bike, desert camp…), per person per day
  activities: { none: 0, low: 30, mid: 80, high: 160 } as Record<Spend, number>,
};
export const CHILD_SHARE = 0.6;
export const RESERVE_SHARE = 0.1; // what we suggest keeping aside for the unexpected

export type BudgetAnswers = {
  tripId: string | null; // a Delni trip, or null for the tourist's own trip
  tripTitle: string;
  seatPrice: number; // per seat, after any running offer
  days: number;
  adults: number;
  children: number;
  foreign: boolean;
  hotel: HotelNeed;
  nights: number;
  room: RoomType;
  meals: { breakfast: boolean; lunch: boolean; dinner: boolean };
  mealLevel: MealLevel;
  stations: number;
  tickets: TicketPlan;
  cafe: Spend;
  transport: LocalTransport;
  gifts: Spend;
  sim: boolean;
  activities: Spend;
  tripPaid: boolean; // the seats are already paid: the money is for spending only
  budget: number; // what the tourist will carry for the whole group; 0 = not given
  style: TravelStyle; // how they like to travel (sets sensible choices in one tap)
  priority: Priority; // what they would rather spend on when money is tight
  reserveShare: number; // kept aside for the unexpected: 0, 0.05, 0.1 or 0.15
  payment: Payment; // cash is the norm in Libya: shapes the advice
  arrival: Arrival; // already in the starting city, by road, or by air
  guideDays: number; // days with a private Delni guide
  shop: Record<ShopKey, boolean>; // what they will buy (gifts level = how much of it)
};

export const DEFAULT_ANSWERS: BudgetAnswers = {
  tripId: null,
  tripTitle: "",
  seatPrice: 0,
  days: 1,
  adults: 2,
  children: 0,
  foreign: false,
  hotel: "no",
  nights: 0,
  room: "standard",
  meals: { breakfast: false, lunch: true, dinner: false },
  mealLevel: "mid",
  stations: 3,
  tickets: "all",
  cafe: "low",
  transport: "none",
  gifts: "low",
  sim: false,
  activities: "none",
  tripPaid: false,
  budget: 1000,
  style: "balanced",
  priority: "experiences",
  reserveShare: RESERVE_SHARE,
  payment: "cash",
  arrival: "here",
  guideDays: 0,
  shop: { crafts: true, clothes: false, sweets: true, perfume: false, silver: false },
};

/** One tap on a travel style sets the room, food, cafés, gifts and activities to match it. */
export const STYLE_PRESETS: Record<TravelStyle, Pick<BudgetAnswers, "room" | "mealLevel" | "cafe" | "gifts" | "activities">> = {
  saver: { room: "economy", mealLevel: "popular", cafe: "low", gifts: "low", activities: "none" },
  balanced: { room: "standard", mealLevel: "mid", cafe: "low", gifts: "low", activities: "low" },
  comfort: { room: "vip", mealLevel: "fine", cafe: "mid", gifts: "mid", activities: "mid" },
};

export type BudgetLineKey = "trip" | "arrival" | "hotel" | "food" | "tickets" | "cafe" | "activities" | "guide" | "transport" | "gifts" | "sim";
export type BudgetLine = { key: BudgetLineKey; label: string; value: number; detail: string; color: string };

export const LINE_META: Record<BudgetLineKey, { label: string; color: string }> = {
  trip: { label: "مقاعد الرحلة", color: "#00736F" },
  arrival: { label: "الوصول والعودة", color: "#334155" },
  hotel: { label: "الإقامة", color: "#0B4F57" },
  food: { label: "الوجبات", color: "#D96B27" },
  tickets: { label: "تذاكر المحطات", color: "#B45309" },
  cafe: { label: "المقاهي والمشروبات", color: "#9A3412" },
  activities: { label: "الأنشطة والتجارب", color: "#0E7490" },
  guide: { label: "مرشد سياحي خاص", color: "#15803D" },
  transport: { label: "التنقل داخل المدن", color: "#0369A1" },
  gifts: { label: "التسوق والهدايا", color: "#7C3AED" },
  sim: { label: "شريحة الاتصال", color: "#64748B" },
};

const round10 = (n: number) => Math.round(n / 10) * 10;

export const SHOP_LABELS: Record<ShopKey, string> = { crafts: "حرف يدوية", clothes: "ملابس تقليدية", sweets: "تمور وحلويات", perfume: "عطور وبخور", silver: "فضة ومجوهرات" };

/** Shopping for the whole trip: the picked categories at the chosen level, per adult. */
function shopValue(a: BudgetAnswers): number {
  const picked = (Object.keys(PRICES.shop) as ShopKey[]).filter((k) => a.shop?.[k]);
  if (!picked.length) return PRICES.gifts[a.gifts] * a.adults;
  return picked.reduce((sum, k) => sum + PRICES.shop[k], 0) * PRICES.shopLevel[a.gifts] * a.adults;
}
function shopDetail(a: BudgetAnswers): string {
  const picked = (Object.keys(PRICES.shop) as ShopKey[]).filter((k) => a.shop?.[k]);
  return picked.length && a.gifts !== "none" ? picked.map((k) => SHOP_LABELS[k]).join("، ") : "";
}

/** Rooms for the stay: two adults a room, and no more than three people in a room with the children */
export function roomsFor(adults: number, children: number): number {
  return Math.max(1, Math.ceil(adults / 2), Math.ceil((adults + children) / 3));
}

/** Taxis (4 seats) or rented cars (5 seats) the group needs at the same time */
export function vehiclesFor(transport: LocalTransport, people: number): number {
  if (transport === "none") return 0;
  return Math.max(1, Math.ceil(people / (transport === "car" ? 5 : 4)));
}

export function estimate(a: BudgetAnswers) {
  const people = a.adults + a.children;
  const eaters = a.adults + a.children * CHILD_SHARE;
  // A room takes two adults, and at most three people with the children (two adults and a child)
  const rooms = roomsFor(a.adults, a.children);
  // Getting around: a taxi takes 4 people and a rented car 5, so a bigger group needs more of them
  const vehicles = vehiclesFor(a.transport, people);
  const forPeople = people > 1 ? ` لـ ${people} أشخاص` : "";
  const nights = a.hotel === "yes" ? a.nights : 0;
  const ticketStations = a.tickets === "all" ? a.stations : a.tickets === "some" ? Math.ceil(a.stations / 2) : 0;
  const ticketPrice = a.foreign ? PRICES.ticket.foreign : PRICES.ticket.local;
  const perMeal = (["breakfast", "lunch", "dinner"] as const).filter((m) => a.meals[m]).reduce((s, m) => s + PRICES.meal[m][a.mealLevel], 0);
  const mealsCount = (["breakfast", "lunch", "dinner"] as const).filter((m) => a.meals[m]).length;

  const raw: Record<BudgetLineKey, { value: number; detail: string }> = {
    trip: { value: a.tripPaid ? 0 : a.seatPrice * people, detail: a.tripId ? `${people} مقعد × ${a.seatPrice.toLocaleString("en")} د.ل` : "" },
    hotel: { value: PRICES.room[a.room] * rooms * nights, detail: nights ? `${nights} ليلة × ${rooms} ${rooms === 1 ? "غرفة" : "غرف"} × ${PRICES.room[a.room]} د.ل${forPeople}` : "" },
    food: { value: perMeal * eaters * a.days, detail: mealsCount ? `${mealsCount} ${mealsCount === 1 ? "وجبة" : "وجبات"} يومياً × ${a.days} ${a.days === 1 ? "يوم" : "أيام"}${forPeople}` : "" },
    tickets: { value: ticketPrice * ticketStations * (a.adults + a.children * 0.5), detail: ticketStations ? `${ticketStations} محطة × ${ticketPrice} د.ل للشخص` : "" },
    cafe: { value: PRICES.cafe[a.cafe] * people * a.days, detail: "" },
    activities: { value: PRICES.activities[a.activities] * (a.adults + a.children * CHILD_SHARE) * a.days, detail: "" },
    transport: {
      value: PRICES.transport[a.transport] * vehicles * a.days,
      detail: a.transport === "car" ? `إيجار ${vehicles === 1 ? "سيارة" : `${vehicles} سيارات`} مع الوقود${forPeople}` : a.transport === "taxi" ? `سيارات أجرة${vehicles > 1 ? ` (${vehicles} سيارات معاً)` : ""}${forPeople}` : "",
    },
    arrival: { value: PRICES.arrival[a.arrival ?? "here"] * (a.adults + a.children * CHILD_SHARE), detail: a.arrival === "air" ? "طيران داخلي ذهاباً وعودة" : a.arrival === "road" ? "حافلة أو سيارة بين المدن" : "" },
    guide: { value: PRICES.guide * Math.min(a.guideDays ?? 0, a.days), detail: a.guideDays ? `${Math.min(a.guideDays, a.days)} يوم × ${PRICES.guide} د.ل للمجموعة` : "" },
    gifts: { value: shopValue(a), detail: shopDetail(a) },
    sim: { value: a.sim ? PRICES.sim * a.adults : 0, detail: "" },
  };
  const lines: BudgetLine[] = (Object.keys(raw) as BudgetLineKey[])
    .map((k) => ({ key: k, label: LINE_META[k].label, color: LINE_META[k].color, value: round10(raw[k].value), detail: raw[k].detail }))
    .filter((l) => l.value > 0);
  const total = lines.reduce((s, l) => s + l.value, 0);
  const reserve = round10(total * (a.reserveShare ?? RESERVE_SHARE));
  const perPerson = people ? round10(total / people) : total;
  const diff = a.budget > 0 ? a.budget - (total + reserve) : 0;
  return { lines, total, reserve, perPerson, people, diff };
}

/** Ways to spend less, each with what it saves, biggest first. */
export function savingTips(a: BudgetAnswers): { text: string; saves: number }[] {
  const base = estimate(a).total;
  const tryIt = (change: Partial<BudgetAnswers>, text: string) => {
    const saves = base - estimate({ ...a, ...change }).total;
    return saves >= 20 ? { text, saves } : null;
  };
  const tips = [
    a.hotel === "yes" && a.room === "vip" ? tryIt({ room: "standard" }, "غرفة عادية بدل جناح VIP") : null,
    a.hotel === "yes" && a.room === "standard" ? tryIt({ room: "economy" }, "غرفة اقتصادية بدل العادية") : null,
    a.mealLevel === "fine" ? tryIt({ mealLevel: "mid" }, "مطاعم متوسطة بدل الفاخرة") : null,
    a.mealLevel === "mid" ? tryIt({ mealLevel: "popular" }, "الأكل في المطاعم الشعبية") : null,
    a.transport === "car" ? tryIt({ transport: "taxi" }, "سيارات الأجرة بدل إيجار سيارة") : null,
    a.gifts === "high" ? tryIt({ gifts: "mid" }, "هدايا أقل") : null,
    a.cafe === "high" ? tryIt({ cafe: "mid" }, "مقاهٍ أقل") : null,
    a.activities === "high" ? tryIt({ activities: "mid" }, "أنشطة أقل كلفة") : null,
    a.hotel === "yes" && a.nights > 1 ? tryIt({ nights: a.nights - 1 }, "ليلة أقل في الفندق") : null,
    a.tickets === "all" && a.stations > 2 ? tryIt({ tickets: "some" }, "تذاكر بعض المحطات فقط") : null,
    a.arrival === "air" ? tryIt({ arrival: "road" }, "السفر براً بدل الطيران") : null,
    a.guideDays > 1 ? tryIt({ guideDays: Math.max(1, Math.floor(a.guideDays / 2)) }, "مرشد خاص لنصف الأيام") : null,
    a.hotel === "yes" && a.room === "camp" ? tryIt({ room: "economy" }, "فندق اقتصادي بدل المخيم") : null,
  ].filter((t): t is { text: string; saves: number } => !!t);
  return tips.sort((x, y) => y.saves - x.saves).slice(0, 3);
}

/** What the money left over could buy, cheapest first, only what fits in it. */
export function upgradeIdeas(a: BudgetAnswers, left: number): { text: string; costs: number }[] {
  if (left <= 0) return [];
  const base = estimate(a).total;
  const tryIt = (change: Partial<BudgetAnswers>, text: string) => {
    const costs = estimate({ ...a, ...change }).total - base;
    return costs >= 20 && costs <= left ? { text, costs } : null;
  };
  const ideas = [
    a.hotel === "yes" && a.room === "economy" ? tryIt({ room: "standard" }, "غرفة عادية بدل الاقتصادية") : null,
    a.hotel === "yes" && a.room === "standard" ? tryIt({ room: "vip" }, "جناح VIP بدل الغرفة العادية") : null,
    a.mealLevel === "popular" ? tryIt({ mealLevel: "mid" }, "مطاعم متوسطة بدل الشعبية") : null,
    a.mealLevel === "mid" ? tryIt({ mealLevel: "fine" }, "عشاء في مطاعم راقية") : null,
    a.activities === "none" ? tryIt({ activities: "low" }, "نشاط بسيط كل يوم (قارب، جولة…)") : null,
    a.activities === "low" ? tryIt({ activities: "mid" }, "تجارب أكثر في الرحلة") : null,
    a.gifts !== "high" ? tryIt({ gifts: a.gifts === "none" ? "low" : a.gifts === "low" ? "mid" : "high" }, "هدايا أكثر لمن تحب") : null,
    a.guideDays === 0 ? tryIt({ guideDays: 1 }, "يوم مع مرشد سياحي خاص من دلّني") : null,
    a.hotel === "yes" && a.room !== "camp" && a.days > 1 ? tryIt({ room: "camp", nights: 1 }, "ليلة في مخيم صحراوي") : null,
  ].filter((t): t is { text: string; costs: number } => !!t);
  return ideas.sort((x, y) => x.costs - y.costs).slice(0, 3);
}

/** A day of the plan: what to spend that day, line by line. */
export type PlanDay = { day: number; items: { key: BudgetLineKey; label: string; value: number; color: string }[]; total: number };

/**
 * «جدول مصروفك»: the estimate spread over the days of the trip. Daily costs (food, cafés, transport, activities) go to
 * every day; the trip seats and the SIM to the first day; hotel nights to the days before the last; tickets spread over
 * the days; gifts to the last day.
 */
export function dailyPlan(a: BudgetAnswers): PlanDay[] {
  const { lines } = estimate(a);
  const days = Math.max(1, Math.min(30, a.days));
  const plan: PlanDay[] = Array.from({ length: days }, (_, i) => ({ day: i + 1, items: [], total: 0 }));
  const add = (d: number, l: BudgetLine, value: number) => {
    if (value <= 0) return;
    const day = plan[Math.max(0, Math.min(days - 1, d))];
    const found = day.items.find((x) => x.key === l.key);
    if (found) found.value += value;
    else day.items.push({ key: l.key, label: l.label, value, color: l.color });
    day.total += value;
  };
  for (const l of lines) {
    if (l.key === "trip" || l.key === "sim" || l.key === "arrival") add(0, l, l.value);
    else if (l.key === "guide") {
      const g = Math.max(1, Math.min(days, a.guideDays || 1));
      for (let i = 0; i < g; i++) add(i, l, Math.round(l.value / g));
    }
    else if (l.key === "gifts") add(days - 1, l, l.value);
    else if (l.key === "hotel") {
      const nights = Math.max(1, Math.min(days > 1 ? days - 1 : 1, a.nights || 1));
      for (let i = 0; i < nights; i++) add(i, l, Math.round(l.value / nights));
    } else for (let i = 0; i < days; i++) add(i, l, Math.round(l.value / days));
  }
  for (const d of plan) d.items.sort((x, y) => y.value - x.value);
  return plan;
}

/** Short advice that follows the answers: priority, payment and reserve. */
export function planAdvice(a: BudgetAnswers, left: number): string[] {
  const out: string[] = [];
  const pr: Record<Priority, string> = {
    stay: "أولويتك النوم المريح: إن ضاق المبلغ فوفّر من الأكل والهدايا قبل الفندق.",
    food: "أولويتك الأكل: جرّب مطعماً شعبياً في الغداء ومطعماً أفضل في العشاء لتتذوق الاثنين.",
    experiences: "أولويتك التجارب: احجز الأنشطة مبكراً، فالأسعار في نهاية الأسبوع أعلى.",
    gifts: "أولويتك الهدايا: اترك شراءها لآخر يوم حتى تعرف كم بقي معك.",
  };
  out.push(pr[a.priority]);
  if (a.payment !== "card") out.push("الدفع النقدي هو الأشيع في ليبيا: قسّم المبلغ بين محفظتين، واحمل فئات صغيرة للمقاهي والتاكسي.");
  else out.push("البطاقات لا تُقبل في كل مكان: احمل نقداً يكفي يومين على الأقل.");
  if ((a.reserveShare ?? RESERVE_SHARE) === 0) out.push("لم تترك احتياطاً: نقترح 10% على الأقل للطوارئ.");
  if (a.arrival === "air") out.push("احجز الطيران الداخلي قبل أسبوعين على الأقل، فالسعر يرتفع قرب موعد السفر.");
  if (a.shop?.sweets && a.gifts !== "none") out.push("التمور والحلويات أرخص في الأسواق الشعبية منها قرب الأماكن السياحية.");
  if (left > 0 && a.days > 1) out.push(`حدّد مصروفاً يومياً ولا تتجاوزه؛ ما يفضل من يوم يُضاف لليوم التالي.`);
  return out.slice(0, 6);
}
