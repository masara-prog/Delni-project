/**
 * «هل يكفي مصروفك؟»: the tourist says how much money they will carry and for how many people, answers a few questions
 * about how they like to spend, and we tell them whether it is enough, how much is missing, or how much is left.
 * Amounts in Libyan dinars.
 * Prices are typical 2026 estimates for Libya (not quotes): they are kept here in one place so they can be updated.
 */

export type RoomType = "economy" | "standard" | "vip";
export type MealLevel = "popular" | "mid" | "fine";
export type TicketPlan = "all" | "some" | "none";
export type Spend = "none" | "low" | "mid" | "high";
export type LocalTransport = "none" | "taxi" | "car";
export type HotelNeed = "yes" | "no" | "included";

export const PRICES = {
  // One room for one night (two adults share a room; children stay with them)
  room: { economy: 150, standard: 280, vip: 650 } as Record<RoomType, number>,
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
  // Gifts and souvenirs, per adult for the whole trip
  gifts: { none: 0, low: 60, mid: 180, high: 400 } as Record<Spend, number>,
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
};

export type BudgetLineKey = "trip" | "hotel" | "food" | "tickets" | "cafe" | "activities" | "transport" | "gifts" | "sim";
export type BudgetLine = { key: BudgetLineKey; label: string; value: number; detail: string; color: string };

export const LINE_META: Record<BudgetLineKey, { label: string; color: string }> = {
  trip: { label: "مقاعد الرحلة", color: "#00736F" },
  hotel: { label: "الإقامة", color: "#0B4F57" },
  food: { label: "الوجبات", color: "#D96B27" },
  tickets: { label: "تذاكر المحطات", color: "#B45309" },
  cafe: { label: "المقاهي والمشروبات", color: "#9A3412" },
  activities: { label: "الأنشطة والتجارب", color: "#0E7490" },
  transport: { label: "التنقل داخل المدن", color: "#0369A1" },
  gifts: { label: "الهدايا والتذكارات", color: "#7C3AED" },
  sim: { label: "شريحة الاتصال", color: "#64748B" },
};

const round10 = (n: number) => Math.round(n / 10) * 10;

export function estimate(a: BudgetAnswers) {
  const people = a.adults + a.children;
  const eaters = a.adults + a.children * CHILD_SHARE;
  const rooms = Math.max(1, Math.ceil(a.adults / 2));
  const nights = a.hotel === "yes" ? a.nights : 0;
  const ticketStations = a.tickets === "all" ? a.stations : a.tickets === "some" ? Math.ceil(a.stations / 2) : 0;
  const ticketPrice = a.foreign ? PRICES.ticket.foreign : PRICES.ticket.local;
  const perMeal = (["breakfast", "lunch", "dinner"] as const).filter((m) => a.meals[m]).reduce((s, m) => s + PRICES.meal[m][a.mealLevel], 0);
  const mealsCount = (["breakfast", "lunch", "dinner"] as const).filter((m) => a.meals[m]).length;

  const raw: Record<BudgetLineKey, { value: number; detail: string }> = {
    trip: { value: a.tripPaid ? 0 : a.seatPrice * people, detail: a.tripId ? `${people} مقعد × ${a.seatPrice.toLocaleString("en")} د.ل` : "" },
    hotel: { value: PRICES.room[a.room] * rooms * nights, detail: nights ? `${nights} ليلة × ${rooms} غرفة × ${PRICES.room[a.room]} د.ل` : "" },
    food: { value: perMeal * eaters * a.days, detail: mealsCount ? `${mealsCount} ${mealsCount === 1 ? "وجبة" : "وجبات"} يومياً × ${a.days} ${a.days === 1 ? "يوم" : "أيام"}` : "" },
    tickets: { value: ticketPrice * ticketStations * (a.adults + a.children * 0.5), detail: ticketStations ? `${ticketStations} محطة × ${ticketPrice} د.ل للشخص` : "" },
    cafe: { value: PRICES.cafe[a.cafe] * people * a.days, detail: "" },
    activities: { value: PRICES.activities[a.activities] * (a.adults + a.children * CHILD_SHARE) * a.days, detail: "" },
    transport: { value: PRICES.transport[a.transport] * a.days, detail: a.transport === "car" ? "إيجار سيارة مع الوقود" : a.transport === "taxi" ? "سيارات أجرة" : "" },
    gifts: { value: PRICES.gifts[a.gifts] * a.adults, detail: "" },
    sim: { value: a.sim ? PRICES.sim * a.adults : 0, detail: "" },
  };
  const lines: BudgetLine[] = (Object.keys(raw) as BudgetLineKey[])
    .map((k) => ({ key: k, label: LINE_META[k].label, color: LINE_META[k].color, value: round10(raw[k].value), detail: raw[k].detail }))
    .filter((l) => l.value > 0);
  const total = lines.reduce((s, l) => s + l.value, 0);
  const reserve = round10(total * RESERVE_SHARE);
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
  ].filter((t): t is { text: string; costs: number } => !!t);
  return ideas.sort((x, y) => x.costs - y.costs).slice(0, 3);
}
